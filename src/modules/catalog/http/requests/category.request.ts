import { ApiPropertyOptional, IntersectionType } from '@nestjs/swagger';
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
import { CATEGORY_SORTS, type CategorySort } from '../../application/dto/category.dto.js';
import { SLUG_PATTERN } from '../../domain/slug.js';

export class ListCategoriesRequest extends PaginationRequest {
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(100)
  keyword?: string;

  @ApiPropertyOptional()
  @IsIn(CATEGORY_SORTS)
  sort: CategorySort = 'name';
}

export class CreateCategoryRequest {
  @Trim()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  /** @example 'dien-thoai' */
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  @Matches(SLUG_PATTERN)
  slug: string;

  /** Required but nullable: a client must say "root" on purpose, never by forgetting the field. */
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(1)
  @Max(MAX_INT4)
  parent_id: number | null;
}

export class UpdateCategoryRequest extends IntersectionType(
  CreateCategoryRequest,
  LockVersionRequest,
) {}
