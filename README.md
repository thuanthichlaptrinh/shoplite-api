# ShopLite API

Backend của ShopLite, một sàn thương mại điện tử thu gọn lấy cảm hứng từ Shopee. Mục tiêu chính là **học NestJS** qua một luồng mua hàng hoàn chỉnh:

> xem sản phẩm → giỏ hàng → đặt hàng → thanh toán → người bán xử lý đơn

**Trạng thái:** giai đoạn 1. Đã có khung và module `catalog` với CRUD danh mục.

## Chạy

Cần Node 22.22+, pnpm 12 và Docker.

```bash
cp .env.example .env
pnpm install
pnpm db:up          # PostgreSQL ở cổng 5433
pnpm db:generate
pnpm db:deploy      # chạy các migration đã có
pnpm db:seed
pnpm dev            # http://127.0.0.1:3000/docs
```

| Lệnh                           | Việc                                                          |
| ------------------------------ | ------------------------------------------------------------- |
| `pnpm verify`                  | format, lint, kiểu, ranh giới module, unit test, build        |
| `pnpm test:feature`            | Test API với PostgreSQL thật, tự tạo database `shoplite_test` |
| `pnpm db:migrate --name <tên>` | Tạo và chạy migration mới sau khi sửa schema                  |
| `pnpm db:studio`               | Xem dữ liệu                                                   |

> API `/admin` **chưa có đăng nhập** cho tới giai đoạn 2, nên mặc định chỉ nghe ở `127.0.0.1`. Đừng deploy trước lúc đó.

## Các repo

| Repo           | Vai trò                                |
| -------------- | -------------------------------------- |
| `shoplite-api` | Backend NestJS, nơi đặt tài liệu chung |
| `shoplite-ui`  | Frontend React + Ant Design            |
| `shoplite-rag` | Chưa chốt phạm vi                      |

## Tech stack

| Phần             | Công nghệ                              | Dùng từ                |
| ---------------- | -------------------------------------- | ---------------------- |
| Framework        | NestJS, TypeScript, REST, Swagger      | GĐ 1                   |
| Database         | PostgreSQL, Prisma                     | GĐ 1                   |
| Môi trường local | Docker Compose                         | GĐ 1                   |
| Xác thực         | JWT access token + refresh token       | GĐ 2                   |
| Lưu ảnh          | Ổ đĩa local, sau đó kho tương thích S3 | GĐ 3                   |
| Test             | Jest, Supertest                        | GĐ 1, trọng tâm ở GĐ 4 |
| Cache, queue     | Redis, BullMQ                          | GĐ 5                   |

Chưa dùng microservices, Kafka, Elasticsearch, GraphQL, Kubernetes. Ứng dụng là một khối duy nhất, chia module rõ ràng, bên trong mỗi module theo clean architecture. Tìm kiếm dùng full-text search của PostgreSQL.

## Tài liệu

- [Lộ trình học](docs/roadmap.md): 7 giai đoạn, việc cần làm và tiêu chí hoàn thành
- [Quy ước module](docs/module-conventions.md): clean architecture, cấu trúc thư mục, ranh giới
- [Thiết kế database](docs/database.md): các bảng, quy tắc dữ liệu, trạng thái đơn hàng
- [Quy ước API](docs/api-conventions.md): phân trang, lỗi, xác thực, những gì frontend cần khớp
- [ADR-0001](docs/decisions/0001-modular-monolith.md): vì sao chọn kiến trúc này và đã lược bỏ gì
- [ADR-0002](docs/decisions/0002-clean-architecture.md): vì sao dùng clean architecture
