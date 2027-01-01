# Thêm một tính năng

Ví dụ xuyên suốt: API sản phẩm trong `src/modules/catalog`. Mở các file đó bên cạnh khi đọc.

## 0. Đọc spec

Trong `shoplite-doc`: dòng của API trong `api-list.csv`, file spec, các quy tắc spec dẫn tới. Mục "Chưa chốt" còn câu ảnh hưởng tới code thì hỏi trước.

## 1. Bảng

1. Sửa `prisma/schema/<module>.prisma`: tên bảng và cột bằng `@map`, có đủ cột chung (`created_at`, `updated_at`, `deleted_at`, `created_by`, `updated_by`, `lock_version`).
2. `pnpm exec prisma migrate dev --create-only --name create_mst_product`.
3. Mở file SQL, thêm tay những gì Prisma không diễn tả được: unique chỉ tính dòng chưa xóa, `CHECK`.
4. `pnpm db:migrate`, `pnpm db:generate`, thêm dữ liệu mẫu vào `prisma/seed.ts`.

## 2. Từ trong ra ngoài

| Thứ tự | File                                                      | Viết gì                                                                                                        |
| ------ | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| 1      | `domain/product.ts`                                       | Entity `readonly`, không import gì của Nest hay Prisma. Luật nào tính được mà không cần database thì nằm ở đây |
| 2      | `application/dto/product.dto.ts`                          | Input của từng use case, `camelCase`                                                                           |
| 3      | `application/ports/product.repository.ts`                 | `abstract class` nói use case cần gì. Ghi rõ ném lỗi nào, có khóa không                                        |
| 4      | `application/actions/`, `queries/`                        | Mỗi use case một class có một hàm `execute`. Ghi dữ liệu thì bọc trong `transaction.run`                       |
| 5      | `infrastructure/persistence/prisma-product.repository.ts` | Hiện thực port. Đổi lỗi Prisma thành lỗi nghiệp vụ                                                             |
| 6      | `http/requests/product.request.ts`                        | Kiểm tra định dạng. Giới hạn theo đúng độ dài cột                                                              |
| 7      | `http/resources/product.resource.ts`                      | Liệt kê từng trường được công khai                                                                             |
| 8      | `http/admin-product.controller.ts`                        | Nối 6 → 4 → 7                                                                                                  |
| 9      | `catalog.module.ts`                                       | Khai báo controller, use case, port                                                                            |

**Phân quyền** khai báo ngay trên route, ở bước 8:

| Route            | Khai báo                                                           |
| ---------------- | ------------------------------------------------------------------ |
| `/admin/…`       | `@RequirePermission('product.manage')`. Thiếu thì test báo lỗi     |
| Ai cũng xem được | `@Public()`                                                        |
| Còn lại          | Không ghi gì: đăng nhập là đủ. Lấy người gọi bằng `@CurrentUser()` |

Quyền mới thì thêm vào `identity/domain/permission.ts` và `permission-list.csv`.

## 3. Kiểm tra ở đâu

| Loại                                      | Chỗ                                                       | Ví dụ                 |
| ----------------------------------------- | --------------------------------------------------------- | --------------------- |
| Định dạng, độ dài, khoảng giá trị         | Request                                                   | Giá từ 1              |
| Cần đọc dữ liệu                           | Action                                                    | Danh mục phải tồn tại |
| Phải đúng cả khi nhiều người ghi cùng lúc | Database: unique, `CHECK`, khóa, điều kiện trong `UPDATE` | Slug không trùng      |

Việc trong nhóm cuối mà chỉ kiểm tra ở action thì sớm muộn cũng sai.

## 4. Test

- **Unit** cho thứ tự và quyết định của use case: `delete-category.action.spec.ts` kiểm tra rằng khóa trước rồi mới tìm sản phẩm.
- **Feature** cho hợp đồng API và tranh chấp: `product.spec.ts` có test vừa thêm sản phẩm vừa xóa danh mục cùng lúc.

Test cần đăng nhập thì dùng `createUser` và `clientFor` trong `test/users.ts`:

```ts
const staff = await createUser(app, ['product.view']);
const api = await clientFor(app, staff.email);
await api().get('/api/v1/admin/products').expect(200);
```

Không test những gì Nest hay Prisma đã lo.

## 5. Xong

Thêm file `.yml` cho API vào [bộ Bruno](../bruno-api/README.md) và chạy thử. Sau đó chạy `pnpm verify` và `pnpm test:feature`, rồi sửa doc theo [định nghĩa hoàn thành](../definition-of-done.md).
