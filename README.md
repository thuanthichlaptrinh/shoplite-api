# ShopLite API

Backend của ShopLite, một sàn thương mại điện tử thu gọn lấy cảm hứng từ Shopee. Mục tiêu chính là **học NestJS** qua một luồng mua hàng hoàn chỉnh:

> xem sản phẩm → giỏ hàng → đặt hàng → thanh toán → người bán xử lý đơn

**Trạng thái:** xong backend giai đoạn 1 và 2. Đã có `catalog` (danh mục, sản phẩm, API xem hàng) và `identity` (đăng nhập, người dùng, role, quyền).

## Chạy

Chọn một trong hai cách. Cả hai dùng cổng 3000 và chung một database, nên không bật cùng lúc.

### Cách 1: tất cả trong Docker

Chỉ cần Docker, không cần cài Node hay tạo `.env`:

```bash
make init           # lần đầu: dựng image, bật, chạy migration, tạo dữ liệu mẫu
```

API ở http://localhost:3000/docs. Sửa code trong `src/` thì API tự nạp lại. Những lần sau:

| Lệnh            | Việc                                       |
| --------------- | ------------------------------------------ |
| `make up`       | Bật API và PostgreSQL                      |
| `make down`     | Tắt, giữ nguyên dữ liệu                    |
| `make up-build` | Bật và dựng lại image, sau khi đổi package |
| `make migrate`  | Chạy migration mới                         |
| `make test`     | Feature test                               |
| `make logs`     | Xem log                                    |
| `make image`    | Dựng image để chạy thật, không có mã nguồn |

### Cách 2: API trên máy, chỉ PostgreSQL trong Docker

Cần Node 22.22+, pnpm 12 và Docker. Hợp khi cần gỡ lỗi bằng IDE.

```bash
cp .env.example .env
pnpm install
pnpm db:up          # chỉ bật PostgreSQL, ở cổng 5433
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

**Đăng nhập thử:** `pnpm db:seed` hoặc `make init` tạo một `SUPER_ADMIN` theo `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` trong `.env`, hoặc trong `compose.yml` nếu chạy bằng Docker. Gọi `POST /api/v1/auth/login`, đổi mật khẩu ở `POST /api/v1/auth/password/change`, rồi bấm **Authorize** ở Swagger và dán `access_token`.

> Các giá trị trong `.env.example` và `compose.yml` chỉ dùng ở máy mình. Chạy thật thì phải đổi `JWT_SECRET` và mật khẩu, và để `COOKIE_SECURE=true`.

## Các repo

| Repo           | Vai trò                                                   |
| -------------- | --------------------------------------------------------- |
| `shoplite-api` | Backend NestJS, kèm quy ước kỹ thuật và thiết kế database |
| `shoplite-ui`  | Frontend React + Ant Design                               |
| `shoplite-doc` | Tài liệu chung: nghiệp vụ, milestone, task, test case     |
| `shoplite-rag` | Chưa chốt phạm vi                                         |

## Tech stack

| Phần             | Công nghệ                              | Dùng từ                |
| ---------------- | -------------------------------------- | ---------------------- |
| Framework        | NestJS, TypeScript, REST, Swagger      | GĐ 1                   |
| Database         | PostgreSQL, Prisma                     | GĐ 1                   |
| Môi trường local | Docker Compose                         | GĐ 1                   |
| Xác thực         | JWT access token + refresh token       | GĐ 2                   |
| Lưu ảnh          | Ổ đĩa local, sau đó kho tương thích S3 | GĐ 3                   |
| Test             | Vitest, Supertest                      | GĐ 1, trọng tâm ở GĐ 4 |
| Cache, queue     | Redis, BullMQ                          | GĐ 5                   |

Chưa dùng microservices, Kafka, Elasticsearch, GraphQL, Kubernetes. Ứng dụng là một khối duy nhất, chia module rõ ràng, bên trong mỗi module theo clean architecture. Tìm kiếm dùng full-text search của PostgreSQL.

## Tài liệu

- [AGENTS.md](AGENTS.md): điểm bắt đầu cho agent và người mới
- [docs/bruno-api/](docs/bruno-api/README.md): gọi thử API bằng Bruno
- [docs/](docs/README.md): quy ước, hướng dẫn dùng NestJS, cách thêm tính năng, lỗi hay gặp
- Repo `shoplite-doc`: nghiệp vụ, spec từng API, quyền, milestone, task, test case
