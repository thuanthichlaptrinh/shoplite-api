# Chi tiết từng bảng

Danh sách nhanh ở [table-list.csv](table-list.csv). Quy tắc chung, quan hệ và trạng thái đơn ở [database.md](../database.md).

- **Đã có:** bảng đã tạo bằng migration. Khi lệch nhau thì `prisma/schema/` đúng.
- **Thiết kế:** chưa tạo. Cả bộ đã được tạo thử trên PostgreSQL 14 để chắc kiểu, khóa ngoại và ràng buộc hợp lệ.
- Cột **Từ**: milestone thêm cột đó, trống là có ngay từ khi tạo bảng.
- Không có bảng quyền riêng: mã quyền nằm trong code, danh sách ở `permission-list.csv` của `shoplite-doc`. Xem [ADR-0003](../decisions/0003-role-and-permission.md).

## `catalog`

### `mst_category`

Danh mục, dạng cây. M1, đã có.

| Cột            | Kiểu           | Null  | Mặc định | Khóa              | Mô tả                                |
| -------------- | -------------- | ----- | -------- | ----------------- | ------------------------------------ |
| `id`           | SERIAL         | Không |          | PK                |                                      |
| `parent_id`    | INTEGER        | Có    |          | FK `mst_category` | Trống là danh mục gốc                |
| `name`         | VARCHAR(100)   | Không |          |                   |                                      |
| `slug`         | VARCHAR(120)   | Không |          |                   | Chữ thường không dấu, số, gạch ngang |
| `created_at`   | TIMESTAMPTZ(3) | Không | `now()`  |                   |                                      |
| `updated_at`   | TIMESTAMPTZ(3) | Không |          |                   |                                      |
| `deleted_at`   | TIMESTAMPTZ(3) | Có    |          |                   | Xóa mềm                              |
| `created_by`   | INTEGER        | Có    |          |                   | Người tạo                            |
| `updated_by`   | INTEGER        | Có    |          |                   | Người sửa cuối                       |
| `lock_version` | INTEGER        | Không | `0`      |                   | Tăng 1 mỗi lần sửa                   |

| Ràng buộc, index             | Loại   | Nội dung                          | Để làm gì                      |
| ---------------------------- | ------ | --------------------------------- | ------------------------------ |
| `uq_mst_category_slug`       | UNIQUE | `(slug) WHERE deleted_at IS NULL` | Dùng lại được slug sau khi xóa |
| `idx_mst_category_parent_id` | INDEX  | `(parent_id)`                     | Tìm danh mục con               |

### `mst_product`

Sản phẩm. M1, đã có.

| Cột            | Kiểu           | Null  | Mặc định  | Khóa              | Từ  | Mô tả                                                 |
| -------------- | -------------- | ----- | --------- | ----------------- | --- | ----------------------------------------------------- |
| `id`           | SERIAL         | Không |           | PK                |     |                                                       |
| `category_id`  | INTEGER        | Không |           | FK `mst_category` |     |                                                       |
| `name`         | VARCHAR(200)   | Không |           |                   |     |                                                       |
| `slug`         | VARCHAR(220)   | Không |           |                   |     |                                                       |
| `description`  | VARCHAR(5000)  | Có    |           |                   |     |                                                       |
| `price`        | INTEGER        | Không |           |                   |     | Từ 1, đơn vị đồng. **Bỏ ở M3**, chuyển sang biến thể  |
| `stock`        | INTEGER        | Không |           |                   |     | Từ 0. **Bỏ ở M3**, chuyển sang biến thể               |
| `shop_id`      | INTEGER        | Không |           | FK `mst_shop`     | M3  |                                                       |
| `status`       | VARCHAR(20)    | Không | `'DRAFT'` |                   | M3  | `DRAFT`, `PUBLISHED`                                  |
| `hidden_at`    | TIMESTAMPTZ(3) | Có    |           |                   | M3  | Admin ẩn lúc nào. Độc lập với `status`                |
| `option_name`  | VARCHAR(50)    | Không | `''`      |                   | M3  | Tên nhóm phân loại. Rỗng khi chỉ có biến thể mặc định |
| `sold_count`   | INTEGER        | Không | `0`       |                   | M4  | Cộng khi đơn giao xong                                |
| `rating_sum`   | INTEGER        | Không | `0`       |                   | M6  | Tổng số sao                                           |
| `rating_count` | INTEGER        | Không | `0`       |                   | M6  | Số đánh giá. Điểm = `rating_sum / rating_count`       |
| `created_at`   | TIMESTAMPTZ(3) | Không | `now()`   |                   |     |                                                       |
| `updated_at`   | TIMESTAMPTZ(3) | Không |           |                   |     |                                                       |
| `deleted_at`   | TIMESTAMPTZ(3) | Có    |           |                   |     | Xóa mềm                                               |
| `created_by`   | INTEGER        | Có    |           |                   |     | Người tạo                                             |
| `updated_by`   | INTEGER        | Có    |           |                   |     | Người sửa cuối                                        |
| `lock_version` | INTEGER        | Không | `0`       |                   |     | Tăng 1 mỗi lần sửa                                    |

| Ràng buộc, index              | Loại   | Nội dung                          | Để làm gì                 |
| ----------------------------- | ------ | --------------------------------- | ------------------------- |
| `uq_mst_product_slug`         | UNIQUE | `(slug) WHERE deleted_at IS NULL` | Như danh mục              |
| `ck_mst_product_price`        | CHECK  | `(price >= 1)`                    | PRD-03, bỏ ở M3           |
| `ck_mst_product_stock`        | CHECK  | `(stock >= 0)`                    | Bỏ ở M3                   |
| `idx_mst_product_category_id` | INDEX  | `(category_id)`                   | Lọc theo danh mục         |
| `idx_mst_product_created_at`  | INDEX  | `(created_at, id)`                | Sắp theo mới nhất         |
| `idx_mst_product_shop_id`     | INDEX  | `(shop_id, status)`               | Danh sách của shop, từ M3 |

