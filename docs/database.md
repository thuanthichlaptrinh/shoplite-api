# Thiết kế database

Đây là bản thiết kế ban đầu. Khi đã có `schema.prisma`, schema là nguồn đúng nhất về tên cột và kiểu dữ liệu.

## Quan hệ

```mermaid
erDiagram
    User ||--o{ RefreshToken : has
    User ||--o| Shop : owns
    User ||--o| Cart : has
    User ||--o{ Checkout : places
    Shop ||--o{ Product : sells
    Category |o--o{ Category : "parent of"
    Category ||--o{ Product : groups
    Product ||--|{ ProductVariant : has
    Product ||--o{ ProductImage : has
    Cart ||--o{ CartItem : contains
    ProductVariant ||--o{ CartItem : "added as"
    Checkout ||--|{ Order : "splits into"
    Checkout ||--o{ Payment : "paid by"
    Shop ||--o{ Order : receives
    Order ||--|{ OrderItem : contains
    ProductVariant ||--o{ OrderItem : "sold as"
```

## Quy ước đặt tên

Trong Prisma, model là `PascalCase` và trường là `camelCase`. Trong PostgreSQL, mọi thứ là `snake_case`, nối bằng `@map` và `@@map`.

| Tiền tố | Loại                  | Ví dụ                         |
| ------- | --------------------- | ----------------------------- |
| `mst_`  | Dữ liệu gốc, được sửa | `mst_category`, `mst_product` |
| `t_`    | Giao dịch, lịch sử    | `t_order`, `t_payment`        |
| `tmp_`  | Tạm, có hạn           | `tmp_refresh_token`           |

Cột chuẩn của bảng `mst_`: `created_at`, `updated_at`, `deleted_at`, `created_by`, `updated_by`, `lock_version`. Thời gian luôn là `timestamptz`.

- **Xóa mềm:** đặt `deleted_at`, và mọi truy vấn phải lọc `deletedAt: null`.
- **Unique:** dùng partial index `WHERE deleted_at IS NULL`, để giá trị dùng lại được sau khi xóa. Prisma schema không mô tả được, nên viết tay vào file migration.
- **Sửa:** `updateMany` với `where: { id, lockVersion, deletedAt: null }`. `count` bằng 0 là có người sửa trước.
- Mỗi module có một file trong `prisma/schema/`, và chỉ module đó được ghi các bảng của nó.
- Migration đã chạy thì không sửa, tạo file mới.

## Các bảng chính

| Model              | Bảng                    | Cột đáng chú ý                                                                                    | GĐ       |
| ------------------ | ----------------------- | ------------------------------------------------------------------------------------------------- | -------- |
| `Category`         | `mst_category`          | `name`, `slug`, `parent_id`                                                                       | 1, đã có |
| `Product`          | `mst_product`           | `name`, `slug`, `description`, `category_id`, `shop_id` (từ GĐ 3)                                 | 1        |
| `User`             | `mst_user`              | `email` (unique), `password_hash`, `roles`                                                        | 2        |
| `RefreshToken`     | `tmp_refresh_token`     | `user_id`, `token_hash`, `expires_at`, `revoked_at`                                               | 2        |
| `Shop`             | `mst_shop`              | `owner_id` (unique), `name`                                                                       | 3        |
| `ProductVariant`   | `mst_product_variant`   | `product_id`, `sku`, `name`, `price`, `stock`                                                     | 3        |
| `ProductImage`     | `mst_product_image`     | `product_id`, `url`, `position`                                                                   | 3        |
| `Cart`, `CartItem` | `t_cart`, `t_cart_item` | `variant_id`, `quantity`; unique (`cart_id`, `variant_id`)                                        | 4        |
| `Checkout`         | `t_checkout`            | `user_id`, `total`, địa chỉ nhận hàng                                                             | 4        |
| `Order`            | `t_order`               | `checkout_id`, `shop_id`, `status`, `total`                                                       | 4        |
| `OrderItem`        | `t_order_item`          | `variant_id`, `product_name_snapshot`, `variant_name_snapshot`, `unit_price_snapshot`, `quantity` | 4        |
| `Payment`          | `t_payment`             | `checkout_id`, `provider`, `provider_txn_id`, `amount`, `status`                                  | 5        |

## Quy tắc dữ liệu

1. **Giá và tồn kho nằm ở `ProductVariant`.** Sản phẩm không có lựa chọn vẫn có một biến thể mặc định.
2. **Mỗi shop một `Order`.** Giỏ có hàng của 3 shop thì tạo 1 `Checkout` và 3 `Order`.
3. **`OrderItem` chép lại tên và giá lúc mua** vào các cột `_snapshot`. Người bán sửa sản phẩm không được làm thay đổi đơn cũ.
4. **Tiền là số nguyên, đơn vị đồng.** Không dùng số thực.
5. **Giá luôn do server tính.** Client chỉ gửi `variantId` và `quantity`.
6. **Sản phẩm đã bán thì ẩn, không xóa**, để đơn cũ không mất tham chiếu.
7. **Không lưu token hay mật khẩu dạng gốc**, chỉ lưu bản băm.

## Trừ tồn kho

Không đọc `stock` rồi mới ghi, vì hai request có thể cùng đọc ra số 1. Gộp kiểm tra và trừ vào một câu lệnh:

```sql
UPDATE mst_product_variant
SET stock = stock - $1
WHERE id = $2 AND stock >= $1;
```

- Số dòng cập nhật bằng 0 nghĩa là hết hàng: báo lỗi và rollback cả transaction.
- Trong Prisma, dùng `updateMany` và kiểm tra `count`.
- Đơn có nhiều biến thể thì trừ theo thứ tự `id` cố định, để giảm nguy cơ deadlock.
- Thêm ràng buộc `CHECK (stock >= 0)` làm lớp bảo vệ cuối.

## Trạng thái đơn hàng

```mermaid
stateDiagram-v2
    [*] --> PENDING_CONFIRMATION : COD
    [*] --> PENDING_PAYMENT : thanh toán online
    PENDING_PAYMENT --> PENDING_CONFIRMATION : đã thanh toán
    PENDING_PAYMENT --> CANCELLED : quá hạn hoặc người mua hủy
    PENDING_CONFIRMATION --> PROCESSING : shop xác nhận
    PENDING_CONFIRMATION --> CANCELLED : người mua hoặc shop hủy
    PROCESSING --> SHIPPING : giao cho vận chuyển
    SHIPPING --> DELIVERED : đã nhận hàng
    DELIVERED --> [*]
    CANCELLED --> [*]
```

- Chỉ cho phép các bước chuyển có trong sơ đồ, và kiểm tra ở một chỗ duy nhất.
- Chuyển sang `CANCELLED` phải trả hàng về kho trong cùng transaction, và chỉ trả một lần.

## Webhook thanh toán

- Xác minh chữ ký và số tiền trước khi cập nhật.
- Đặt unique (`provider`, `providerTxnId`) để webhook gửi lại không tạo bản ghi trùng.
- Tiền có thể về sau khi đơn đã tự hủy. Không tự mở lại đơn; đánh dấu khoản đó cần hoàn tiền.
