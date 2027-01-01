import { Injectable } from '@nestjs/common';
import { BusinessRuleException } from '../../../../shared/kernel/domain-exception.js';
import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import type { DeleteCategoryInput } from '../dto/category.dto.js';
import { CategoryRepository } from '../ports/category.repository.js';
import { ProductRepository } from '../ports/product.repository.js';

@Injectable()
export class DeleteCategoryAction {
  constructor(
    private readonly transaction: TransactionManager,
    private readonly categories: CategoryRepository,
    private readonly products: ProductRepository,
  ) {}

  execute(input: DeleteCategoryInput): Promise<void> {
    return this.transaction.run(async () => {
      const tree = await this.categories.loadTreeForUpdate();
      tree.assertCanDelete(input.id);

      // Lock first, look second: a product being added right now would be missed otherwise.
      await this.categories.lockForDelete(input.id);
      if (await this.products.existsInCategory(input.id)) {
        throw new BusinessRuleException(
          'id',
          'category_has_products',
          'Move or delete the products first.',
        );
      }
      await this.categories.delete(input);
    });
  }
}
