import { Module } from '@nestjs/common';
import { CreateCategoryAction } from './application/actions/create-category.action.js';
import { CreateProductAction } from './application/actions/create-product.action.js';
import { DeleteCategoryAction } from './application/actions/delete-category.action.js';
import { DeleteProductAction } from './application/actions/delete-product.action.js';
import { UpdateCategoryAction } from './application/actions/update-category.action.js';
import { UpdateProductAction } from './application/actions/update-product.action.js';
import { CategoryRepository } from './application/ports/category.repository.js';
import { ProductRepository } from './application/ports/product.repository.js';
import { GetCategoryTreeQuery } from './application/queries/get-category-tree.query.js';
import { GetCategoryQuery } from './application/queries/get-category.query.js';
import { GetProductQuery } from './application/queries/get-product.query.js';
import { ListCategoriesQuery } from './application/queries/list-categories.query.js';
import { ListProductsQuery } from './application/queries/list-products.query.js';
import { AdminCategoryController } from './http/admin-category.controller.js';
import { AdminProductController } from './http/admin-product.controller.js';
import { BuyerCatalogController } from './http/buyer-catalog.controller.js';
import { PrismaCategoryRepository } from './infrastructure/persistence/prisma-category.repository.js';
import { PrismaProductRepository } from './infrastructure/persistence/prisma-product.repository.js';

@Module({
  controllers: [AdminCategoryController, AdminProductController, BuyerCatalogController],
  providers: [
    ListCategoriesQuery,
    GetCategoryQuery,
    GetCategoryTreeQuery,
    CreateCategoryAction,
    UpdateCategoryAction,
    DeleteCategoryAction,
    ListProductsQuery,
    GetProductQuery,
    CreateProductAction,
    UpdateProductAction,
    DeleteProductAction,
    // The only place that decides which technology stands behind each port.
    { provide: CategoryRepository, useClass: PrismaCategoryRepository },
    { provide: ProductRepository, useClass: PrismaProductRepository },
  ],
})
export class CatalogModule {}
