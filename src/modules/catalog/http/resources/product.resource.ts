import type { Product } from '../../domain/product.js';

/** One row of the admin list. */
export class ProductResource {
  id: number;
  category_id: number;
  category_name: string;
  name: string;
  slug: string;
  /** In dong, without decimals. */
  price: number;
  stock: number;
  lock_version: number;
  /** ISO 8601, UTC. */
  created_at: string;
  /** ISO 8601, UTC. */
  updated_at: string;

  /** Lists every public field by hand, so a new column never leaks into the API. */
  static from(this: void, product: Product): ProductResource {
    return toRow(product);
  }
}

/** Adds what is too long for a list. */
export class ProductDetailResource extends ProductResource {
  description: string | null;

  static override from(this: void, product: Product): ProductDetailResource {
    return { ...toRow(product), description: product.description };
  }
}

function toRow(product: Product) {
  return {
    id: product.id,
    category_id: product.categoryId,
    category_name: product.categoryName,
    name: product.name,
    slug: product.slug,
    price: product.price,
    stock: product.stock,
    lock_version: product.lockVersion,
    created_at: product.createdAt.toISOString(),
    updated_at: product.updatedAt.toISOString(),
  };
}
