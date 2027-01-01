# ShopLite API

Backend NestJS của ShopLite, dự án để **học NestJS**. File này chỉ là bảng chỉ đường: luật chung và chỗ cần đọc. Đọc đúng file của việc đang làm, không cần đọc hết.

## Luật bắt buộc

1. **Dùng đồ có sẵn của NestJS trước.** Chỉ tự viết khi Nest và các gói chính thức `@nestjs/*` không có, và ghi lý do. Xem [docs/nestjs-guide.md](docs/nestjs-guide.md).
2. **Sửa code thì sửa doc trong cùng lần làm.** Bảng "đổi gì thì sửa doc nào" ở [docs/definition-of-done.md](docs/definition-of-done.md).
3. **Không tự quyết luật nghiệp vụ.** Spec không nói, hoặc hai nơi nói khác nhau: nêu cả hai và hỏi. Code chỉ cho biết hiện trạng, không thay được spec.
4. **Import chỉ hướng vào trong**, module gọi nhau qua `public-api/`. `pnpm arch:check` chặn sai.
5. **Controller không có nghiệp vụ.** Nó đổi request thành input, gọi một use case, đổi kết quả thành resource.
6. **Migration đã chạy thì không sửa**, tạo file mới.
7. **Không commit, push, hay đổi nhánh.** Người dùng tự làm; agent chỉ đưa câu lệnh khi được hỏi.

## Việc đang làm thì đọc gì

| Việc                                   | Đọc trước                                                                          | Đối chiếu                              |
| -------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------- |
| Thêm hoặc sửa API                      | Spec trong `shoplite-doc`, rồi [thêm một tính năng](docs/guides/add-a-feature.md)  | [Quy ước API](docs/api-conventions.md) |
| Đặt file, đặt tên, chia lớp            | [Quy ước module](docs/module-conventions.md)                                       | Module mẫu `src/modules/catalog`       |
| Dùng pipe, guard, interceptor, config… | [Hướng dẫn dùng NestJS](docs/nestjs-guide.md)                                      | https://docs.nestjs.com/llms.txt       |
| Bảng, cột, migration                   | [Chi tiết từng bảng](docs/database/tables.md), [quy tắc dữ liệu](docs/database.md) | `prisma/schema/`                       |
| Khóa, transaction, ghi cùng lúc        | [Lỗi hay gặp](docs/common-pitfalls.md) mục 3, 4                                    | `delete-category.action.ts`            |
| Viết test                              | [Quy ước module](docs/module-conventions.md#test)                                  | `src/modules/catalog/tests`            |
| Vì sao thiết kế như vậy                | [docs/decisions/](docs/decisions/)                                                 |                                        |

`shoplite-doc` thường nằm ở `../shoplite-doc`. Ở đó: danh sách API (`document-hub/specifications/api/api-list.csv`), quy tắc nghiệp vụ, spec từng API, quyền, task.

## Skill

Trong `.claude/skills/`. Skill chỉ ghi trình tự và trỏ tới `docs/`; quy tắc mới thì viết vào `docs/`, không viết vào skill.

| Việc                        | Skill           |
| --------------------------- | --------------- |
| Thêm hoặc sửa API           | `add-api`       |
| Kiểm tra trước khi báo xong | `done-check`    |
| Review thay đổi             | `review-change` |

## Trình tự làm

1. Tìm API trong `api-list.csv`, đọc spec và các quy tắc nó dẫn tới. Xem mục "Chưa chốt".
2. Chạy `git status --short`. Giữ nguyên các thay đổi không liên quan.
3. Đọc code và test gần chỗ sửa.
4. Làm thay đổi nhỏ nhất đáp ứng yêu cầu. Không thêm interface, lớp hay tùy chọn khi chưa có chỗ dùng.
5. Kiểm tra và sửa doc theo [định nghĩa hoàn thành](docs/definition-of-done.md), rồi mới báo xong.

## Lệnh

| Việc              | Lệnh                                                   |
| ----------------- | ------------------------------------------------------ |
| Chạy              | `pnpm dev`, Swagger ở `/docs`                          |
| Chạy bằng Docker  | `make init` lần đầu, sau đó `make up`. Xem `make help` |
| Gọi thử API       | Bruno, xem [docs/bruno-api](docs/bruno-api/README.md)  |
| Kiểm tra nhanh    | `pnpm verify`                                          |
| Test với database | `pnpm test:feature`, cần `pnpm db:up`                  |
| Sửa schema        | `pnpm db:migrate --name <tên>`, rồi `pnpm db:generate` |

## Ngôn ngữ

Trong code: tiếng Anh. Trong `docs/`: tiếng Việt, giữ nguyên thuật ngữ và tên code.

NestJS 12 là ESM và dùng Vitest, khác nhiều bài hướng dẫn cũ: import tương đối phải có đuôi `.js`.
