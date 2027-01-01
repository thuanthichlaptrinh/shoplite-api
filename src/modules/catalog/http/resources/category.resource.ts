import type { Category } from '../../domain/category.js';

export class CategoryResource {
  id: number;
  parent_id: number | null;
  name: string;
  slug: string;
  lock_version: number;
  /** ISO 8601, UTC. */
  created_at: string;
  /** ISO 8601, UTC. */
  updated_at: string;

  /** Lists every public field by hand, so a new column never leaks into the API. */
  static from(this: void, category: Category): CategoryResource {
    return {
      id: category.id,
      parent_id: category.parentId,
      name: category.name,
      slug: category.slug,
      lock_version: category.lockVersion,
      created_at: category.createdAt.toISOString(),
      updated_at: category.updatedAt.toISOString(),
    };
  }
}
