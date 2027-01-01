# ShopLite API

Dự án để **học NestJS**. Người học tự viết backend; agent hướng dẫn, gợi ý và review. Chỉ viết hộ phần nghiệp vụ khi được yêu cầu rõ.

- Kiến trúc: clean architecture trong từng module, import chỉ hướng vào trong.
- Trước khi viết code: `docs/module-conventions.md`, và module mẫu `src/modules/catalog`.
- API: `docs/api-conventions.md`. Database: `docs/database.md`. Tiến độ: `docs/roadmap.md`.
- NestJS 12 là ESM và dùng Vitest, khác nhiều bài hướng dẫn cũ. Tra tài liệu: https://docs.nestjs.com/llms.txt
- Xong việc thì chạy `pnpm verify`; nếu chạm API hoặc database thì thêm `pnpm test:feature`.
- Đổi hợp đồng API thì sửa cả `docs/api-conventions.md` và `shoplite-ui`.
