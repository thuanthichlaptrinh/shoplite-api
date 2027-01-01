# Quy ước API

Thỏa thuận giữa `shoplite-api` và `shoplite-ui`. Đổi ở đây thì phải đổi cả hai repo.

## URL

| Khu vực   | Tiền tố                 | Ai dùng                                                      |
| --------- | ----------------------- | ------------------------------------------------------------ |
| Quản trị  | `/api/v1/admin`         | Admin                                                        |
| Người bán | `/api/v1/seller`        | Chủ shop                                                     |
| Người mua | `/api/v1/buyer`         | Người mua; phần xem danh mục và sản phẩm không cần đăng nhập |
| Tài khoản | `/api/v1/auth`          | Mọi người                                                    |
| Thông báo | `/api/v1/notifications` | Người đã đăng nhập, mọi vai trò                              |
| Chat      | `/api/v1/conversations` | Người mua và chủ shop của hội thoại                          |
| Webhook   | `/api/v1/webhooks`      | Hệ thống ngoài, xác minh bằng chữ ký                         |

- Tài nguyên là danh từ số nhiều, `kebab-case`: `/admin/categories`.
- `GET` đọc, `POST` tạo, `PUT` sửa toàn bộ, `DELETE` xóa mềm.
- **Đổi trạng thái nghiệp vụ dùng `POST` với động từ ở cuối**, không dùng `PUT`: `POST /seller/orders/12/confirm`.
- Swagger ở `/docs`.

## Dữ liệu

- JSON key và query đều `snake_case`. Thời gian là ISO 8601 theo UTC.
- Trường lạ trong request bị từ chối.

```json
{ "data": { "id": 1, "name": "Laptop" } }
```

Danh sách có phân trang:

```http
GET /api/v1/admin/categories?page=1&per_page=20&keyword=lap&sort=-updated_at
```

```json
{ "data": [], "meta": { "total": 0, "page": 1, "per_page": 20, "total_pages": 0 } }
```

`per_page` tối đa 100. `sort=name` là tăng dần, `sort=-name` là giảm dần, chỉ nhận các cột cho phép.

## Lỗi

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Invalid request parameters.",
    "details": [
      { "field": "slug", "rule": "unique", "message_key": "validation.unique", "params": {} }
    ],
    "trace_id": "788e485a-66d2-4a3b-86b0-8c117c7380f6"
  }
}
```

- Frontend dịch `message_key` (hoặc `code` khi không có `details`), **không hiện `message`** của server.
- `trace_id` trùng với header `X-Request-Id` và có trong log của lỗi 500.
- Nghiệp vụ sai thì ném một lớp con của `DomainException`. Filter lo phần còn lại.

| Status | Khi nào                                                              |
| ------ | -------------------------------------------------------------------- |
| 400    | JSON hỏng, `id` trên URL không phải số nguyên từ 1 tới 2.147.483.647 |
| 401    | Chưa đăng nhập hoặc token hết hạn                                    |
| 403    | Đã đăng nhập nhưng thiếu vai trò hoặc quyền                          |
| 404    | Không tồn tại, **hoặc thuộc về người khác**                          |
| 409    | `lock_version` cũ, sai trạng thái, hết hàng                          |
| 422    | Trường sai, trùng giá trị, vi phạm luật nghiệp vụ                    |
| 500    | Lỗi hệ thống, không lộ nguyên nhân                                   |

Trả 404 thay cho 403 với dữ liệu của người khác để không lộ rằng nó tồn tại.

## Chống ghi đè

Bản ghi sửa được có `lock_version`. Client gửi lại đúng số đã đọc lúc mở form: trong body với `PUT`, trên query với `DELETE`. Nếu người khác đã sửa trước, API trả 409 `DB_OPTIMISTIC_LOCK_FAILED`.

## Xác thực

- Mọi API cần đăng nhập, trừ phần xem hàng, đăng ký, đăng nhập, đổi token, đăng xuất và webhook.
- **Access token** sống 15 phút, gửi qua `Authorization: Bearer <token>`. Frontend chỉ giữ trong bộ nhớ.
- **Refresh token** nằm trong cookie `httpOnly`, chỉ gửi tới `/api/v1/auth`, đổi mới mỗi lần dùng. Dùng lại token cũ thì cả phiên bị thu hồi, nên mỗi lúc chỉ được một request gọi `/auth/refresh`.
- **API `/admin`** kiểm tra từng quyền, đọc từ database ở mỗi request.

| `code`                     | Status | Frontend làm gì                            |
| -------------------------- | ------ | ------------------------------------------ |
| `UNAUTHENTICATED`          | 401    | Gọi `/auth/refresh` một lần rồi thử lại    |
| `REFRESH_TOKEN_INVALID`    | 401    | Xóa phiên, sang màn đăng nhập              |
| `INVALID_CREDENTIALS`      | 401    | Báo sai email hoặc mật khẩu                |
| `ACCOUNT_LOCKED`           | 403    | Báo tài khoản bị khóa                      |
| `PASSWORD_CHANGE_REQUIRED` | 403    | Mở form đổi mật khẩu                       |
| `FORBIDDEN`                | 403    | Tải lại quyền bằng `/auth/me`, vẽ lại menu |

## Idempotency (từ GĐ 4)

API đặt hàng và thanh toán nhận header `Idempotency-Key`. Gửi lại cùng key thì trả kết quả cũ, không tạo đơn thứ hai.