### `mst_product_variant`

Biến thể: nơi giữ giá và tồn kho. M3, thiết kế.

| Cột            | Kiểu           | Null  | Mặc định | Khóa             | Mô tả                                        |
| -------------- | -------------- | ----- | -------- | ---------------- | -------------------------------------------- |
| `id`           | SERIAL         | Không |          | PK               |                                              |
| `product_id`   | INTEGER        | Không |          | FK `mst_product` |                                              |
| `shop_id`      | INTEGER        | Không |          | FK `mst_shop`    | Chép từ sản phẩm, để SKU duy nhất trong shop |
| `name`         | VARCHAR(50)    | Không |          |                  |                                              |
| `sku`          | VARCHAR(50)    | Có    |          |                  |                                              |
| `price`        | INTEGER        | Không |          |                  | Đơn vị đồng                                  |
| `stock`        | INTEGER        | Không |          |                  | Chỉ cộng trừ ngay trong câu lệnh             |
| `is_active`    | BOOLEAN        | Không | `true`   |                  | Tắt thì người mua không chọn được            |
| `position`     | INTEGER        | Không | `0`      |                  | Thứ tự hiện                                  |
| `created_at`   | TIMESTAMPTZ(3) | Không | `now()`  |                  |                                              |
| `updated_at`   | TIMESTAMPTZ(3) | Không |          |                  |                                              |
| `deleted_at`   | TIMESTAMPTZ(3) | Có    |          |                  | Xóa mềm                                      |
| `created_by`   | INTEGER        | Có    |          |                  | Người tạo                                    |
| `updated_by`   | INTEGER        | Có    |          |                  | Người sửa cuối                               |
| `lock_version` | INTEGER        | Không | `0`      |                  | Tăng 1 mỗi lần sửa                           |

| Ràng buộc, index               | Loại   | Nội dung                                      | Để làm gì                             |
| ------------------------------ | ------ | --------------------------------------------- | ------------------------------------- |
| `uq_mst_product_variant_sku`   | UNIQUE | `(shop_id, sku) WHERE deleted_at IS NULL`     | PRD-13. Nhiều dòng trống SKU vẫn được |
| `uq_mst_product_variant_name`  | UNIQUE | `(product_id, name) WHERE deleted_at IS NULL` |                                       |
| `ck_mst_product_variant_price` | CHECK  | `(price >= 1)`                                | PRD-03                                |
| `ck_mst_product_variant_stock` | CHECK  | `(stock >= 0)`                                | Lớp cuối chống bán âm kho (ORD-04)    |

### `mst_product_image`

Ảnh sản phẩm. M3, thiết kế.

| Cột          | Kiểu           | Null  | Mặc định | Khóa             | Mô tả        |
| ------------ | -------------- | ----- | -------- | ---------------- | ------------ |
| `id`         | SERIAL         | Không |          | PK               |              |
| `product_id` | INTEGER        | Không |          | FK `mst_product` |              |
| `url`        | VARCHAR(500)   | Không |          |                  |              |
| `position`   | INTEGER        | Không |          |                  | 0 là ảnh bìa |
| `created_at` | TIMESTAMPTZ(3) | Không | `now()`  |                  |              |

| Ràng buộc, index                | Loại   | Nội dung                     | Để làm gì             |
| ------------------------------- | ------ | ---------------------------- | --------------------- |
| `uq_mst_product_image_position` | UNIQUE | `(product_id, position)`     |                       |
| `ck_mst_product_image_position` | CHECK  | `(position BETWEEN 0 AND 8)` | Tối đa 9 ảnh (PRD-16) |

### `tmp_upload`

Ảnh đã tải lên. Chưa dùng sau 24 giờ thì bị dọn. M3, thiết kế.

| Cột          | Kiểu           | Null  | Mặc định | Khóa          | Mô tả                             |
| ------------ | -------------- | ----- | -------- | ------------- | --------------------------------- |
| `id`         | SERIAL         | Không |          | PK            |                                   |
| `user_id`    | INTEGER        | Không |          | FK `mst_user` | Người tải                         |
| `shop_id`    | INTEGER        | Có    |          | FK `mst_shop` | Có khi là ảnh sản phẩm            |
| `url`        | VARCHAR(500)   | Không |          |               |                                   |
| `width`      | INTEGER        | Không |          |               |                                   |
| `height`     | INTEGER        | Không |          |               |                                   |
| `used_at`    | TIMESTAMPTZ(3) | Có    |          |               | Đã gắn vào sản phẩm hoặc tin nhắn |
| `created_at` | TIMESTAMPTZ(3) | Không | `now()`  |               |                                   |

| Ràng buộc, index        | Loại   | Nội dung                             | Để làm gì  |
| ----------------------- | ------ | ------------------------------------ | ---------- |
| `uq_tmp_upload_url`     | UNIQUE | `(url)`                              |            |
| `idx_tmp_upload_unused` | INDEX  | `(created_at) WHERE used_at IS NULL` | Tác vụ dọn |

## `identity`

### `mst_user`

Tài khoản: người mua, người bán, nhân viên. M2, thiết kế.

