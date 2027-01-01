import { CategoryTree } from '../../domain/category-tree.js';

// 1 > 2 > 3, and 4 on its own
const tree = new CategoryTree([
  { id: 1, parentId: null },
  { id: 2, parentId: 1 },
  { id: 3, parentId: 2 },
  { id: 4, parentId: null },
]);

const cycle = expect.objectContaining({
  violations: [expect.objectContaining({ field: 'parentId', rule: 'category_cycle' })],
});

describe('CategoryTree', () => {
  it.each([
    { move: 1, under: 1 },
    { move: 1, under: 3 },
  ])('refuses to move $move under $under', ({ move, under }) => {
    expect(() => tree.assertCanMove(move, under)).toThrow(cycle);
  });

  it.each([
    { move: 3, under: 1 },
    { move: 1, under: 4 },
    { move: 2, under: null },
  ])('allows moving $move under $under', ({ move, under }) => {
    expect(() => tree.assertCanMove(move, under)).not.toThrow();
  });

  it('allows deleting a leaf only', () => {
    expect(() => tree.assertCanDelete(3)).not.toThrow();
    expect(() => tree.assertCanDelete(2)).toThrow('child categories');
  });
});
