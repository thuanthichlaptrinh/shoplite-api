# ADR-0001: Modular monolith

- **Trạng thái:** đã chọn
- **Ngày:** 2027-01-01

## Bối cảnh

ShopLite dùng để học NestJS. Cấu trúc mặc định của Nest (controller, service) dễ bắt đầu, nhưng khi có giỏ hàng, đơn hàng và thanh toán thì service phình to và các module gọi chéo nhau. Kiến trúc dưới đây theo một modular monolith đang chạy thật mà người học đã quen, để kiến thức dùng lại được.

## Quyết định

- Một ứng dụng, chia module theo nghiệp vụ, module gọi nhau qua `public-api/`.
- Mỗi use case là một Action (ghi) hoặc Query (đọc), không gom vào một `CategoryService`.
- Ranh giới được máy kiểm tra (`pnpm arch:check`).
- API dùng envelope `data` / `error`, `snake_case`, `lock_version`.
- Database dùng tiền tố `mst_`, `t_`, cột audit và xóa mềm.

## Lược bỏ so với kiến trúc gốc

| Lược bỏ                            | Lý do                                                                                       |
| ---------------------------------- | ------------------------------------------------------------------------------------------- |
| Multi-tenant, mỗi khách một schema | ShopLite là một sàn, dữ liệu phân theo `shop_id`                                            |
| Permission key chi tiết            | Ban đầu cho rằng ba vai trò là đủ. **Đã thay bằng [ADR-0003](0003-role-and-permission.md)** |
| `Idempotency-Key` cho mọi `POST`   | Chỉ cần ở đặt hàng và thanh toán                                                            |
| Bảng audit log, outbox             | Xem lại ở GĐ 5                                                                              |
| `links` trong phân trang           | Frontend chỉ dùng `meta`                                                                    |
| Khóa chính `BIGINT`                | `BigInt` của JavaScript không đổi sang JSON được; `INTEGER` đủ cho dự án này                |

## Hệ quả

- Nhiều file nhỏ hơn cấu trúc mặc định của Nest, đổi lại mỗi file chỉ có một việc.
- Tài liệu Nest thường dùng `XxxService`. Khi đọc, hiểu mỗi method của nó tương ứng một Action hoặc Query ở đây.
- Prisma ghim ở 7.10.1. CLI đã có bản 8 nhưng `@prisma/client` chưa có, và hai gói phải cùng phiên bản.
