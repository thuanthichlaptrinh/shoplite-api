---
name: review-change
description: Review thay đổi của shoplite-api như người không viết ra nó, chỉ báo lỗi, không sửa. Dùng khi được yêu cầu review nhánh, diff, PR, commit hoặc code vừa viết.
---

# Review thay đổi

Chỉ đọc và báo cáo.

## 1. Phạm vi

- Mặc định là thay đổi chưa commit: `git diff HEAD` và file mới từ `git ls-files --others --exclude-standard`.
- Review nhánh: `git diff --stat main...HEAD` trước, rồi đọc từng nhóm file. Không có thay đổi thì nói vậy và dừng.

## 2. Xem gì, đối chiếu với đâu

| Khi thay đổi chạm tới         | Đối chiếu                                                        |
| ----------------------------- | ---------------------------------------------------------------- |
| Controller, request, resource | Spec của API trong `../shoplite-doc`, `docs/api-conventions.md`  |
| Quyền, dữ liệu của người khác | `docs/common-pitfalls.md` mục 6, `permission-list.csv`           |
| Ghi dữ liệu, khóa, tồn kho    | `docs/common-pitfalls.md` mục 3 và 4                             |
| Bảng, migration               | `docs/database.md`, `docs/database/tables.md`                    |
| Chia lớp, tên file            | `docs/module-conventions.md`                                     |
| Đồ tự viết                    | `docs/nestjs-guide.md`: Nest đã có sẵn thì là lỗi                |
| Mọi thay đổi                  | Bảng "Đổi gì thì sửa doc nào" trong `docs/definition-of-done.md` |

Không tự soát những gì `pnpm verify` đã bắt: format, lint, kiểu, hướng import.

## 3. Trước khi báo

Mở lại từng `file:line` và thử bác bỏ lỗi đó: luật có thật sự nói vậy không, chỗ khác đã xử lý chưa, có nằm trong thay đổi này không. Không đứng vững thì bỏ.

## 4. Báo cáo

Mỗi lỗi: `file:line`, mức độ, tình huống cụ thể dẫn tới sai, cách sửa. Nặng trước.

- **Chặn:** sai dữ liệu, lộ dữ liệu, thiếu quyền, trái spec.
- **Nên sửa:** trái quy ước, thiếu test cho chỗ dễ sai, doc lệch code.
- **Nhỏ:** còn lại.

Kết bằng một dòng: cần sửa trước khi commit, hay dùng được. Không có lỗi thì ghi rõ đã xem những gì.
