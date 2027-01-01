import type { PageRequest } from '../../../../shared/kernel/page.js';

export const ADMIN_PRODUCT_SORTS = [
  '-updated_at',
  'updated_at',
  'name',
  '-name',
  'price',
  '-price',
] as const;
export const BUYER_PRODUCT_SORTS = ['newest', 'price', '-price'] as const;
export type AdminProductSort = (typeof ADMIN_PRODUCT_SORTS)[number];
export type BuyerProductSort = (typeof BUYER_PRODUCT_SORTS)[number];

export interface ListProductsInput extends PageRequest {
  /** Part of the name. */
  keyword?: string;
  /** Includes the products of every category below it. */
  categoryId?: number;
  sort: AdminProductSort | BuyerProductSort;
}

export interface CreateProductInput {
  /** The user who does it. */
  actorId: number;
  categoryId: number;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  stock: number;
}

export interface UpdateProductInput extends CreateProductInput {
  id: number;
  lockVersion: number;
}

export interface DeleteProductInput {
  actorId: number;
  id: number;
  lockVersion: number;
}
