import { Injectable } from '@nestjs/common';
import { ResourceNotFoundException } from '../../../../shared/kernel/domain-exception.js';
import type { Category } from '../../domain/category.js';
import { CategoryRepository } from '../ports/category.repository.js';

@Injectable()
export class GetCategoryQuery {
  constructor(private readonly categories: CategoryRepository) {}

  async execute(id: number): Promise<Category> {
    const category = await this.categories.findById(id);
    if (!category) {
      throw new ResourceNotFoundException('Category');
    }
    return category;
  }
}
