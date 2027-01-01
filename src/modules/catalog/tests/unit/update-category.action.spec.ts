import { TransactionManager } from '../../../../shared/kernel/transaction-manager.js';
import { UpdateCategoryAction } from '../../application/actions/update-category.action.js';
import type { CategoryRepository } from '../../application/ports/category.repository.js';
import { CategoryTree } from '../../domain/category-tree.js';

class ImmediateTransaction extends TransactionManager {
  run<T>(work: () => Promise<T>): Promise<T> {
    return work();
  }
}

// No Nest, no database: the use case only knows its ports.
describe('UpdateCategoryAction', () => {
  it('does not write when the tree refuses the move', async () => {
    const update = vi.fn<CategoryRepository['update']>();
    const categories = {
      loadTreeForUpdate: async () =>
        new CategoryTree([
          { id: 1, parentId: null },
          { id: 2, parentId: 1 },
        ]),
      update,
    } as Partial<CategoryRepository> as CategoryRepository;
    const action = new UpdateCategoryAction(new ImmediateTransaction(), categories);

    const result = action.execute({
      id: 1,
      parentId: 2,
      name: 'a',
      slug: 'a',
      lockVersion: 0,
      actorId: 1,
    });

    await expect(result).rejects.toMatchObject({ code: 'BUSINESS_RULE_CONFLICT' });
    expect(update).not.toHaveBeenCalled();
  });
});
