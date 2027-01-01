# ADR-0003: Phân quyền bằng role và quyền

- **Trạng thái:** đã chọn
- **Ngày:** 2027-01-01
- **Thay cho:** dòng "Permission key chi tiết" trong [ADR-0001](0001-modular-monolith.md)

## Bối cảnh

Ba vai trò cố định không cho phép tạo nhân viên chỉ làm một phần việc, ví dụ chỉ xem đơn. Muốn thêm một loại nhân viên thì phải sửa code.

## Quyết định

- Quyền là hằng số trong code (`shop.moderate`), đặt cạnh guard. Role nằm trong database và chọn quyền từ danh sách đó.
- API `/admin` khai báo `@RequirePermission('…')`, **không** kiểm tra theo tên role.
- `BUYER` và `SELLER` vẫn là role, kiểm tra theo access token. Chúng không mang quyền quản trị.
- Quyền quản trị đọc từ database ở mỗi request, không đặt trong token.

## Hệ quả

- Thu hồi quyền có hiệu lực ngay, đổi lại mỗi request `/admin` thêm một câu truy vấn. Chấp nhận được vì lượng dùng ít; khi cần thì cache trong Redis và xóa cache lúc đổi role.
- Thêm một quyền mới phải sửa code, vì quyền chỉ có nghĩa khi có chỗ kiểm tra nó.
- Một test quét mọi route `/admin` để chắc chắn không route nào quên khai báo quyền.
