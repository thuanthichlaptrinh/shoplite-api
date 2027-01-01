# Identity

Tài khoản, phiên đăng nhập, role và quyền.

- **Sở hữu bảng:** `mst_user`, `mst_role`, `mst_role_permission`, `mst_user_role`, `tmp_refresh_token`, `t_audit_log`
- **API:** `/auth`, `/admin/users`, `/admin/roles`, `/admin/permissions`
- **Quy tắc:** `AUTH-*`, `USER-*`, `ROLE-*` trong `business-rules/02-identity.md` của `shoplite-doc`

## Module khác dùng gì

Chỉ import từ `public-api/index.ts`:

| Dùng                              | Để                                                            |
| --------------------------------- | ------------------------------------------------------------- |
| `@Public()`                       | Cho khách gọi, không cần đăng nhập                            |
| `@RequirePermission('shop.view')` | Chỉ nhân viên có quyền này. Nhận một mảng nếu cần nhiều quyền |
| `@CurrentUser()`                  | `id`, `roles`, `sessionId` của người gọi, đọc từ token        |
| `@CurrentAccess()`                | Quyền hiện tại của nhân viên, đọc từ database                 |

## Hai guard chạy cho toàn bộ ứng dụng

1. `AuthenticationGuard`: ai đang gọi? Chỉ đọc token, không hỏi database.
2. `PermissionGuard`: được làm không? Đọc role từ database ở mỗi request, nên thu hồi quyền có hiệu lực ngay.

## Chỗ dễ làm hỏng

- **Thứ tự khóa:** role `SUPER_ADMIN`, rồi người dùng, rồi các role được gán. Đổi thứ tự là có thể khóa chéo. `SuperAdminKeeper` giữ thứ tự này.
- **Khóa dòng người dùng trước khi mở hoặc thu hồi phiên.** Nếu không, một lần đổi token đang chạy dở sẽ tạo phiên mới ngay sau khi vừa thu hồi hết.
- **`RefreshSessionAction` ném lỗi ngoài transaction**, để việc thu hồi phiên không bị rollback.
- **`Access.assertMayManage`** phải được gọi ở mọi use case đổi một người khác.
- Người dùng không có `deleted_at` mới được tính; kể cả khi đếm người giữ role.

## Thứ tự nên đọc

1. `domain/access.ts`: mọi luật về quyền, không cần database
2. `http/guards/`: hai guard
3. `application/actions/login.action.ts`, `refresh-session.action.ts`
4. `application/super-admin-keeper.ts`, `actions/lock-user.action.ts`
5. `tests/feature/staff.spec.ts`: các trường hợp tranh chấp và leo thang quyền
