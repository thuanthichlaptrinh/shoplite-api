# Catalog

Danh mục và sản phẩm.

- **Sở hữu bảng:** `mst_category`. `mst_product` sẽ thêm ở [bài tự làm của GĐ 1](../../../docs/roadmap.md#bài-tự-làm-sản-phẩm).
- **API:** `/api/v1/admin/categories`

## Luật

- `slug` là duy nhất trong các danh mục chưa xóa.
- Danh mục không được nằm dưới chính nó hoặc con cháu của nó.
- Không xóa được danh mục còn danh mục con.
- Thay đổi hình dạng cây chạy lần lượt (`loadTreeForUpdate`), để hai lần chuyển ngược nhau không cùng lọt qua bước kiểm tra.

## Thứ tự nên đọc

1. `http/requests/category.request.ts`: request được kiểm tra thế nào
2. `http/admin-category.controller.ts`: HTTP đổi thành input
3. `application/actions/update-category.action.ts`: use case, chỉ biết port và domain
4. `domain/category-tree.ts`: luật nghiệp vụ thuần
5. `application/ports/category.repository.ts`: use case cần gì từ nơi lưu trữ
6. `infrastructure/persistence/prisma-category.repository.ts`: hiện thực bằng Prisma, có khóa và `lock_version`
7. `catalog.module.ts`: nối port với bản hiện thực
8. `tests/unit/update-category.action.spec.ts`: test use case không cần database
9. `tests/feature/admin-category.spec.ts`: hành vi mong đợi nhìn từ ngoài
