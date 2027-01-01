import { Injectable } from '@nestjs/common';
import {
  BusinessRuleException,
  ResourceNotFoundException,
} from '../../../../shared/kernel/domain-exception.js';
import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import type { Product } from '../../domain/product.js';
import type { UpdateProductInput } from '../dto/product.dto.js';
import { CategoryRepository } from '../ports/category.repository.js';
import { ProductRepository } from '../ports/product.repository.js';

@Injectable()
export class UpdateProductAction {
  constructor(
    private readonly transaction: TransactionManager,
    private readonly categories: CategoryRepository,
    private readonly products: ProductRepository,
  ) {}

  execute(input: UpdateProductInput): Promise<Product> {
    return this.transaction.run(async () => {
      if (!(await this.products.findById(input.id))) {
        throw new ResourceNotFoundException('Product');
      }
      if (!(await this.categories.lockForNewProduct(input.categoryId))) {
        throw new BusinessRuleException(
          'categoryId',
          'category_not_found',
          'Category does not exist.',
        );
      }
      return this.products.update(input);
    });
  }
}