| Cột                    | Kiểu           | Null  | Mặc định   | Khóa | Mô tả                                   |
| ---------------------- | -------------- | ----- | ---------- | ---- | --------------------------------------- |
| `id`                   | SERIAL         | Không |            | PK   |                                         |
| `email`                | VARCHAR(254)   | Không |            |      | Lưu chữ thường                          |
| `password_hash`        | VARCHAR(255)   | Không |            |      | Bản băm, không bao giờ lưu mật khẩu gốc |
| `full_name`            | VARCHAR(100)   | Không |            |      |                                         |
| `status`               | VARCHAR(20)    | Không | `'ACTIVE'` |      | `ACTIVE`, `LOCKED`                      |
| `must_change_password` | BOOLEAN        | Không | `false`    |      | Đang dùng mật khẩu tạm                  |
| `last_login_at`        | TIMESTAMPTZ(3) | Có    |            |      |                                         |
| `created_at`           | TIMESTAMPTZ(3) | Không | `now()`    |      |                                         |
| `updated_at`           | TIMESTAMPTZ(3) | Không |            |      |                                         |
| `deleted_at`           | TIMESTAMPTZ(3) | Có    |            |      | Xóa mềm                                 |
| `created_by`           | INTEGER        | Có    |            |      | Người tạo                               |
| `updated_by`           | INTEGER        | Có    |            |      | Người sửa cuối                          |
| `lock_version`         | INTEGER        | Không | `0`        |      | Tăng 1 mỗi lần sửa                      |

| Ràng buộc, index     | Loại   | Nội dung                                  | Để làm gì                            |
| -------------------- | ------ | ----------------------------------------- | ------------------------------------ |
| `uq_mst_user_email`  | UNIQUE | `(lower(email)) WHERE deleted_at IS NULL` | Không phân biệt hoa thường (AUTH-02) |
| `ck_mst_user_status` | CHECK  | `(status IN ('ACTIVE','LOCKED'))`         |                                      |

### `mst_role`

Role. Có sẵn `SUPER_ADMIN`, `BUYER`, `SELLER`, còn lại do admin tạo. M2, thiết kế.

| Cột            | Kiểu           | Null  | Mặc định | Khóa | Mô tả                     |
| -------------- | -------------- | ----- | -------- | ---- | ------------------------- |
| `id`           | SERIAL         | Không |          | PK   |                           |
| `code`         | VARCHAR(50)    | Không |          |      | Không đổi sau khi tạo     |
| `name`         | VARCHAR(100)   | Không |          |      |                           |
| `description`  | VARCHAR(300)   | Không | `''`     |      |                           |
| `is_system`    | BOOLEAN        | Không | `false`  |      | Không sửa, không xóa được |
| `created_at`   | TIMESTAMPTZ(3) | Không | `now()`  |      |                           |
| `updated_at`   | TIMESTAMPTZ(3) | Không |          |      |                           |
| `deleted_at`   | TIMESTAMPTZ(3) | Có    |          |      | Xóa mềm                   |
| `created_by`   | INTEGER        | Có    |          |      | Người tạo                 |
| `updated_by`   | INTEGER        | Có    |          |      | Người sửa cuối            |
| `lock_version` | INTEGER        | Không | `0`      |      | Tăng 1 mỗi lần sửa        |

| Ràng buộc, index   | Loại   | Nội dung                          | Để làm gì |
| ------------------ | ------ | --------------------------------- | --------- |
| `uq_mst_role_code` | UNIQUE | `(code) WHERE deleted_at IS NULL` |           |
| `uq_mst_role_name` | UNIQUE | `(name) WHERE deleted_at IS NULL` |           |

### `mst_role_permission`

Role nào có quyền nào. M2, thiết kế.

| Cột          | Kiểu           | Null  | Mặc định | Khóa              | Mô tả                                      |
| ------------ | -------------- | ----- | -------- | ----------------- | ------------------------------------------ |
| `role_id`    | INTEGER        | Không |          | PK, FK `mst_role` |                                            |
| `permission` | VARCHAR(50)    | Không |          | PK                | Mã quyền trong code, ví dụ `shop.moderate` |
| `created_by` | INTEGER        | Có    |          |                   | Người cấp                                  |
| `created_at` | TIMESTAMPTZ(3) | Không | `now()`  |                   |                                            |

### `mst_user_role`

Người dùng giữ role nào. M2, thiết kế.

| Cột          | Kiểu           | Null  | Mặc định | Khóa              | Mô tả     |
| ------------ | -------------- | ----- | -------- | ----------------- | --------- |
| `user_id`    | INTEGER        | Không |          | PK, FK `mst_user` |           |
| `role_id`    | INTEGER        | Không |          | PK, FK `mst_role` |           |
| `created_by` | INTEGER        | Có    |          |                   | Người gán |
| `created_at` | TIMESTAMPTZ(3) | Không | `now()`  |                   |           |

| Ràng buộc, index            | Loại  | Nội dung    | Để làm gì              |
| --------------------------- | ----- | ----------- | ---------------------- |
| `idx_mst_user_role_role_id` | INDEX | `(role_id)` | Đếm người giữ một role |

### `tmp_refresh_token`

Phiên đăng nhập. M2, thiết kế.

| Cột          | Kiểu           | Null  | Mặc định | Khóa          | Mô tả                                            |
| ------------ | -------------- | ----- | -------- | ------------- | ------------------------------------------------ |
| `id`         | SERIAL         | Không |          | PK            |                                                  |
| `user_id`    | INTEGER        | Không |          | FK `mst_user` |                                                  |
| `family_id`  | UUID           | Không |          |               | Chung cho mọi token sinh ra từ một lần đăng nhập |
| `token_hash` | CHAR(64)       | Không |          |               | SHA-256, không lưu token gốc                     |
| `expires_at` | TIMESTAMPTZ(3) | Không |          |               |                                                  |
| `used_at`    | TIMESTAMPTZ(3) | Có    |          |               | Đã đổi lấy token mới                             |
| `revoked_at` | TIMESTAMPTZ(3) | Có    |          |               | Bị thu hồi                                       |
| `created_at` | TIMESTAMPTZ(3) | Không | `now()`  |               |                                                  |

