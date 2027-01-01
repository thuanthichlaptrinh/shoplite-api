import {
  BusinessRuleException,
  ResourceNotFoundException,
} from '../../../shared/kernel/domain-exception.js';

export interface CategoryNode {
  readonly id: number;
  readonly parentId: number | null;
}

/** The rules about the shape of the tree. It holds live categories only. */
export class CategoryTree {
  private readonly parentOf: ReadonlyMap<number, number | null>;

  constructor(nodes: readonly CategoryNode[]) {
    this.parentOf = new Map(nodes.map((node) => [node.id, node.parentId]));
  }

  assertCanAddUnder(parentId: number | null): void {
    if (parentId !== null && !this.parentOf.has(parentId)) {
      throw new BusinessRuleException(
        'parentId',
        'parent_not_found',
        'Parent category does not exist.',
      );
    }
  }

  assertCanMove(id: number, parentId: number | null): void {
    this.assertExists(id);
    this.assertCanAddUnder(parentId);
    if (this.isSelfOrDescendant(parentId, id)) {
      throw new BusinessRuleException(
        'parentId',
        'category_cycle',
        'A category cannot be placed under itself or its descendants.',
      );
    }
  }

  assertCanDelete(id: number): void {
    this.assertExists(id);
    if ([...this.parentOf.values()].includes(id)) {
      throw new BusinessRuleException(
        'id',
        'category_has_children',
        'Move or delete the child categories first.',
      );
    }
  }

  private assertExists(id: number): void {
    if (!this.parentOf.has(id)) {
      throw new ResourceNotFoundException('Category');
    }
  }

  private isSelfOrDescendant(id: number | null, ancestorId: number): boolean {
    const visited = new Set<number>();
    let current = id;
    while (current !== null && !visited.has(current)) {
      if (current === ancestorId) {
        return true;
      }
      visited.add(current);
      current = this.parentOf.get(current) ?? null;
    }
    return false;
  }
}
