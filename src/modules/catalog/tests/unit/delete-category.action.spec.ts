import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import { DeleteCategoryAction } from '../../application/actions/delete-category.action.js';
import type { CategoryRepository } from '../../application/ports/category.repository.js';
import type { ProductRepository } from '../../application/ports/product.repository.js';
import { CategoryTree } from '../../domain/category-tree.js';

class ImmediateTransaction extends TransactionManager {
  run<T>(work: () => Promise<T>): Promise<T> {
    return work();
  }
}

describe('DeleteCategoryAction', () => {
  it('locks the category before it looks for products, and does not delete when there are any', async () => {
    const calls: string[] = [];
    const categories = {
      loadTreeForUpdate: async () => new CategoryTree([{ id: 1, parentId: null }]),
      lockForDelete: async () => void calls.push('lock'),
      delete: async () => void calls.push('delete'),
    } as Partial<CategoryRepository> as CategoryRepository;
    const products = {
      existsInCategory: async () => calls.push('look') > 0,
    } as Partial<ProductRepository> as ProductRepository;
    const action = new DeleteCategoryAction(new ImmediateTransaction(), categories, products);

    await expect(action.execute({ id: 1, lockVersion: 0, actorId: 1 })).rejects.toMatchObject({
      violations: [{ rule: 'category_has_products' }],
    });
    expect(calls).toEqual(['lock', 'look']);
  });
});