| Ràng buộc, index               | Loại   | Nội dung       | Để làm gì              |
| ------------------------------ | ------ | -------------- | ---------------------- |
| `uq_tmp_refresh_token_hash`    | UNIQUE | `(token_hash)` |                        |
| `idx_tmp_refresh_token_family` | INDEX  | `(family_id)`  | Thu hồi cả nhánh       |
| `idx_tmp_refresh_token_user`   | INDEX  | `(user_id)`    | Đăng xuất mọi thiết bị |

### `t_audit_log`

Nhật ký thao tác quản trị. Chỉ thêm, không sửa, không xóa. M2, thiết kế.

| Cột           | Kiểu           | Null  | Mặc định | Khóa          | Mô tả                                      |
| ------------- | -------------- | ----- | -------- | ------------- | ------------------------------------------ |
| `id`          | SERIAL         | Không |          | PK            |                                            |
| `actor_id`    | INTEGER        | Không |          | FK `mst_user` | Ai làm                                     |
| `action`      | VARCHAR(50)    | Không |          |               | Ví dụ `user.locked`, `role.updated`        |
| `target_type` | VARCHAR(30)    | Không |          |               | Ví dụ `user`, `role`, `shop`               |
| `target_id`   | INTEGER        | Không |          |               | Không có khóa ngoại, vì trỏ tới nhiều bảng |
| `reason`      | VARCHAR(200)   | Có    |          |               |                                            |
| `before`      | JSONB          | Có    |          |               | Giá trị trước                              |
| `after`       | JSONB          | Có    |          |               | Giá trị sau. Không chứa mật khẩu           |
| `created_at`  | TIMESTAMPTZ(3) | Không | `now()`  |               |                                            |

| Ràng buộc, index         | Loại  | Nội dung                       | Để làm gì                 |
| ------------------------ | ----- | ------------------------------ | ------------------------- |
| `idx_t_audit_log_target` | INDEX | `(target_type, target_id, id)` | Lịch sử của một đối tượng |
| `idx_t_audit_log_actor`  | INDEX | `(actor_id, id)`               | Một người đã làm gì       |

## `shop`

### `mst_shop`

Shop của người bán. M3, thiết kế.

| Cột            | Kiểu           | Null  | Mặc định   | Khóa          | Mô tả                 |
| -------------- | -------------- | ----- | ---------- | ------------- | --------------------- |
| `id`           | SERIAL         | Không |            | PK            |                       |
| `owner_id`     | INTEGER        | Không |            | FK `mst_user` | Mỗi người một shop    |
| `name`         | VARCHAR(100)   | Không |            |               |                       |
| `location`     | VARCHAR(100)   | Không |            |               | Nơi gửi hàng          |
| `description`  | VARCHAR(500)   | Không | `''`       |               |                       |
| `status`       | VARCHAR(20)    | Không | `'ACTIVE'` |               | `ACTIVE`, `SUSPENDED` |
| `created_at`   | TIMESTAMPTZ(3) | Không | `now()`    |               |                       |
| `updated_at`   | TIMESTAMPTZ(3) | Không |            |               |                       |
| `deleted_at`   | TIMESTAMPTZ(3) | Có    |            |               | Xóa mềm               |
| `created_by`   | INTEGER        | Có    |            |               | Người tạo             |
| `updated_by`   | INTEGER        | Có    |            |               | Người sửa cuối        |
| `lock_version` | INTEGER        | Không | `0`        |               | Tăng 1 mỗi lần sửa    |

| Ràng buộc, index       | Loại   | Nội dung                                 | Để làm gì |
| ---------------------- | ------ | ---------------------------------------- | --------- |
| `uq_mst_shop_owner_id` | UNIQUE | `(owner_id)`                             | SHOP-02   |
| `uq_mst_shop_name`     | UNIQUE | `(lower(name)) WHERE deleted_at IS NULL` | SHOP-03   |
| `ck_mst_shop_status`   | CHECK  | `(status IN ('ACTIVE','SUSPENDED'))`     |           |

## `ordering`

### `t_cart`

Giỏ hàng, mỗi người một giỏ. M4, thiết kế.

| Cột          | Kiểu           | Null  | Mặc định | Khóa          | Mô tả |
| ------------ | -------------- | ----- | -------- | ------------- | ----- |
| `id`         | SERIAL         | Không |          | PK            |       |
| `user_id`    | INTEGER        | Không |          | FK `mst_user` |       |
| `created_at` | TIMESTAMPTZ(3) | Không | `now()`  |               |       |

| Ràng buộc, index    | Loại   | Nội dung    | Để làm gì |
| ------------------- | ------ | ----------- | --------- |
| `uq_t_cart_user_id` | UNIQUE | `(user_id)` | CART-01   |

### `t_cart_item`

Món trong giỏ. Không lưu giá. Xóa hẳn, không xóa mềm. M4, thiết kế.

| Cột          | Kiểu           | Null  | Mặc định | Khóa                     | Mô tả |
| ------------ | -------------- | ----- | -------- | ------------------------ | ----- |
| `id`         | SERIAL         | Không |          | PK                       |       |
| `cart_id`    | INTEGER        | Không |          | FK `t_cart`              |       |
| `variant_id` | INTEGER        | Không |          | FK `mst_product_variant` |       |
| `quantity`   | INTEGER        | Không |          |                          |       |
| `created_at` | TIMESTAMPTZ(3) | Không | `now()`  |                          |       |
| `updated_at` | TIMESTAMPTZ(3) | Không |          |                          |       |

| Ràng buộc, index          | Loại   | Nội dung                      | Để làm gì                             |
| ------------------------- | ------ | ----------------------------- | ------------------------------------- |
| `uq_t_cart_item_variant`  | UNIQUE | `(cart_id, variant_id)`       | Cộng dồn bằng `ON CONFLICT` (CART-02) |
| `ck_t_cart_item_quantity` | CHECK  | `(quantity BETWEEN 1 AND 99)` | CART-03                               |

