DC ?= docker compose

.PHONY: help init up up-build down migrate seed test logs shell image

help:
	@printf "Chạy bằng Docker, không cần Node trên máy:\n"
	@printf "  make init      - Lần đầu: dựng image, bật, chạy migration, tạo dữ liệu mẫu\n"
	@printf "  make up        - Bật API và PostgreSQL\n"
	@printf "  make up-build  - Như trên, dựng lại image. Dùng sau khi đổi package\n"
	@printf "  make down      - Tắt, giữ nguyên dữ liệu\n"
	@printf "  make migrate   - Chạy các migration mới\n"
	@printf "  make seed      - Tạo dữ liệu mẫu, chạy lại nhiều lần được\n"
	@printf "  make test      - Feature test, dùng database shoplite_test\n"
	@printf "  make logs      - Xem log của API\n"
	@printf "  make shell     - Mở shell trong container API\n"
	@printf "  make image     - Dựng image để chạy thật: shoplite-api:latest\n"

# Migrations come first: the API is healthy only once its tables exist.
init:
	$(DC) build
	$(MAKE) migrate
	$(MAKE) up
	$(MAKE) seed

up:
	$(DC) up -d --wait

up-build:
	$(DC) up -d --build --wait

down:
	$(DC) down

migrate:
	$(DC) run --rm migrate

seed:
	$(DC) exec -T app pnpm db:seed

test:
	$(DC) exec -T app pnpm test:feature

logs:
	$(DC) logs -f app

shell:
	$(DC) exec app bash

image:
	docker build -f docker/node/Dockerfile --target runtime -t shoplite-api:latest .
