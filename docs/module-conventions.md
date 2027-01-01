# Quy ước module

Ứng dụng là một khối duy nhất, chia module theo nghiệp vụ. **Bên trong mỗi module theo clean architecture.** Mẫu để làm theo: [`src/modules/catalog`](../src/modules/catalog/README.md).

## Quy tắc phụ thuộc

Import chỉ được hướng vào trong. Lớp trong không biết lớp ngoài tồn tại.

```mermaid
flowchart LR
    http["http<br/>controller, request, resource"] --> application
    infrastructure["infrastructure<br/>Prisma, dịch vụ ngoài"] -- "hiện thực port" --> application
    application["application<br/>action, query, port"] --> domain["domain<br/>entity, luật nghiệp vụ"]
```

| Lớp               | Chứa                                                      | Được import                                             |
| ----------------- | --------------------------------------------------------- | ------------------------------------------------------- |
| `domain`          | Entity, luật nghiệp vụ                                    | `shared/kernel`                                         |
| `application`     | Use case, và **port**: những gì use case cần từ bên ngoài | `domain`, `shared/kernel`, `public-api` của module khác |
| `infrastructure`  | Hiện thực port bằng công nghệ cụ thể                      | `application`, `domain`, `shared/database`              |
| `http`            | Đổi HTTP thành input, đổi kết quả thành JSON              | `application`, `domain`, `shared/http`                  |
| `<tên>.module.ts` | Nối port với bản hiện thực                                | Mọi lớp trong module                                    |

`pnpm arch:check` chặn import sai, cấu hình ở `.dependency-cruiser.cjs`. Ngoài bảng trên còn có: module này chỉ gọi module khác qua `public-api/`, `shared/` không import `modules/`, không có import vòng.

**Ngoại lệ:** `application` được import `@nestjs/common`, chỉ để dùng `@Injectable()` và `Logger`. Bỏ `@Injectable()` thì phải khai báo tay từng use case trong module, tốn công mà không được thêm gì.

## Cấu trúc

```text
src/
├── main.ts, app.module.ts, app.setup.ts
├── shared/
│   ├── kernel/              # exception nghiệp vụ, Page, port TransactionManager; không dùng framework
│   ├── config/              # kiểm tra biến môi trường
│   ├── database/            # PrismaService, PrismaTransactionManager
│   └── http/                # pipe, interceptor, filter, request dùng chung
└── modules/<tên>/
    ├── domain/
    ├── application/
    │   ├── actions/         # ghi, mỗi use case một class
    │   ├── queries/         # đọc
    │   ├── dto/             # input của use case
    │   └── ports/           # abstract class mà infrastructure hiện thực
    ├── infrastructure/
    │   └── persistence/     # repository dùng Prisma
    ├── http/                # controller, requests/, resources/
    ├── public-api/          # thứ duy nhất module khác được import, gom ở index.ts
    ├── tests/unit, tests/feature
    ├── <tên>.module.ts
    └── README.md            # module sở hữu bảng nào, luật gì
```

Các module đã có khung thư mục, giữ bằng `.gitkeep`. Thêm file đầu tiên vào thư mục nào thì xóa `.gitkeep` ở đó.

| Module     | Phụ trách                          | GĐ   |
| ---------- | ---------------------------------- | ---- |
| `catalog`  | Danh mục, sản phẩm, biến thể       | 1, 3 |
| `identity` | Người dùng, đăng nhập, vai trò     | 2    |
| `shop`     | Shop của người bán                 | 3    |
| `ordering` | Giỏ hàng, đặt hàng, trạng thái đơn | 4    |
| `payment`  | Thanh toán, webhook                | 5    |

## Một request đi qua đâu

Ví dụ `PUT /api/v1/admin/categories/2`:

1. `ParseIdPipe` kiểm tra `id`, `ValidationPipe` kiểm tra body theo `UpdateCategoryRequest`.
2. `AdminCategoryController` đổi `snake_case` thành input, gọi `UpdateCategoryAction`.
3. Action mở transaction qua `TransactionManager`, lấy `CategoryTree` qua `CategoryRepository`.
4. `CategoryTree` quyết định có được chuyển danh mục không.
5. `PrismaCategoryRepository` ghi xuống PostgreSQL. Action không biết class này.
6. `CategoryResource` chọn các trường được công khai.
7. `EnvelopeInterceptor` bọc kết quả trong `{ data }`.

Nếu sai luật, domain ném `DomainException`. Chỉ `ApiExceptionFilter` biết lỗi nào ứng với status nào.

Pipe, interceptor, filter đều là của Nest và đăng ký một chỗ trong `AppModule`. Xem [Hướng dẫn dùng NestJS](nestjs-guide.md).

## Port và repository

- Port là `abstract class`, vì interface biến mất khi chạy nên Nest không inject theo nó được.
- Port nói theo nhu cầu của use case (`loadTreeForUpdate`), không nói theo database (`findMany`, `where`).
- Repository đổi lỗi của Prisma thành lỗi nghiệp vụ, và đổi record thành entity. Cột như `deleted_at` không lọt vào trong.
- Repository truy vấn qua `PrismaTransactionManager.client` để tự tham gia transaction đang mở.
- Chỉ tạo port cho thứ nằm ngoài ứng dụng: database, cổng thanh toán, email, kho ảnh. Không tạo interface cho use case.

## Đặt tên

| Loại       | File                            | Class                      |
| ---------- | ------------------------------- | -------------------------- |
| Ghi        | `create-category.action.ts`     | `CreateCategoryAction`     |
| Đọc        | `list-categories.query.ts`      | `ListCategoriesQuery`      |
| Port       | `category.repository.ts`        | `CategoryRepository`       |
| Hiện thực  | `prisma-category.repository.ts` | `PrismaCategoryRepository` |
| Request    | `category.request.ts`           | `CreateCategoryRequest`    |
| Resource   | `category.resource.ts`          | `CategoryResource`         |
| Controller | `admin-category.controller.ts`  | `AdminCategoryController`  |

- Không tạo thư mục theo loại kỹ thuật như `enums/`, `interfaces/`, `helpers/`.
- Project là ESM: import tương đối phải có đuôi `.js`.

## Test

- **Unit** là mặc định: `domain` chạy trực tiếp, use case chạy với port giả. Không cần Nest hay database.
- `test/feature` giữ các test không thuộc module nào, ví dụ bộ Bruno có đủ API không.
- **Feature** chạy qua HTTP với PostgreSQL thật, khi cần transaction, ràng buộc hoặc hợp đồng API.
- Viết test cho phần vừa quan trọng vừa dễ sai: tiền, tồn kho, phân quyền, trạng thái đơn, tranh chấp ghi. Không test những gì framework đã lo.