### `t_checkout`

Một lần đặt hàng, gồm nhiều đơn. M4, thiết kế.

| Cột               | Kiểu           | Null  | Mặc định | Khóa          | Mô tả                                            |
| ----------------- | -------------- | ----- | -------- | ------------- | ------------------------------------------------ |
| `id`              | SERIAL         | Không |          | PK            |                                                  |
| `user_id`         | INTEGER        | Không |          | FK `mst_user` |                                                  |
| `idempotency_key` | UUID           | Không |          |               | Client gửi, chống tạo hai lần                    |
| `request_hash`    | CHAR(64)       | Không |          |               | Băm nội dung, để biết cùng key mà khác nội dung  |
| `status`          | VARCHAR(20)    | Không |          |               | `PLACED`, `PENDING_PAYMENT`, `PAID`, `CANCELLED` |
| `payment_method`  | VARCHAR(20)    | Không |          |               | `COD`, `ONLINE`                                  |
| `total`           | INTEGER        | Không |          |               | Tổng các đơn                                     |
| `recipient_name`  | VARCHAR(100)   | Không |          |               |                                                  |
| `phone`           | VARCHAR(20)    | Không |          |               |                                                  |
| `address`         | VARCHAR(255)   | Không |          |               |                                                  |
| `note`            | VARCHAR(200)   | Không | `''`     |               |                                                  |
| `expires_at`      | TIMESTAMPTZ(3) | Có    |          |               | Hạn trả tiền, chỉ có khi trả online              |
| `created_at`      | TIMESTAMPTZ(3) | Không | `now()`  |               |                                                  |
| `updated_at`      | TIMESTAMPTZ(3) | Không |          |               |                                                  |

| Ràng buộc, index            | Loại   | Nội dung                                                      | Để làm gì            |
| --------------------------- | ------ | ------------------------------------------------------------- | -------------------- |
| `uq_t_checkout_idempotency` | UNIQUE | `(user_id, idempotency_key)`                                  | ORD-09               |
| `ck_t_checkout_status`      | CHECK  | `(status IN ('PLACED','PENDING_PAYMENT','PAID','CANCELLED'))` |                      |
| `idx_t_checkout_expires`    | INDEX  | `(expires_at) WHERE status = 'PENDING_PAYMENT'`               | Tìm checkout quá hạn |

### `t_order`

Đơn hàng, mỗi shop một đơn. M4, thiết kế.

| Cột             | Kiểu           | Null  | Mặc định | Khóa            | Từ  | Mô tả                                                    |
| --------------- | -------------- | ----- | -------- | --------------- | --- | -------------------------------------------------------- |
| `id`            | SERIAL         | Không |          | PK              |     |                                                          |
| `checkout_id`   | INTEGER        | Không |          | FK `t_checkout` |     |                                                          |
| `buyer_id`      | INTEGER        | Không |          | FK `mst_user`   |     | Chép từ checkout, để lọc không cần JOIN                  |
| `shop_id`       | INTEGER        | Không |          | FK `mst_shop`   |     |                                                          |
| `code`          | VARCHAR(30)    | Không |          |                 |     | `SL` + ngày + `id`                                       |
| `status`        | VARCHAR(30)    | Không |          |                 |     | Xem sơ đồ trạng thái trong [database.md](../database.md) |
| `total`         | INTEGER        | Không |          |                 |     | Sau khi trừ giảm giá                                     |
| `discount`      | INTEGER        | Không | `0`      |                 | M6  | Tiền giảm từ voucher                                     |
| `cancel_reason` | VARCHAR(200)   | Có    |          |                 |     |                                                          |
| `created_at`    | TIMESTAMPTZ(3) | Không | `now()`  |                 |     |                                                          |
| `updated_at`    | TIMESTAMPTZ(3) | Không |          |                 |     |                                                          |

| Ràng buộc, index           | Loại   | Nội dung                                                                                                 | Để làm gì    |
| -------------------------- | ------ | -------------------------------------------------------------------------------------------------------- | ------------ |
| `uq_t_order_code`          | UNIQUE | `(code)`                                                                                                 |              |
| `uq_t_order_checkout_shop` | UNIQUE | `(checkout_id, shop_id)`                                                                                 | ORD-02       |
| `ck_t_order_status`        | CHECK  | `(status IN ('PENDING_PAYMENT','PENDING_CONFIRMATION','PROCESSING','SHIPPING','DELIVERED','CANCELLED'))` |              |
| `idx_t_order_shop`         | INDEX  | `(shop_id, status, created_at DESC, id DESC)`                                                            | Đơn của shop |
| `idx_t_order_buyer`        | INDEX  | `(buyer_id, created_at DESC, id DESC)`                                                                   | Đơn của tôi  |

### `t_order_item`

Món trong đơn, chép lại thông tin lúc mua. M4, thiết kế.

| Cột                     | Kiểu         | Null  | Mặc định | Khóa                     | Mô tả |
| ----------------------- | ------------ | ----- | -------- | ------------------------ | ----- |
| `id`                    | SERIAL       | Không |          | PK                       |       |
| `order_id`              | INTEGER      | Không |          | FK `t_order`             |       |
| `product_id`            | INTEGER      | Không |          | FK `mst_product`         |       |
| `variant_id`            | INTEGER      | Không |          | FK `mst_product_variant` |       |
| `product_name_snapshot` | VARCHAR(200) | Không |          |                          |       |
| `variant_name_snapshot` | VARCHAR(50)  | Không |          |                          |       |
| `image_url_snapshot`    | VARCHAR(500) | Có    |          |                          |       |
| `unit_price_snapshot`   | INTEGER      | Không |          |                          |       |
| `quantity`              | INTEGER      | Không |          |                          |       |

