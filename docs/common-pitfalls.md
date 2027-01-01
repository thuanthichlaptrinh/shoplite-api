# Lỗi hay gặp

Tra theo việc đang sửa, đọc mục đó trước khi viết và một lần nữa trước khi báo xong.

| Đang sửa                                  | Đọc mục |
| ----------------------------------------- | ------- |
| Request, tham số query                    | 1       |
| Resource, trường trả về                   | 2       |
| Sửa hoặc xóa bản ghi                      | 3       |
| Kiểm tra rồi mới ghi, tồn kho, trạng thái | 4       |
| Danh sách, phân trang                     | 5       |
| Dữ liệu thuộc về một người hay một shop   | 6       |
| Gọi dịch vụ ngoài, gửi email              | 7       |

## 1. Đầu vào

- Số không có `@Max`: vượt cỡ cột thì database báo lỗi và API trả 500. Dùng `MAX_INT4`.
- `@MaxLength` khác độ dài cột.
- Trường được phép `null` thì vẫn bắt buộc gửi: `@ValidateIf((_, value) => value !== null)`. Dùng `@IsOptional()` sẽ không phân biệt được "để trống" với "quên gửi".

## 2. Trả về

- Trả thẳng entity hoặc record của Prisma: thêm cột mới là lộ ra ngoài. Luôn đi qua `Resource.from`.
- API người mua không trả `stock`, `lock_version`, email, hay lý do nội bộ.
- Đổi tên, kiểu hoặc tính `null` của trường đang có là phá frontend. Hỏi trước, và sửa cả `shoplite-ui`.

## 3. Ghi đè

- Đọc `lock_version` rồi so trong code: hai người vẫn lọt qua cùng lúc. So ngay trong `UPDATE … WHERE lock_version = ?`, 0 dòng nghĩa là đã cũ.
- Ghi số tuyệt đối lên thứ người khác cũng đang đổi, như tồn kho. Cộng trừ ngay trong câu lệnh.

## 4. Kiểm tra rồi mới ghi

- Giữa lúc kiểm tra và lúc ghi, người khác có thể chen vào. **Khóa trước, kiểm tra sau.** Xem `DeleteCategoryAction`.
- Khóa ngoại không chặn được xóa mềm.
- Khóa nhiều dòng thì theo `id` tăng dần, nếu không hai bên khóa chéo nhau.
- Lấy khóa ngoài transaction thì khóa nhả ngay. Repository gọi `assertActive()` để báo lỗi sớm.
- Ném lỗi bên trong transaction khi có thứ cần được lưu lại: nó bị rollback. Xem `RefreshSessionAction`.
- Băm mật khẩu hoặc gọi mạng trong transaction. Làm trước, rồi vào transaction đọc lại dữ liệu đã khóa.
- Chuyển trạng thái bằng một câu có điều kiện trạng thái cũ, không đọc rồi mới ghi.

## 5. Danh sách

- Sắp xếp theo cột có thể trùng mà thiếu `id`: dòng bị lặp hoặc mất giữa hai trang.
- Gọi thêm một câu truy vấn cho mỗi dòng. Lấy cả trang bằng `in` hoặc `include`.
- Lọc theo danh mục cha mà quên danh mục con.

## 6. Phân quyền dữ liệu

- Nhận `shop_id`, `user_id` từ client. Lấy từ người đang đăng nhập.
- Trả 403 cho dữ liệu của người khác làm lộ là nó có tồn tại. Trả 404.
- Thêm route `/admin` mà quên `@RequirePermission`. Test trong `staff.spec.ts` bắt được.
- Thao tác trên một người mà quên `assertMayManage`: nhân viên cấp lại mật khẩu cho người có quyền cao hơn là chiếm được tài khoản đó.
- Kiểm tra quyền bằng tên role. Kiểm tra bằng quyền, vì role do người dùng tạo và đổi được.

## 7. Bên ngoài

- Gọi mạng hoặc gửi email bên trong transaction: giữ khóa lâu, và rollback không thu lại được email.
- Log mật khẩu, token, địa chỉ, nội dung tin nhắn.
