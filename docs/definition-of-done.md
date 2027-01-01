# Định nghĩa hoàn thành

Chỉ nói "xong" khi mọi dòng áp dụng được đã đạt, với bằng chứng vừa chạy. Đọc code không phải bằng chứng. Việc nào chưa làm hoặc chưa kiểm tra được thì nói rõ.

## Kiểm tra

| Khi                                         | Chạy                                                                  |
| ------------------------------------------- | --------------------------------------------------------------------- |
| Luôn luôn                                   | `pnpm verify`: format, lint, kiểu, ranh giới module, unit test, build |
| Chạm API, truy vấn, schema hoặc transaction | `pnpm test:feature`                                                   |
| Thêm migration                              | Chạy trên database trống và chạy `pnpm db:seed` hai lần               |
| Thêm hoặc đổi API                           | Mở `/docs`, xem tham số và trường trả về có đúng spec                 |

Không xóa test, nới lint hay thêm ngoại lệ vào `.dependency-cruiser.cjs` để lấy kết quả xanh.

## Đổi gì thì sửa doc nào

| Đổi                         | `shoplite-doc`                                                   | Repo này                                                         |
| --------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------- |
| Request, response, mã lỗi   | Spec của API: nội dung, trạng thái, dòng lịch sử                 | `docs/api-conventions.md` nếu đổi quy ước chung                  |
| Thêm, bỏ, đổi đường dẫn API | `api-list.csv`, cả cột Code                                      |                                                                  |
| Luật nghiệp vụ              | `business-rules/`                                                | README của module                                                |
| Quyền                       | `permission-list.csv`                                            |                                                                  |
| Bảng, cột                   |                                                                  | `docs/database/tables.md` và `table-list.csv`                    |
| Việc đã làm xong            | `task-db/tasks.md`; cột Ghi chú của test case đã có test tự động |                                                                  |
| Cách viết code, công cụ     |                                                                  | `docs/module-conventions.md` hoặc `docs/nestjs-guide.md`         |
| Thay một quyết định cũ      |                                                                  | File mới trong `docs/decisions/`, sửa dòng cũ trỏ sang           |
| Thêm, bỏ, đổi API           |                                                                  | File `.yml` trong `docs/bruno-api/`; test báo lỗi khi thiếu      |
| Khóa thông báo lỗi mới      |                                                                  | Thêm câu dịch vào `locales/` của app dùng nó trong `shoplite-ui` |

Code và spec khác nhau thì phải sửa một trong hai ngay, không để lệch.

## Tự xem lại

- Có phần nào Nest có sẵn mà mình tự viết không?
- [Lỗi hay gặp](common-pitfalls.md): các mục khớp với chỗ vừa sửa.
- Có thay đổi nào ngoài yêu cầu không?
- Tên cũ còn sót ở đâu không? Tìm trong cả `src/` và `docs/`.
