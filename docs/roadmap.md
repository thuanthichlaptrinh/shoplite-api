# Lộ trình học

Mỗi giai đoạn thêm một tính năng thật và học một nhóm khái niệm NestJS. **Hết giai đoạn 4 là có MVP.** Giai đoạn 5–7 có thể chọn phần mình thích.

## Cách làm mỗi tính năng

1. Thiết kế bảng
2. Viết API
3. Viết test
4. Làm giao diện

Tự viết backend trước, sau đó mới nhờ review hoặc gợi ý.

## Giai đoạn 1: Nền tảng

**Học:** Module, Controller, Provider, Dependency Injection, clean architecture, DTO, `ValidationPipe`, Exception Filter, Prisma migration

- [x] Khởi tạo project NestJS, PostgreSQL bằng Docker Compose
- [x] Cấu hình biến môi trường, Swagger, CORS
- [x] CRUD danh mục (API và trang admin), là mẫu để làm theo
- [ ] **CRUD sản phẩm, có phân trang: bài tự làm đầu tiên**, xem hướng dẫn bên dưới
- [x] Trả lỗi theo [định dạng chung](api-conventions.md#lỗi)
- [ ] UI: danh sách sản phẩm, trang quản lý sản phẩm

Ở giai đoạn này `Product` tạm giữ giá và tồn kho. Giai đoạn 3 sẽ chuyển chúng sang `ProductVariant`, cũng là dịp tập viết migration có dữ liệu cũ.

### Bài tự làm: sản phẩm

Đọc [`src/modules/catalog`](../src/modules/catalog/README.md) theo thứ tự một request đi qua, rồi làm trong cùng module đó:

1. Thêm model `Product` vào `prisma/schema/catalog.prisma`, chạy `pnpm db:migrate --name create_mst_product --create-only`, thêm partial unique index cho `slug`, rồi chạy `pnpm db:migrate`.
2. Viết entity `Product` và các luật trong `domain/`, kèm unit test.
3. Viết port `ProductRepository`, rồi `CreateProductAction`, `UpdateProductAction`, `DeleteProductAction`, `ListProductsQuery` (lọc được theo `category_id`), `GetProductQuery`. Chưa đụng tới Prisma.
4. Viết `PrismaProductRepository` trong `infrastructure/`.
5. Viết request, resource và `AdminProductController`, nối tất cả trong `catalog.module.ts`.
6. Viết feature test cho các luật bên dưới, chạy `pnpm verify` và `pnpm test:feature`.

Tự trả lời trước khi viết:

- Danh mục không tồn tại hoặc đã xóa thì trả lỗi gì, ở trường nào?
- Xóa danh mục đang có sản phẩm thì sao? `DeleteCategoryAction` phải sửa thế nào?
- Giá bằng 0, giá âm, giá lẻ `1000.5` thì sao?

**Xong khi:** gửi dữ liệu sai thì lỗi hiện đúng ô trong form.

## Giai đoạn 2: Xác thực và phân quyền

**Học:** Guard, custom decorator, JWT, băm mật khẩu

- [ ] Đăng ký, đăng nhập, đăng xuất
- [ ] Access token và refresh token
- [ ] Vai trò `BUYER`, `SELLER`, `ADMIN`
- [ ] Decorator `@CurrentUser()` và `@Roles()`
- [ ] UI: đăng nhập, đăng ký, chặn trang theo vai trò

**Xong khi:** buyer gọi API của admin nhận 403, chưa đăng nhập nhận 401.

## Giai đoạn 3: Shop và sản phẩm đầy đủ

**Học:** quan hệ dữ liệu, upload file, index, Interceptor

- [ ] Người dùng mở shop
- [ ] Biến thể sản phẩm (size, màu), chuyển giá và tồn kho sang biến thể
- [ ] Upload ảnh qua một `StorageService`, để sau này đổi nơi lưu mà không sửa chỗ khác
- [ ] Tìm kiếm, lọc theo giá và danh mục, sắp xếp
- [ ] UI: trang chi tiết sản phẩm, trang quản lý của người bán

**Xong khi:** seller A không sửa được sản phẩm của seller B, kể cả khi gọi thẳng API. Có test cho việc này.

## Giai đoạn 4: Giỏ hàng và đặt hàng (MVP)

**Học:** transaction, race condition, máy trạng thái, unit test và e2e test

- [ ] Thêm, sửa, xóa sản phẩm trong giỏ
- [ ] Đặt hàng COD, tách đơn theo shop
- [ ] Trừ tồn kho trong transaction
- [ ] Chuyển trạng thái đơn, hủy đơn và trả hàng về kho
- [ ] UI: giỏ hàng, đặt hàng, đơn của tôi, đơn của shop

**Bài tập:** viết bản trừ kho ngây thơ (đọc rồi ghi), gửi 50 request mua cùng lúc để thấy lỗi bán âm kho, sau đó mới sửa.

**Xong khi:** tồn kho là 1, 50 request đồng thời thì đúng 1 đơn thành công và tồn kho bằng 0.

## Giai đoạn 5: Thanh toán và tác vụ nền

**Học:** webhook, idempotency, queue, cron, cache

- [ ] Thanh toán sandbox (VNPay hoặc MoMo)
- [ ] Xác minh chữ ký webhook
- [ ] Gửi email qua BullMQ
- [ ] Tự hủy đơn quá hạn thanh toán
- [ ] Cache danh mục bằng Redis

Cổng thanh toán không gọi được vào `localhost`, nên khi thử webhook cần một tunnel công khai.

**Xong khi:** gửi cùng một webhook 2 lần thì đơn chỉ được xử lý 1 lần.

## Giai đoạn 6: Tương tác

**Học:** WebSocket Gateway, event

- [ ] Đánh giá sản phẩm, chỉ dành cho người đã nhận hàng
- [ ] Voucher
- [ ] Thông báo realtime hoặc chat giữa người mua và shop

**Xong khi:** đơn đổi trạng thái thì người mua thấy thông báo mà không cần tải lại trang.

## Giai đoạn 7: Chịu tải và deploy

**Học:** rate limit, load test, logging, CI/CD

- [ ] Flash sale có giới hạn số lượng
- [ ] Rate limit
- [ ] Log có cấu trúc và request id
- [ ] CI chạy lint và test
- [ ] Deploy

Dùng tên, logo và dữ liệu mẫu của riêng mình, không dùng tài sản thương hiệu của Shopee.

**Xong khi:** load test flash sale không bán quá số lượng.
