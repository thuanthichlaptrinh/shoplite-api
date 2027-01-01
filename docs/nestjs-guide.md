# Hướng dẫn dùng NestJS

**Nguyên tắc:** cần gì thì tìm trong Nest trước. Tra https://docs.nestjs.com/llms.txt, rồi tới các gói chính thức `@nestjs/*`. Tự viết là lựa chọn cuối, và phải ghi lý do ở bảng cuối trang.

## Đang dùng

| Cần                          | Dùng của Nest                                                                                                  | Ở đâu                                            |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Biến môi trường              | `ConfigModule` với `validationSchema` là schema zod. Đọc bằng `ConfigService<Env, true>`                       | `shared/config/env.ts`                           |
| Kiểm tra body, query         | `ValidationPipe`, đăng ký bằng `APP_PIPE`                                                                      | `app.module.ts`, `shared/http/validation.ts`     |
| Kiểm tra `id` trên URL       | `ParseIntPipe`, mở rộng thành `ParseIdPipe` để chặn số quá lớn                                                 | `shared/http/parse-id.pipe.ts`                   |
| Ghép request có phần chung   | `IntersectionType`, `PartialType`, `PickType`, `OmitType` của `@nestjs/swagger`                                | `UpdateProductRequest`                           |
| Bọc kết quả trong `{ data }` | Interceptor, đăng ký bằng `APP_INTERCEPTOR`                                                                    | `shared/http/envelope.interceptor.ts`            |
| Đổi lỗi thành `{ error }`    | Exception filter, đăng ký bằng `APP_FILTER`                                                                    | `shared/http/api-exception.filter.ts`            |
| `/api/v1`                    | `setGlobalPrefix` và `enableVersioning` kiểu URI                                                               | `app.setup.ts`                                   |
| Swagger                      | Plugin của `@nestjs/swagger` trong `nest-cli.json`: tự đọc kiểu, giá trị mặc định, quy tắc kiểm tra và comment | `*.request.ts`, `*.resource.ts`                  |
| Nối port với bản hiện thực   | Custom provider `{ provide, useClass }`                                                                        | `*.module.ts`                                    |
| Ai đang gọi                  | Guard, đăng ký bằng `APP_GUARD`. **Mọi route đều cần đăng nhập**, trừ route có `@Public()`                     | `identity/http/guards/authentication.guard.ts`   |
| Được làm không               | Guard đọc `@RequirePermission('shop.view')`, tạo bằng `Reflector.createDecorator`                              | `identity/http/guards/permission.guard.ts`       |
| Người đang đăng nhập         | `@CurrentUser()`, `@CurrentAccess()`, tạo bằng `createParamDecorator`                                          | `identity/public-api/current-user.decorator.ts`  |
| Token                        | `JwtModule.registerAsync` và `JwtService` của `@nestjs/jwt`                                                    | `identity/infrastructure/security/jwt-tokens.ts` |
| Cookie                       | `cookie-parser`, đọc và ghi bằng `@Req()`, `@Res({ passthrough: true })` theo tài liệu của Nest                | `identity/http/auth.controller.ts`               |
| Header riêng của một route   | `@Header('Cache-Control', 'no-store')`                                                                         | `admin-user.controller.ts`                       |
| Quét mọi route trong test    | `DiscoveryService`, `MetadataScanner`                                                                          | `identity/tests/feature/staff.spec.ts`           |
| Mở, đóng kết nối database    | `OnModuleInit`, `OnModuleDestroy`, `enableShutdownHooks`                                                       | `shared/database/prisma.service.ts`              |
| Log                          | `Logger`                                                                                                       |                                                  |
| Test qua HTTP                | `Test.createTestingModule`                                                                                     | `test/create-test-app.ts`                        |

## Sẽ dùng khi tới lượt

| Cần                      | Dùng                                                                            | Milestone |
| ------------------------ | ------------------------------------------------------------------------------- | --------- |
| Nhận file                | `FileInterceptor`, `ParseFilePipe`, `MaxFileSizeValidator`, `FileTypeValidator` | M3        |
| Tác vụ định kỳ           | `@nestjs/schedule`                                                              | M5        |
| Queue                    | `@nestjs/bullmq`                                                                | M5        |
| Cache                    | `@nestjs/cache-manager`                                                         | M5        |
| Realtime                 | `@nestjs/websockets` với Socket.IO                                              | M6        |
| Giới hạn số request      | `@nestjs/throttler`                                                             | M7        |
| Kiểm tra server còn sống | `@nestjs/terminus`                                                              | M7        |

## Cách viết

- **Đăng ký thứ dùng chung bằng `APP_*` trong `AppModule`**, không `useGlobalPipes(new …)`. Nhờ vậy chúng inject được.
- **Controller trả thẳng resource.** Không tự bọc `{ data }`. Danh sách có phân trang thì trả `PaginatedResult.of(page, Resource.from)`.
- **Không viết `@ApiProperty` cho từng trường** trong `*.request.ts` và `*.resource.ts`, plugin tự sinh. Viết comment `/** … */` trên trường thì nó thành mô tả. Chỉ cần `@ApiDataResponse`, `@ApiPaginatedResponse` để nói API trả resource nào.
- **Query có giá trị mặc định** thì thêm `@ApiPropertyOptional()`. Plugin chỉ thấy trường không có dấu `?` nên ghi nhầm là bắt buộc.
- **Số trên query** cần `@Type(() => Number)`. Số trong body thì không, để `"1000"` bị từ chối.
- **Ném lỗi nghiệp vụ** bằng lớp con của `DomainException`, không ném `HttpException` trong `domain` hay `application`.

Plugin Swagger chỉ chạy khi build bằng `nest build` hoặc `nest start`. Vitest không chạy nó, nên test không thấy schema Swagger.

## Phần tự viết, và lý do

| Phần                                      | Vì sao Nest không đủ                                                                                                |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `TransactionManager` và bản Prisma        | Nest không quản lý transaction. Dùng `AsyncLocalStorage` theo đúng công thức trong tài liệu của Nest                |
| `requestIdMiddleware`                     | Nest không có sẵn mã request. Gắn bằng `app.use` để chạy trước bộ đọc JSON, nhờ vậy lỗi JSON hỏng vẫn có `trace_id` |
| `toErrorDetails`                          | Đổi lỗi của `ValidationPipe` sang định dạng chung với frontend, truyền qua `exceptionFactory`                       |
| `ApiDataResponse`, `ApiPaginatedResponse` | Gộp các decorator của `@nestjs/swagger` bằng `applyDecorators`, vì plugin không biết có lớp bọc `{ data }`          |
