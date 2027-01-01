import { ApiProperty } from '@nestjs/swagger';
import type { Category } from '../../domain/category.js';

export class CategoryResource {
  @ApiProperty({ type: Number })
  id: number;

  @ApiProperty({ type: Number, nullable: true })
  parent_id: number | null;

  @ApiProperty({ type: String })
  name: string;

  @ApiProperty({ type: String })
  slug: string;

  @ApiProperty({ type: Number })
  lock_version: number;

  @ApiProperty({ type: String, format: 'date-time' })
  created_at: string;

  @ApiProperty({ type: String, format: 'date-time' })
  updated_at: string;

  /** Lists every public field by hand, so a new column never leaks into the API. */
  static from(this: void, category: Category): CategoryResource {
    return {
      id: category.id,
      parent_id: category.parentId,
      name: category.name,
      slug: category.slug,
      lock_version: category.lockVersion,
      created_at: category.createdAt.toISOString(),
      updated_at: category.updatedAt.toISOString(),
    };
  }
}
