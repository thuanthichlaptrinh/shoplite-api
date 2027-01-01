---
name: add-api
description: Viết mới hoặc sửa một API của shoplite-api, từ spec tới lúc chạy được. Dùng khi được yêu cầu làm một task M?-API-??, thêm hay sửa endpoint, use case, quyền, bảng hoặc migration (làm API, viết backend, thêm cột, code tiếp task API).
---

# Thêm hoặc sửa API

Skill chỉ ghi trình tự. Luật nằm trong `docs/`, đọc đúng mục đang cần.

1. **Tìm spec.** Trong `../shoplite-doc`: dòng của API ở `document-hub/specifications/api/api-list.csv`, file spec, các quy tắc nó dẫn tới. Cột Kế hoạch là `Đề xuất` thì chưa được duyệt: dừng và hỏi. Mục "Chưa chốt" còn câu ảnh hưởng tới code cũng vậy.
2. **Xem hiện trạng.** `git status --short`, rồi đọc code và test cạnh chỗ sửa. Module mẫu là `src/modules/catalog`.
3. **Viết** theo thứ tự trong `docs/guides/add-a-feature.md`: bảng, domain, application, infrastructure, http, module.
   - Trước khi tự viết pipe, guard, interceptor hay tiện ích: tra `docs/nestjs-guide.md`, chưa có thì tra https://docs.nestjs.com/llms.txt.
   - Khóa, transaction, kiểm tra rồi mới ghi: đọc mục 3 và 4 của `docs/common-pitfalls.md`.
4. **Test** theo mục Test của `docs/module-conventions.md`. Luôn có test cho: thiếu quyền, dữ liệu của người khác, và tranh chấp nếu có khóa.
5. **Bruno.** Thêm hoặc sửa file `.yml` theo `docs/bruno-api/README.md`.
6. **Kết thúc** bằng skill `done-check`.

Không sửa migration đã chạy. Không commit, push hay đổi nhánh.
