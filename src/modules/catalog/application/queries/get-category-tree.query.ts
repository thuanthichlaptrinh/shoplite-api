import { Injectable } from '@nestjs/common';
import { toBranches, type CategoryBranch } from '../../domain/category-branch.js';
import { CategoryRepository } from '../ports/category.repository.js';

@Injectable()
export class GetCategoryTreeQuery {
  constructor(private readonly categories: CategoryRepository) {}

  async execute(): Promise<CategoryBranch[]> {
    return toBranches(await this.categories.findAll());
  }
}
