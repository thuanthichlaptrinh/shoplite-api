# Bruno

Bộ request để gọi thử API, mở bằng [Bruno](https://www.usebruno.com). Mọi file là `.yml`.

## Dùng trong Bruno

1. Chạy API: `pnpm db:up`, `pnpm db:deploy`, `pnpm db:seed`, `pnpm dev`. Trong `.env` để `COOKIE_SECURE=false`. Hoặc dùng Docker: `make init`.
2. Bruno → **Open Collection** → chọn thư mục `docs/bruno-api/shoplite-api`.
3. Chọn môi trường **Local** ở góc trên bên phải.
4. Lần đầu: chạy lần lượt **Login Admin First Time**, **Change Temporary Password**, **Login Admin**. Các lần sau chỉ cần **Login Admin**.

Từ đó mọi request quản trị tự có token. Token sống 15 phút; hết hạn thì chạy lại **Login Admin**.

## Chạy cả bộ

Trong Bruno: chuột phải vào tên bộ → **Run**. Hoặc từ dòng lệnh:

```bash
cd docs/bruno-api/shoplite-api && npx @usebruno/cli run --env Local
```

Các request xếp theo thứ tự tạo → sửa → xóa và tự dọn danh mục, sản phẩm, role, nhân viên đã tạo. Mỗi lần chạy để lại một người mua mới.

## Khi thêm hoặc sửa API

Sửa file ở đây trong cùng lần làm. `pnpm test:feature` báo lỗi khi một API chưa có file, hoặc một file gọi API không còn tồn tại.

- Mã spec ghi ở dòng đầu của `docs`.
- Giá trị dùng cho request sau thì lưu bằng `bru.setVar`, không dùng `setEnvVar`, để token không bị ghi vào file.
- Không ghi mật khẩu hay token thật vào `environments/`.