| Ràng buộc, index           | Loại  | Nội dung          | Để làm gì                        |
| -------------------------- | ----- | ----------------- | -------------------------------- |
| `ck_t_order_item_quantity` | CHECK | `(quantity >= 1)` |                                  |
| `idx_t_order_item_order`   | INDEX | `(order_id)`      |                                  |
| `idx_t_order_item_variant` | INDEX | `(variant_id)`    | Biến thể đã có đơn chưa (PRD-17) |

### `t_order_status_history`

Lịch sử trạng thái đơn. Chỉ thêm, không sửa. M4, thiết kế.

| Cột           | Kiểu           | Null  | Mặc định | Khóa          | Mô tả                                |
| ------------- | -------------- | ----- | -------- | ------------- | ------------------------------------ |
| `id`          | SERIAL         | Không |          | PK            |                                      |
| `order_id`    | INTEGER        | Không |          | FK `t_order`  |                                      |
| `from_status` | VARCHAR(30)    | Có    |          |               | Trống ở dòng đầu tiên                |
| `to_status`   | VARCHAR(30)    | Không |          |               |                                      |
| `actor_type`  | VARCHAR(20)    | Không |          |               | `BUYER`, `SELLER`, `ADMIN`, `SYSTEM` |
| `actor_id`    | INTEGER        | Có    |          | FK `mst_user` | Trống khi là `SYSTEM`                |
| `reason`      | VARCHAR(200)   | Có    |          |               |                                      |
| `created_at`  | TIMESTAMPTZ(3) | Không | `now()`  |               |                                      |

| Ràng buộc, index                   | Loại  | Nội dung         | Để làm gì |
| ---------------------------------- | ----- | ---------------- | --------- |
| `idx_t_order_status_history_order` | INDEX | `(order_id, id)` |           |

## `payment`

### `t_payment`

Một lần thanh toán. Một checkout có thể có nhiều lần. M5, thiết kế.

| Cột                  | Kiểu           | Null  | Mặc định    | Khóa            | Mô tả                                 |
| -------------------- | -------------- | ----- | ----------- | --------------- | ------------------------------------- |
| `id`                 | SERIAL         | Không |             | PK              |                                       |
| `checkout_id`        | INTEGER        | Không |             | FK `t_checkout` |                                       |
| `provider`           | VARCHAR(20)    | Không |             |                 | `VNPAY`                               |
| `provider_txn_id`    | VARCHAR(100)   | Có    |             |                 | Mã phía cổng, có sau khi nhận webhook |
| `amount`             | INTEGER        | Không |             |                 | Đơn vị đồng, không nhân 100           |
| `status`             | VARCHAR(20)    | Không | `'PENDING'` |                 | `PENDING`, `SUCCEEDED`, `FAILED`      |
| `paid_at`            | TIMESTAMPTZ(3) | Có    |             |                 |                                       |
| `refund_required_at` | TIMESTAMPTZ(3) | Có    |             |                 | Cần hoàn tiền tay (PAY-08, PAY-09)    |
| `created_at`         | TIMESTAMPTZ(3) | Không | `now()`     |                 |                                       |
| `updated_at`         | TIMESTAMPTZ(3) | Không |             |                 |                                       |

| Ràng buộc, index            | Loại   | Nội dung                                       | Để làm gì                                    |
| --------------------------- | ------ | ---------------------------------------------- | -------------------------------------------- |
| `uq_t_payment_provider_txn` | UNIQUE | `(provider, provider_txn_id)`                  | Webhook gửi lại không xử lý hai lần (PAY-04) |
| `ck_t_payment_status`       | CHECK  | `(status IN ('PENDING','SUCCEEDED','FAILED'))` |                                              |
| `idx_t_payment_checkout`    | INDEX  | `(checkout_id)`                                |                                              |

## `chat`

### `t_conversation`

Hội thoại giữa người mua và shop. M6, đề xuất, thiết kế.

| Cột               | Kiểu           | Null  | Mặc định | Khóa          | Mô tả                           |
| ----------------- | -------------- | ----- | -------- | ------------- | ------------------------------- |
| `id`              | SERIAL         | Không |          | PK            |                                 |
| `buyer_id`        | INTEGER        | Không |          | FK `mst_user` |                                 |
| `shop_id`         | INTEGER        | Không |          | FK `mst_shop` |                                 |
| `last_message`    | JSONB          | Có    |          |               | Chép tin cuối để hiện danh sách |
| `last_message_at` | TIMESTAMPTZ(3) | Có    |          |               |                                 |
| `buyer_read_id`   | INTEGER        | Có    |          |               | Người mua đã đọc tới tin nào    |
| `seller_read_id`  | INTEGER        | Có    |          |               | Shop đã đọc tới tin nào         |
| `created_at`      | TIMESTAMPTZ(3) | Không | `now()`  |               |                                 |

| Ràng buộc, index           | Loại   | Nội dung                                    | Để làm gì |
| -------------------------- | ------ | ------------------------------------------- | --------- |
| `uq_t_conversation_pair`   | UNIQUE | `(buyer_id, shop_id)`                       | CHAT-01   |
| `idx_t_conversation_shop`  | INDEX  | `(shop_id, last_message_at DESC, id DESC)`  |           |
| `idx_t_conversation_buyer` | INDEX  | `(buyer_id, last_message_at DESC, id DESC)` |           |

### `t_message`

Tin nhắn. M6, đề xuất, thiết kế.

