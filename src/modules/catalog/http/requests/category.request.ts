import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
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
import { PaginationRequest } from '../../../../shared/http/pagination.request.js';
import { CATEGORY_SORTS, type CategorySort } from '../../application/dto/category.dto.js';

const MAX_INT4 = 2_147_483_647;
const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class ListCategoriesRequest extends PaginationRequest {
  @ApiPropertyOptional({ type: String, maxLength: 100 })
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  keyword?: string;

  @ApiPropertyOptional({ enum: CATEGORY_SORTS, default: 'name' })
  @IsIn(CATEGORY_SORTS)
  sort: CategorySort = 'name';
}

export class CreateCategoryRequest {
  @ApiProperty({ type: String, maxLength: 100 })
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @ApiProperty({ type: String, maxLength: 120, example: 'dien-thoai' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  slug: string;

  // Required but nullable: a client must say "root" on purpose, never by forgetting the field.
  @ApiProperty({ type: Number, nullable: true })
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(1)
  @Max(MAX_INT4)
  parent_id: number | null;
}

export class UpdateCategoryRequest extends CreateCategoryRequest {
  @ApiProperty({ type: Number, minimum: 0 })
  @IsInt()
  @Min(0)
  @Max(MAX_INT4)
  lock_version: number;
}

export class DeleteCategoryRequest {
  @ApiProperty({ type: Number, minimum: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(MAX_INT4)
  lock_version: number;
}
