import type { Category } from './category.js';

/** A category together with everything below it. */
export interface CategoryBranch {
  readonly category: Category;
  readonly children: readonly CategoryBranch[];
}

/** Keeps the order of `categories` at every level. */
export function toBranches(categories: readonly Category[]): CategoryBranch[] {
  const byParent = Map.groupBy(categories, (category) => category.parentId);
  const below = (parentId: number | null): CategoryBranch[] =>
    (byParent.get(parentId) ?? []).map((category) => ({ category, children: below(category.id) }));
  return below(null);
}