| Cột                 | Kiểu           | Null  | Mặc định | Khóa                | Mô tả                               |
| ------------------- | -------------- | ----- | -------- | ------------------- | ----------------------------------- |
| `id`                | SERIAL         | Không |          | PK                  |                                     |
| `conversation_id`   | INTEGER        | Không |          | FK `t_conversation` |                                     |
| `sender`            | VARCHAR(10)    | Không |          |                     | `BUYER`, `SELLER`                   |
| `client_message_id` | UUID           | Không |          |                     | Client tạo, chống gửi trùng         |
| `type`              | VARCHAR(10)    | Không |          |                     | `TEXT`, `IMAGE`, `PRODUCT`, `ORDER` |
| `text`              | VARCHAR(1000)  | Có    |          |                     |                                     |
| `attachment`        | JSONB          | Có    |          |                     |                                     |
| `created_at`        | TIMESTAMPTZ(3) | Không | `now()`  |                     |                                     |

| Ràng buộc, index             | Loại   | Nội dung                                       | Để làm gì |
| ---------------------------- | ------ | ---------------------------------------------- | --------- |
| `uq_t_message_client_id`     | UNIQUE | `(conversation_id, sender, client_message_id)` | CHAT-05   |
| `idx_t_message_conversation` | INDEX  | `(conversation_id, id)`                        |           |

## Chưa chốt module

### `t_review`

Đánh giá từng món đã mua. M6, thiết kế.

| Cột             | Kiểu           | Null  | Mặc định | Khóa              | Mô tả   |
| --------------- | -------------- | ----- | -------- | ----------------- | ------- |
| `id`            | SERIAL         | Không |          | PK                |         |
| `order_item_id` | INTEGER        | Không |          | FK `t_order_item` |         |
| `product_id`    | INTEGER        | Không |          | FK `mst_product`  |         |
| `buyer_id`      | INTEGER        | Không |          | FK `mst_user`     |         |
| `rating`        | INTEGER        | Không |          |                   | 1 tới 5 |
| `content`       | VARCHAR(1000)  | Không | `''`     |                   |         |
| `created_at`    | TIMESTAMPTZ(3) | Không | `now()`  |                   |         |

| Ràng buộc, index         | Loại   | Nội dung                   | Để làm gì                |
| ------------------------ | ------ | -------------------------- | ------------------------ |
| `uq_t_review_order_item` | UNIQUE | `(order_item_id)`          | Mỗi món một lần (REV-01) |
| `ck_t_review_rating`     | CHECK  | `(rating BETWEEN 1 AND 5)` | REV-02                   |
| `idx_t_review_product`   | INDEX  | `(product_id, id DESC)`    |                          |

### `mst_voucher`

Voucher của shop. M6, thiết kế.

| Cột              | Kiểu           | Null  | Mặc định | Khóa          | Mô tả                          |
| ---------------- | -------------- | ----- | -------- | ------------- | ------------------------------ |
| `id`             | SERIAL         | Không |          | PK            |                                |
| `shop_id`        | INTEGER        | Không |          | FK `mst_shop` |                                |
| `code`           | VARCHAR(20)    | Không |          |               |                                |
| `discount_type`  | VARCHAR(10)    | Không |          |               | `FIXED`, `PERCENT`             |
| `discount_value` | INTEGER        | Không |          |               | Số đồng, hoặc phần trăm        |
| `max_discount`   | INTEGER        | Có    |          |               | Bắt buộc có khi giảm phần trăm |
| `min_order`      | INTEGER        | Không | `0`      |               |                                |
| `usage_limit`    | INTEGER        | Không |          |               |                                |
| `used_count`     | INTEGER        | Không | `0`      |               |                                |
| `starts_at`      | TIMESTAMPTZ(3) | Không |          |               |                                |
| `ends_at`        | TIMESTAMPTZ(3) | Không |          |               |                                |
| `stopped_at`     | TIMESTAMPTZ(3) | Có    |          |               | Shop dừng sớm                  |
| `created_at`     | TIMESTAMPTZ(3) | Không | `now()`  |               |                                |
| `updated_at`     | TIMESTAMPTZ(3) | Không |          |               |                                |
| `deleted_at`     | TIMESTAMPTZ(3) | Có    |          |               | Xóa mềm                        |
| `created_by`     | INTEGER        | Có    |          |               | Người tạo                      |
| `updated_by`     | INTEGER        | Có    |          |               | Người sửa cuối                 |
| `lock_version`   | INTEGER        | Không | `0`      |               | Tăng 1 mỗi lần sửa             |

| Ràng buộc, index              | Loại   | Nội dung                                                     | Để làm gì                       |
| ----------------------------- | ------ | ------------------------------------------------------------ | ------------------------------- |
| `uq_mst_voucher_code`         | UNIQUE | `(shop_id, code) WHERE deleted_at IS NULL`                   |                                 |
| `ck_mst_voucher_used`         | CHECK  | `(used_count BETWEEN 0 AND usage_limit)`                     | Không phát quá số lượt (VOU-02) |
| `ck_mst_voucher_max_discount` | CHECK  | `((discount_type = 'PERCENT') = (max_discount IS NOT NULL))` |                                 |
| `ck_mst_voucher_time`         | CHECK  | `(ends_at > starts_at)`                                      |                                 |

### `t_voucher_usage`

Lượt dùng voucher. M6, thiết kế.

| Cột           | Kiểu           | Null  | Mặc định | Khóa             | Mô tả                               |
| ------------- | -------------- | ----- | -------- | ---------------- | ----------------------------------- |
| `id`          | SERIAL         | Không |          | PK               |                                     |
| `voucher_id`  | INTEGER        | Không |          | FK `mst_voucher` |                                     |
| `order_id`    | INTEGER        | Không |          | FK `t_order`     |                                     |
| `user_id`     | INTEGER        | Không |          | FK `mst_user`    |                                     |
| `discount`    | INTEGER        | Không |          |                  | Số tiền đã giảm                     |
| `released_at` | TIMESTAMPTZ(3) | Có    |          |                  | Đã trả lại lượt vì hủy đơn (VOU-03) |
| `created_at`  | TIMESTAMPTZ(3) | Không | `now()`  |                  |                                     |

