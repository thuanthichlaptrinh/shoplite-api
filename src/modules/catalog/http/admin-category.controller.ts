import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  ApiDataResponse,
  ApiPaginatedResponse,
} from '../../../shared/http/api-response.decorator.js';
import { PaginatedResult } from '../../../shared/http/envelope.interceptor.js';
import { LockVersionRequest } from '../../../shared/http/lock-version.request.js';
import { ParseIdPipe } from '../../../shared/http/parse-id.pipe.js';
import { CreateCategoryAction } from '../application/actions/create-category.action.js';
import { DeleteCategoryAction } from '../application/actions/delete-category.action.js';
import { UpdateCategoryAction } from '../application/actions/update-category.action.js';
import { GetCategoryQuery } from '../application/queries/get-category.query.js';
import { ListCategoriesQuery } from '../application/queries/list-categories.query.js';
import {
  CreateCategoryRequest,
  ListCategoriesRequest,
  UpdateCategoryRequest,
} from './requests/category.request.js';
import { CategoryResource } from './resources/category.resource.js';

// TODO(phase 2): require the ADMIN role.
@ApiTags('admin/categories')
@Controller('admin/categories')
export class AdminCategoryController {
  constructor(
    private readonly listCategories: ListCategoriesQuery,
    private readonly getCategory: GetCategoryQuery,
    private readonly createCategory: CreateCategoryAction,
    private readonly updateCategory: UpdateCategoryAction,
    private readonly deleteCategory: DeleteCategoryAction,
  ) {}

  @Get()
  @ApiPaginatedResponse(CategoryResource)
  async list(@Query() request: ListCategoriesRequest) {
    const page = await this.listCategories.execute({
      page: request.page,
      perPage: request.per_page,
      keyword: request.keyword,
      sort: request.sort,
    });
    return PaginatedResult.of(page, CategoryResource.from);
  }

  @Get(':id')
  @ApiDataResponse(CategoryResource)
  async show(@Param('id', ParseIdPipe) id: number) {
    return CategoryResource.from(await this.getCategory.execute(id));
  }

  @Post()
  @ApiDataResponse(CategoryResource, HttpStatus.CREATED)
  async create(@Body() request: CreateCategoryRequest) {
    const category = await this.createCategory.execute({
      parentId: request.parent_id,
      name: request.name,
      slug: request.slug,
    });
    return CategoryResource.from(category);
  }

  @Put(':id')
  @ApiDataResponse(CategoryResource)
  async update(@Param('id', ParseIdPipe) id: number, @Body() request: UpdateCategoryRequest) {
    const category = await this.updateCategory.execute({
      id,
      parentId: request.parent_id,
      name: request.name,
      slug: request.slug,
      lockVersion: request.lock_version,
    });
    return CategoryResource.from(category);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseIdPipe) id: number, @Query() request: LockVersionRequest) {
    await this.deleteCategory.execute({ id, lockVersion: request.lock_version });
  }
}
