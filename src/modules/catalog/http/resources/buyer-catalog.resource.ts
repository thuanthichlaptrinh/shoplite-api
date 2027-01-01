import type { CategoryBranch } from '../../domain/category-branch.js';
import type { Product } from '../../domain/product.js';

// What anyone may see: no stock, no lock_version.

export class BuyerCategoryResource {
  id: number;
  name: string;
  slug: string;
  /** Always null until categories have pictures. */
  image_url: string | null;
  children: BuyerCategoryResource[];

  static from(this: void, { category, children }: CategoryBranch): BuyerCategoryResource {
    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      image_url: null,
      children: children.map(BuyerCategoryResource.from),
    };
  }
}

export class BuyerProductResource {
  id: number;
  category_id: number;
  name: string;
  slug: string;
  /** Always null until phase 3 adds pictures. */
  image_url: string | null;
  /** In dong, without decimals. */
  price: number;

  static from(this: void, product: Product): BuyerProductResource {
    return {
      id: product.id,
      category_id: product.categoryId,
      name: product.name,
      slug: product.slug,
      image_url: null,
      price: product.price,
    };
  }
}