| Ràng buộc, index           | Loại   | Nội dung     | Để làm gì           |
| -------------------------- | ------ | ------------ | ------------------- |
| `uq_t_voucher_usage_order` | UNIQUE | `(order_id)` | Mỗi đơn một voucher |

### `t_notification`

Thông báo. M6, thiết kế.

| Cột          | Kiểu           | Null  | Mặc định | Khóa          | Mô tả                                  |
| ------------ | -------------- | ----- | -------- | ------------- | -------------------------------------- |
| `id`         | SERIAL         | Không |          | PK            |                                        |
| `user_id`    | INTEGER        | Không |          | FK `mst_user` |                                        |
| `audience`   | VARCHAR(10)    | Không |          |               | `BUYER`, `SELLER`                      |
| `type`       | VARCHAR(50)    | Không |          |               | Ví dụ `ORDER_SHIPPED`                  |
| `order_id`   | INTEGER        | Không |          | FK `t_order`  |                                        |
| `params`     | JSONB          | Không | `'{}'`   |               | Dữ liệu để ghép câu, không lưu câu chữ |
| `read_at`    | TIMESTAMPTZ(3) | Có    |          |               |                                        |
| `created_at` | TIMESTAMPTZ(3) | Không | `now()`  |               |                                        |

| Ràng buộc, index          | Loại  | Nội dung                       | Để làm gì |
| ------------------------- | ----- | ------------------------------ | --------- |
| `idx_t_notification_user` | INDEX | `(user_id, audience, id DESC)` |           |

### `t_flash_sale`

Đợt flash sale. M7, thiết kế.

| Cột            | Kiểu           | Null  | Mặc định | Khóa | Mô tả              |
| -------------- | -------------- | ----- | -------- | ---- | ------------------ |
| `id`           | SERIAL         | Không |          | PK   |                    |
| `name`         | VARCHAR(100)   | Không |          |      |                    |
| `starts_at`    | TIMESTAMPTZ(3) | Không |          |      |                    |
| `ends_at`      | TIMESTAMPTZ(3) | Không |          |      |                    |
| `cancelled_at` | TIMESTAMPTZ(3) | Có    |          |      |                    |
| `created_at`   | TIMESTAMPTZ(3) | Không | `now()`  |      |                    |
| `updated_at`   | TIMESTAMPTZ(3) | Không |          |      |                    |
| `deleted_at`   | TIMESTAMPTZ(3) | Có    |          |      | Xóa mềm            |
| `created_by`   | INTEGER        | Có    |          |      | Người tạo          |
| `updated_by`   | INTEGER        | Có    |          |      | Người sửa cuối     |
| `lock_version` | INTEGER        | Không | `0`      |      | Tăng 1 mỗi lần sửa |

| Ràng buộc, index          | Loại    | Nội dung                                                                                                 | Để làm gì               |
| ------------------------- | ------- | -------------------------------------------------------------------------------------------------------- | ----------------------- |
| `ck_t_flash_sale_time`    | CHECK   | `(ends_at > starts_at)`                                                                                  |                         |
| `ex_t_flash_sale_overlap` | EXCLUDE | `USING gist (tstzrange(starts_at, ends_at) WITH &&) WHERE (cancelled_at IS NULL AND deleted_at IS NULL)` | Hai đợt không trùng giờ |

### `t_flash_sale_item`

Món trong đợt. M7, thiết kế.

| Cột             | Kiểu           | Null  | Mặc định | Khóa                     | Mô tả   |
| --------------- | -------------- | ----- | -------- | ------------------------ | ------- |
| `id`            | SERIAL         | Không |          | PK                       |         |
| `flash_sale_id` | INTEGER        | Không |          | FK `t_flash_sale`        |         |
| `variant_id`    | INTEGER        | Không |          | FK `mst_product_variant` |         |
| `sale_price`    | INTEGER        | Không |          |                          |         |
| `quantity`      | INTEGER        | Không |          |                          | Số suất |
| `sold`          | INTEGER        | Không | `0`      |                          |         |
| `created_at`    | TIMESTAMPTZ(3) | Không | `now()`  |                          |         |

| Ràng buộc, index               | Loại   | Nội dung                        | Để làm gì                     |
| ------------------------------ | ------ | ------------------------------- | ----------------------------- |
| `uq_t_flash_sale_item_variant` | UNIQUE | `(flash_sale_id, variant_id)`   |                               |
| `ck_t_flash_sale_item_sold`    | CHECK  | `(sold BETWEEN 0 AND quantity)` | Không bán quá số suất (FS-03) |

### `t_flash_sale_purchase`

Ai đã mua món nào trong đợt. M7, thiết kế.

| Cột                  | Kiểu           | Null  | Mặc định | Khóa                   | Mô tả                      |
| -------------------- | -------------- | ----- | -------- | ---------------------- | -------------------------- |
| `id`                 | SERIAL         | Không |          | PK                     |                            |
| `flash_sale_item_id` | INTEGER        | Không |          | FK `t_flash_sale_item` |                            |
| `user_id`            | INTEGER        | Không |          | FK `mst_user`          |                            |
| `order_id`           | INTEGER        | Không |          | FK `t_order`           |                            |
| `released_at`        | TIMESTAMPTZ(3) | Có    |          |                        | Đã trả lại suất vì hủy đơn |
| `created_at`         | TIMESTAMPTZ(3) | Không | `now()`  |                        |                            |

| Ràng buộc, index                | Loại   | Nội dung                                                  | Để làm gì               |
| ------------------------------- | ------ | --------------------------------------------------------- | ----------------------- |
| `uq_t_flash_sale_purchase_user` | UNIQUE | `(flash_sale_item_id, user_id) WHERE released_at IS NULL` | Mỗi người 1 món (FS-02) |
