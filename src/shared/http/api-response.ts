import { applyDecorators, HttpStatus, type Type } from '@nestjs/common';
import { ApiExtraModels, ApiResponse, getSchemaPath } from '@nestjs/swagger';
import type { Page } from '../kernel/page.js';

export interface DataResponse<T> {
  data: T;
}

export interface PaginatedResponse<T> extends DataResponse<T[]> {
  meta: { total: number; page: number; per_page: number; total_pages: number };
}

export function respondData<T>(data: T): DataResponse<T> {
  return { data };
}

export function respondPaginated<T, R>(
  page: Page<T>,
  toResource: (item: T) => R,
): PaginatedResponse<R> {
  return {
    data: page.items.map(toResource),
    meta: {
      total: page.total,
      page: page.page,
      per_page: page.perPage,
      total_pages: Math.ceil(page.total / page.perPage),
    },
  };
}

/** Documents `{ data: model }` in Swagger. */
export function ApiDataResponse(model: Type, status: HttpStatus = HttpStatus.OK) {
  return applyDecorators(
    ApiExtraModels(model),
    ApiResponse({ status, schema: { properties: { data: { $ref: getSchemaPath(model) } } } }),
  );
}

/** Documents `{ data: model[], meta }` in Swagger. */
export function ApiPaginatedResponse(model: Type) {
  const integer = { type: 'integer' };
  return applyDecorators(
    ApiExtraModels(model),
    ApiResponse({
      status: HttpStatus.OK,
      schema: {
        properties: {
          data: { type: 'array', items: { $ref: getSchemaPath(model) } },
          meta: {
            type: 'object',
            properties: { total: integer, page: integer, per_page: integer, total_pages: integer },
          },
        },
      },
    }),
  );
}
