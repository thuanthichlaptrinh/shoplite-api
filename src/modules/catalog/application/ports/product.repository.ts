import type { Page } from '../../../../shared/kernel/page.js';
import type { Product } from '../../domain/product.js';
import type {
  CreateProductInput,
  DeleteProductInput,
  ListProductsInput,
  UpdateProductInput,
} from '../dto/product.dto.js';

/** Port: what the use cases need from storage. Deleted products are never returned. */
export abstract class ProductRepository {
  abstract list(input: ListProductsInput): Promise<Page<Product>>;

  abstract findById(id: number): Promise<Product | null>;

  abstract existsInCategory(categoryId: number): Promise<boolean>;

  /** @throws DuplicateException when the slug is taken. */
  abstract create(input: CreateProductInput): Promise<Product>;

  /**
   * @throws DuplicateException when the slug is taken.
   * @throws OptimisticLockException when `lockVersion` is stale.
   */
  abstract update(input: UpdateProductInput): Promise<Product>;

  /** @throws OptimisticLockException when `lockVersion` is stale. */
  abstract delete(input: DeleteProductInput): Promise<void>;
}
