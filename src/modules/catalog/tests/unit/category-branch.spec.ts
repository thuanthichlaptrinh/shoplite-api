import { toBranches } from '../../domain/category-branch.js';
import type { Category } from '../../domain/category.js';

const category = (id: number, parentId: number | null) => ({ id, parentId }) as Category;

describe('toBranches', () => {
  it('nests every level and keeps the given order', () => {
    const branches = toBranches([
      category(3, null),
      category(1, null),
      category(5, 1),
      category(4, 1),
      category(6, 4),
    ]);

    const ids = (list: typeof branches): unknown[] =>
      list.map((branch) => [branch.category.id, ids([...branch.children])]);
    expect(ids(branches)).toEqual([
      [3, []],
      [
        1,
        [
          [5, []],
          [4, [[6, []]]],
        ],
      ],
    ]);
  });
});
