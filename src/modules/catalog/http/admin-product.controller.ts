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
import { CreateProductAction } from '../application/actions/create-product.action.js';
import { DeleteProductAction } from '../application/actions/delete-product.action.js';
import { UpdateProductAction } from '../application/actions/update-product.action.js';
import type { CreateProductInput } from '../application/dto/product.dto.js';
import { GetProductQuery } from '../application/queries/get-product.query.js';
import { ListProductsQuery } from '../application/queries/list-products.query.js';
import {
  CreateProductRequest,
  ListAdminProductsRequest,
  UpdateProductRequest,
} from './requests/product.request.js';
import { ProductDetailResource, ProductResource } from './resources/product.resource.js';

// TODO(phase 2): require the product.* permissions.
// TODO(phase 3): the seller manages products, so the writes here go away.
@ApiTags('admin/products')
@Controller('admin/products')
export class AdminProductController {
  constructor(
    private readonly listProducts: ListProductsQuery,
    private readonly getProduct: GetProductQuery,
    private readonly createProduct: CreateProductAction,
    private readonly updateProduct: UpdateProductAction,
    private readonly deleteProduct: DeleteProductAction,
  ) {}

  @Get()
  @ApiPaginatedResponse(ProductResource)
  async list(@Query() request: ListAdminProductsRequest) {
    const page = await this.listProducts.execute({
      page: request.page,
      perPage: request.per_page,
      keyword: request.keyword,
      categoryId: request.category_id,
      sort: request.sort,
    });
    return PaginatedResult.of(page, ProductResource.from);
  }

  @Get(':id')
  @ApiDataResponse(ProductDetailResource)
  async show(@Param('id', ParseIdPipe) id: number) {
    return ProductDetailResource.from(await this.getProduct.execute(id));
  }

  @Post()
  @ApiDataResponse(ProductDetailResource, HttpStatus.CREATED)
  async create(@Body() request: CreateProductRequest) {
    return ProductDetailResource.from(await this.createProduct.execute(toInput(request)));
  }

  @Put(':id')
  @ApiDataResponse(ProductDetailResource)
  async update(@Param('id', ParseIdPipe) id: number, @Body() request: UpdateProductRequest) {
    const product = await this.updateProduct.execute({
      ...toInput(request),
      id,
      lockVersion: request.lock_version,
    });
    return ProductDetailResource.from(product);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id', ParseIdPipe) id: number, @Query() request: LockVersionRequest) {
    await this.deleteProduct.execute({ id, lockVersion: request.lock_version });
  }
}

function toInput(request: CreateProductRequest): CreateProductInput {
  return {
    categoryId: request.category_id,
    name: request.name,
    slug: request.slug,
    description: request.description,
    price: request.price,
    stock: request.stock,
  };
}
