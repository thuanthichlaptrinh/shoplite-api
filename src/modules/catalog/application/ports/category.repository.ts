import type { Page } from '../../../../shared/kernel/page.js';
import type { CategoryTree } from '../../domain/category-tree.js';
import type { Category } from '../../domain/category.js';
import type {
  CreateCategoryInput,
  DeleteCategoryInput,
  ListCategoriesInput,
  UpdateCategoryInput,
} from '../dto/category.dto.js';

/** Port: what the use cases need from storage. Deleted categories are never returned. */
export abstract class CategoryRepository {
  abstract list(input: ListCategoriesInput): Promise<Page<Category>>;

  abstract findById(id: number): Promise<Category | null>;

  /**
   * Loads the tree and keeps every other writer waiting until the transaction ends. Without it,
   * "move A under B" and "move B under A" could both pass the cycle check.
   * Must be called inside TransactionManager.run().
   */
  abstract loadTreeForUpdate(): Promise<CategoryTree>;

  /** @throws DuplicateException when the slug is taken. */
  abstract create(input: CreateCategoryInput): Promise<Category>;

  /**
   * @throws DuplicateException when the slug is taken.
   * @throws OptimisticLockException when `lockVersion` is stale.
   */
  abstract update(input: UpdateCategoryInput): Promise<Category>;

  /** @throws OptimisticLockException when `lockVersion` is stale. */
  abstract delete(input: DeleteCategoryInput): Promise<void>;
}
