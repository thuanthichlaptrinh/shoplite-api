-- CreateTable
CREATE TABLE "mst_category" (
    "id" SERIAL NOT NULL,
    "parent_id" INTEGER,
    "name" VARCHAR(100) NOT NULL,
    "slug" VARCHAR(120) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "lock_version" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "mst_category_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_mst_category_parent_id" ON "mst_category"("parent_id");

-- AddForeignKey
ALTER TABLE "mst_category" ADD CONSTRAINT "fk_mst_category_parent" FOREIGN KEY ("parent_id") REFERENCES "mst_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Written by hand: Prisma schema cannot express this partial index.
-- A slug is unique among live categories and becomes free again after a soft delete.
CREATE UNIQUE INDEX "uq_mst_category_slug" ON "mst_category"("slug") WHERE "deleted_at" IS NULL;
