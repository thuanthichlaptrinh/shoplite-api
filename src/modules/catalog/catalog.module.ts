import { Module } from '@nestjs/common';
import { CreateCategoryAction } from './application/actions/create-category.action.js';
import { DeleteCategoryAction } from './application/actions/delete-category.action.js';
import { UpdateCategoryAction } from './application/actions/update-category.action.js';
import { GetCategoryQuery } from './application/queries/get-category.query.js';
import { ListCategoriesQuery } from './application/queries/list-categories.query.js';
import { CategoryRepository } from './application/ports/category.repository.js';
import { AdminCategoryController } from './http/admin-category.controller.js';
import { PrismaCategoryRepository } from './infrastructure/persistence/prisma-category.repository.js';

@Module({
  controllers: [AdminCategoryController],
  providers: [
    ListCategoriesQuery,
    GetCategoryQuery,
    CreateCategoryAction,
    UpdateCategoryAction,
    DeleteCategoryAction,
    // The only place that decides which technology stands behind the port.
    { provide: CategoryRepository, useClass: PrismaCategoryRepository },
  ],
})
export class CatalogModule {}
