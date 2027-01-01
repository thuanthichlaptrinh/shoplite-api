# Catalog

Danh mục và sản phẩm.

- **Sở hữu bảng:** `mst_category`, `mst_product`
- **API:** `/admin/categories`, `/admin/products`, `/buyer/categories`, `/buyer/products`
- **Quy tắc:** `CAT-*` và `PRD-*` trong `business-rules/01-catalog.md` của `shoplite-doc`

## Chỗ dễ làm hỏng

- **Cây danh mục** chỉ được đổi lần lượt (`loadTreeForUpdate`). Nếu không, hai lần chuyển ngược nhau cùng lọt qua bước kiểm tra vòng.
- **Xóa danh mục và thêm sản phẩm** có thể chạy cùng lúc. Bên thêm giữ khóa `FOR SHARE` trên danh mục, bên xóa lấy khóa `FOR UPDATE` rồi mới tìm sản phẩm. Khóa ngoại không đủ vì danh mục chỉ xóa mềm.
- **API người mua** dùng resource riêng, không trả `stock` và `lock_version`.

## Thứ tự nên đọc

1. `http/requests/product.request.ts`: request được kiểm tra thế nào
2. `http/admin-product.controller.ts`: HTTP đổi thành input
3. `application/actions/create-product.action.ts`: use case, chỉ biết port và domain
4. `application/actions/delete-category.action.ts`: khóa trước, kiểm tra sau
5. `domain/category-tree.ts`: luật nghiệp vụ thuần
6. `application/ports/product.repository.ts`: use case cần gì từ nơi lưu trữ
7. `infrastructure/persistence/prisma-product.repository.ts`: hiện thực bằng Prisma
8. `catalog.module.ts`: nối port với bản hiện thực
9. `tests/unit`, `tests/feature/product.spec.ts`: hành vi mong đợi

Đến M3, giá và tồn kho chuyển sang biến thể, và các API ghi ở `/admin/products` bị gỡ.
