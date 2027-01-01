import { Injectable } from '@nestjs/common';
import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import type { Category } from '../../domain/category.js';
import type { UpdateCategoryInput } from '../dto/category.dto.js';
import { CategoryRepository } from '../ports/category.repository.js';

@Injectable()
export class UpdateCategoryAction {
  constructor(
    private readonly transaction: TransactionManager,
    private readonly categories: CategoryRepository,
  ) {}

  execute(input: UpdateCategoryInput): Promise<Category> {
    return this.transaction.run(async () => {
      const tree = await this.categories.loadTreeForUpdate();
      tree.assertCanMove(input.id, input.parentId);
      return this.categories.update(input);
    });
  }
}
