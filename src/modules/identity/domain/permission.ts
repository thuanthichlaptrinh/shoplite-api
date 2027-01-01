/**
 * Everything staff can be allowed to do (ROLE-01). Roles live in the database and pick from this
 * list. Keep it equal to permission-list.csv in shoplite-doc.
 */
export const PERMISSION_GROUPS = [
  { group: 'dashboard', permissions: [{ code: 'dashboard.view', requires: [] }] },
  {
    group: 'category',
    permissions: [
      { code: 'category.view', requires: [] },
      { code: 'category.manage', requires: ['category.view'] },
    ],
  },
  {
    group: 'product',
    permissions: [
      { code: 'product.view', requires: [] },
      { code: 'product.manage', requires: ['product.view'] },
      { code: 'product.moderate', requires: ['product.view'] },
    ],
  },
  {
    group: 'shop',
    permissions: [
      { code: 'shop.view', requires: [] },
      { code: 'shop.moderate', requires: ['shop.view'] },
    ],
  },
  {
    group: 'user',
    permissions: [
      { code: 'user.view', requires: [] },
      { code: 'user.manage', requires: ['user.view'] },
      { code: 'user.assign_role', requires: ['user.view'] },
    ],
  },
  {
    group: 'role',
    permissions: [
      { code: 'role.view', requires: [] },
      { code: 'role.manage', requires: ['role.view'] },
    ],
  },
  {
    group: 'order',
    permissions: [
      { code: 'order.view', requires: [] },
      { code: 'order.cancel', requires: ['order.view'] },
    ],
  },
  {
    group: 'payment',
    permissions: [
      { code: 'payment.view', requires: [] },
      { code: 'payment.manage', requires: ['payment.view'] },
    ],
  },
  { group: 'flash_sale', permissions: [{ code: 'flash_sale.manage', requires: [] }] },
  { group: 'audit', permissions: [{ code: 'audit.view', requires: [] }] },
] as const;

export type Permission = (typeof PERMISSION_GROUPS)[number]['permissions'][number]['code'];

export const PERMISSIONS: readonly Permission[] = PERMISSION_GROUPS.flatMap(({ permissions }) =>
  permissions.map(({ code }) => code),
);

const KNOWN: ReadonlySet<string> = new Set(PERMISSIONS);

/** A code that was removed from the list may still be in the database: it grants nothing. */
export const isPermission = (code: string): code is Permission => KNOWN.has(code);
