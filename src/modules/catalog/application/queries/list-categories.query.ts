import { Injectable } from '@nestjs/common';
import type { Page } from '../../../../shared/kernel/page.js';
import type { Category } from '../../domain/category.js';
import type { ListCategoriesInput } from '../dto/category.dto.js';
import { CategoryRepository } from '../ports/category.repository.js';

@Injectable()
export class ListCategoriesQuery {
  constructor(private readonly categories: CategoryRepository) {}

  execute(input: ListCategoriesInput): Promise<Page<Category>> {
    return this.categories.list(input);
  }
}
