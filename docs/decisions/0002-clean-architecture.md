# ADR-0002: Clean architecture trong từng module

- **Trạng thái:** đã chọn
- **Ngày:** 2027-01-01
- **Bổ sung cho:** [ADR-0001](0001-modular-monolith.md). Việc chia module, Action / Query và quy ước API giữ nguyên.

## Bối cảnh

Ở ADR-0001, Action gọi thẳng Prisma. Cách đó ngắn, nhưng luật nghiệp vụ nằm lẫn với câu truy vấn, và muốn test một use case thì phải có database. Người học cũng muốn học clean architecture qua dự án này.

## Quyết định

- Bốn lớp `domain`, `application`, `infrastructure`, `http`, import chỉ hướng vào trong.
- `application` khai báo port, `infrastructure` hiện thực, file `*.module.ts` nối hai bên.
- Transaction đi qua port `TransactionManager`.
- Lỗi nghiệp vụ không mang HTTP status.
- `pnpm arch:check` kiểm tra các điều trên.

## Hệ quả

- Test use case không cần database, và đổi cách lưu trữ không đụng tới nghiệp vụ.
- Thêm một port và một repository cho mỗi nhóm dữ liệu, kể cả khi chỉ là CRUD.
- Vài bảo đảm vẫn phải nằm ở database: khóa, unique, `lock_version`. Port ghi rõ các bảo đảm này trong comment, và feature test kiểm tra chúng.
