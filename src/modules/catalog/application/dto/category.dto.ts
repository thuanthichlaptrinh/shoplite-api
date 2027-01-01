import type { PageRequest } from '../../../../shared/kernel/page.js';

export const CATEGORY_SORTS = ['name', '-name', 'updated_at', '-updated_at'] as const;
export type CategorySort = (typeof CATEGORY_SORTS)[number];

export interface ListCategoriesInput extends PageRequest {
  keyword?: string;
  sort: CategorySort;
}

export interface CreateCategoryInput {
  parentId: number | null;
  name: string;
  slug: string;
}

export interface UpdateCategoryInput extends CreateCategoryInput {
  id: number;
  lockVersion: number;
}

export interface DeleteCategoryInput {
  id: number;
  lockVersion: number;
}
