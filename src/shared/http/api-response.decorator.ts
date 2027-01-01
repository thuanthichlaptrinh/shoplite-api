import { applyDecorators, HttpStatus, type Type } from '@nestjs/common';
import { ApiExtraModels, ApiResponse, getSchemaPath } from '@nestjs/swagger';

/** Documents `{ data: model }` in Swagger. */
export function ApiDataResponse(model: Type, status: HttpStatus = HttpStatus.OK) {
  return applyDecorators(
    ApiExtraModels(model),
    ApiResponse({ status, schema: { properties: { data: { $ref: getSchemaPath(model) } } } }),
  );
}

/** Documents `{ data: model[] }` in Swagger. */
export function ApiDataListResponse(model: Type) {
  return applyDecorators(
    ApiExtraModels(model),
    ApiResponse({
      status: HttpStatus.OK,
      schema: {
        properties: { data: { type: 'array', items: { $ref: getSchemaPath(model) } } },
      },
    }),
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
