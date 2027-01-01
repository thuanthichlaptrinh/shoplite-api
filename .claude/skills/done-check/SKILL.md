---
name: done-check
description: Kiểm tra trước khi báo một việc ở shoplite-api đã xong. Dùng khi vừa sửa code, schema hoặc doc và sắp báo kết quả, hoặc khi được hỏi đã xong chưa, đã test chưa.
---

# Kiểm tra trước khi báo xong

Làm đúng `docs/definition-of-done.md`:

1. Chạy các lệnh ở bảng "Kiểm tra" áp dụng cho thay đổi này. `pnpm test:feature` cần database: `pnpm db:up`, hoặc `make test` nếu đang chạy bằng Docker.
2. Đi hết bảng "Đổi gì thì sửa doc nào". Dòng nào áp dụng mà chưa sửa thì sửa luôn, kể cả ở `../shoplite-doc`.
3. Trả lời bốn câu ở mục "Tự xem lại".

Báo lại:

- Đã đổi gì, mỗi ý một dòng.
- Lệnh đã chạy và kết quả thật, gồm số test. Lỗi thì chép nguyên văn.
- Việc chưa làm hoặc chưa kiểm tra được. Còn mục này thì không được nói là đã xong.
- Các lệnh commit để người dùng tự chạy: chia nhỏ theo nội dung, mỗi lệnh một khối, kiểu `feat:`, `fix:`, `docs:`.

Không xóa test hay nới lint để lấy kết quả xanh. Không tự commit.
