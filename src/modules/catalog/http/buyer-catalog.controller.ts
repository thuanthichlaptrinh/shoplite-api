import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  ApiDataListResponse,
  ApiPaginatedResponse,
} from '../../../shared/http/api-response.decorator.js';
import { PaginatedResult } from '../../../shared/http/envelope.interceptor.js';
import { Public } from '../../identity/public-api/index.js';
import { GetCategoryTreeQuery } from '../application/queries/get-category-tree.query.js';
import { ListProductsQuery } from '../application/queries/list-products.query.js';
import { ListBuyerProductsRequest } from './requests/product.request.js';
import { BuyerCategoryResource, BuyerProductResource } from './resources/buyer-catalog.resource.js';

/** Open to everyone, signed in or not. */
@Public()
@ApiTags('buyer/catalog')
@Controller('buyer')
export class BuyerCatalogController {
  constructor(
    private readonly getCategoryTree: GetCategoryTreeQuery,
    private readonly listProducts: ListProductsQuery,
  ) {}

  @Get('categories')
  @ApiDataListResponse(BuyerCategoryResource)
  async categories() {
    return (await this.getCategoryTree.execute()).map(BuyerCategoryResource.from);
  }

  @Get('products')
  @ApiPaginatedResponse(BuyerProductResource)
  async products(@Query() request: ListBuyerProductsRequest) {
    const page = await this.listProducts.execute({
      page: request.page,
      perPage: request.per_page,
      keyword: request.keyword,
      categoryId: request.category_id,
      sort: request.sort,
    });
    return PaginatedResult.of(page, BuyerProductResource.from);
  }
}
