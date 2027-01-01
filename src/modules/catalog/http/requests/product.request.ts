import { ApiPropertyOptional, IntersectionType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { LockVersionRequest } from '../../../../shared/http/lock-version.request.js';
import { PaginationRequest } from '../../../../shared/http/pagination.request.js';
import { Trim } from '../../../../shared/http/transforms.js';
import { MAX_INT4 } from '../../../../shared/kernel/limits.js';
import {
  ADMIN_PRODUCT_SORTS,
  BUYER_PRODUCT_SORTS,
  type AdminProductSort,
  type BuyerProductSort,
} from '../../application/dto/product.dto.js';
import { SLUG_PATTERN } from '../../domain/slug.js';

class ProductFilterRequest extends PaginationRequest {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  keyword?: string;

  /** Includes the products of every category below it. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_INT4)
  category_id?: number;
}

export class ListAdminProductsRequest extends ProductFilterRequest {
  @ApiPropertyOptional()
  @IsIn(ADMIN_PRODUCT_SORTS)
  sort: AdminProductSort = '-updated_at';
}

export class ListBuyerProductsRequest extends ProductFilterRequest {
  @ApiPropertyOptional()
  @IsIn(BUYER_PRODUCT_SORTS)
  sort: BuyerProductSort = 'newest';
}

export class CreateProductRequest {
  @IsInt()
  @Min(1)
  @Max(MAX_INT4)
  category_id: number;

  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  /** @example 'dien-thoai-lite-mini' */
  @IsString()
  @IsNotEmpty()
  @MaxLength(220)
  @Matches(SLUG_PATTERN)
  slug: string;

  /** Required but nullable: null means there is none. */
  @ValidateIf((_, value) => value !== null)
  @IsString()
  @MaxLength(5000)
  description: string | null;

  /** In dong, without decimals. */
  @IsInt()
  @Min(1)
  @Max(MAX_INT4)
  price: number;

  @IsInt()
  @Min(0)
  @Max(MAX_INT4)
  stock: number;
}

export class UpdateProductRequest extends IntersectionType(
  CreateProductRequest,
  LockVersionRequest,
) {}
