-- CreateTable
CREATE TABLE "mst_product" (
    "id" SERIAL NOT NULL,
    "category_id" INTEGER NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "slug" VARCHAR(220) NOT NULL,
    "description" VARCHAR(5000),
    "price" INTEGER NOT NULL,
    "stock" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "deleted_at" TIMESTAMPTZ(3),
    "created_by" INTEGER,
    "updated_by" INTEGER,
    "lock_version" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "mst_product_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idx_mst_product_category_id" ON "mst_product"("category_id");

-- CreateIndex
CREATE INDEX "idx_mst_product_created_at" ON "mst_product"("created_at", "id");

-- AddForeignKey
ALTER TABLE "mst_product" ADD CONSTRAINT "fk_mst_product_category" FOREIGN KEY ("category_id") REFERENCES "mst_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Written by hand: Prisma schema cannot express the partial index and the checks.
-- A slug is unique among live products and becomes free again after a soft delete.
CREATE UNIQUE INDEX "uq_mst_product_slug" ON "mst_product"("slug") WHERE "deleted_at" IS NULL;

ALTER TABLE "mst_product"
    ADD CONSTRAINT "ck_mst_product_price" CHECK ("price" >= 1),
    ADD CONSTRAINT "ck_mst_product_stock" CHECK ("stock" >= 0);
