-- CreateTable
CREATE TABLE "mst_user" (
    "id" SERIAL NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "password_hash" VARCHAR(255) NOT NULL,
    "full_name" VARCHAR(100) NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    "must_change_password" BOOLEAN NOT NULL DEFAULT false,
    "last_login_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "lock_version" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "mst_user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mst_role" (
    "id" SERIAL NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" VARCHAR(300) NOT NULL DEFAULT '',
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "lock_version" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "mst_role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mst_role_permission" (
    "role_id" INTEGER NOT NULL,
    "permission" VARCHAR(50) NOT NULL,
    "created_by" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mst_role_permission_pkey" PRIMARY KEY ("role_id","permission")
);

-- CreateTable
CREATE TABLE "mst_user_role" (
    "user_id" INTEGER NOT NULL,
    "role_id" INTEGER NOT NULL,
    "created_by" INTEGER,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mst_user_role_pkey" PRIMARY KEY ("user_id","role_id")
);

-- CreateTable
CREATE TABLE "tmp_refresh_token" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "family_id" UUID NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "used_at" TIMESTAMPTZ(3),
    "revoked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tmp_refresh_token_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "t_audit_log" (
    "id" SERIAL NOT NULL,
    "actor_id" INTEGER NOT NULL,
    "action" VARCHAR(50) NOT NULL,
    "target_type" VARCHAR(30) NOT NULL,
    "target_id" INTEGER NOT NULL,
    "reason" VARCHAR(200),
    "before" JSONB,
    "after" JSONB,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "t_audit_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_mst_user_role_role_id" ON "mst_user_role"("role_id");

-- CreateIndex
CREATE UNIQUE INDEX "uq_tmp_refresh_token_hash" ON "tmp_refresh_token"("token_hash");

-- CreateIndex
CREATE INDEX "idx_tmp_refresh_token_family" ON "tmp_refresh_token"("family_id");

-- CreateIndex
CREATE INDEX "idx_tmp_refresh_token_user" ON "tmp_refresh_token"("user_id");

-- CreateIndex
CREATE INDEX "idx_t_audit_log_target" ON "t_audit_log"("target_type", "target_id", "id");

-- CreateIndex
CREATE INDEX "idx_t_audit_log_actor" ON "t_audit_log"("actor_id", "id");

-- AddForeignKey
ALTER TABLE "mst_role_permission" ADD CONSTRAINT "fk_mst_role_permission_role" FOREIGN KEY ("role_id") REFERENCES "mst_role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mst_user_role" ADD CONSTRAINT "fk_mst_user_role_user" FOREIGN KEY ("user_id") REFERENCES "mst_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mst_user_role" ADD CONSTRAINT "fk_mst_user_role_role" FOREIGN KEY ("role_id") REFERENCES "mst_role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tmp_refresh_token" ADD CONSTRAINT "fk_tmp_refresh_token_user" FOREIGN KEY ("user_id") REFERENCES "mst_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "t_audit_log" ADD CONSTRAINT "fk_t_audit_log_actor" FOREIGN KEY ("actor_id") REFERENCES "mst_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Written by hand: Prisma schema cannot express partial indexes, checks and required rows.
CREATE UNIQUE INDEX "uq_mst_user_email" ON "mst_user"(lower("email")) WHERE "deleted_at" IS NULL;
CREATE UNIQUE INDEX "uq_mst_role_code" ON "mst_role"("code") WHERE "deleted_at" IS NULL;
CREATE UNIQUE INDEX "uq_mst_role_name" ON "mst_role"("name") WHERE "deleted_at" IS NULL;

ALTER TABLE "mst_user" ADD CONSTRAINT "ck_mst_user_status" CHECK ("status" IN ('ACTIVE', 'LOCKED'));

-- The code cannot run without these three.
INSERT INTO "mst_role" ("code", "name", "description", "is_system", "updated_at") VALUES
    ('SUPER_ADMIN', 'Quản trị cấp cao', 'Có mọi quyền', true, CURRENT_TIMESTAMP),
    ('BUYER', 'Người mua', 'Có khi tạo tài khoản', true, CURRENT_TIMESTAMP),
    ('SELLER', 'Người bán', 'Có khi mở shop', true, CURRENT_TIMESTAMP);
