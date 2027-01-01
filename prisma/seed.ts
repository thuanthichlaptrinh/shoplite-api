import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { hash } from 'argon2';
import { PrismaClient } from '../src/generated/prisma/client.js';
import type { Permission } from '../src/modules/identity/domain/permission.js';

const TREE = [
  {
    name: 'Điện tử',
    slug: 'dien-tu',
    children: [
      { name: 'Điện thoại', slug: 'dien-thoai' },
      { name: 'Laptop', slug: 'laptop' },
    ],
  },
  {
    name: 'Thời trang',
    slug: 'thoi-trang',
    children: [
      { name: 'Áo', slug: 'ao' },
      { name: 'Giày', slug: 'giay' },
    ],
  },
  { name: 'Nhà cửa', slug: 'nha-cua', children: [] },
];

/** [category slug, name, slug, price, stock] */
const PRODUCTS: [string, string, string, number, number][] = [
  ['dien-thoai', 'Điện thoại Lite Mini pin 5000mAh', 'dien-thoai-lite-mini', 2_590_000, 64],
  ['dien-thoai', 'Điện thoại Lite Pro 256GB', 'dien-thoai-lite-pro', 6_990_000, 12],
  ['laptop', 'Laptop văn phòng mỏng nhẹ 14 inch', 'laptop-van-phong-14-inch', 12_490_000, 9],
  ['laptop', 'Laptop đồ họa 16 inch', 'laptop-do-hoa-16-inch', 24_990_000, 3],
  ['dien-tu', 'Tai nghe chụp tai không dây pin 40 giờ', 'tai-nghe-chup-tai', 399_000, 38],
  ['ao', 'Áo thun cotton cổ tròn', 'ao-thun-cotton-co-tron', 89_000, 188],
  ['ao', 'Áo khoác gió hai lớp', 'ao-khoac-gio-hai-lop', 259_000, 40],
  ['giay', 'Giày thể thao đế êm chạy bộ', 'giay-the-thao-de-em', 320_000, 32],
  ['giay', 'Giày lười da mềm', 'giay-luoi-da-mem', 450_000, 0],
  ['nha-cua', 'Chảo chống dính tay cầm cách nhiệt', 'chao-chong-dinh', 189_000, 30],
  ['nha-cua', 'Ghế sofa hai chỗ', 'ghe-sofa-hai-cho', 3_890_000, 5],
  ['nha-cua', 'Đồng hồ báo thức để bàn', 'dong-ho-bao-thuc', 119_000, 21],
];

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

/** Safe to run again: a slug that already exists is left as it is. */
async function ensureCategory(name: string, slug: string, parentId: number | null) {
  const existing = await prisma.category.findFirst({ where: { slug, deletedAt: null } });
  return existing ?? prisma.category.create({ data: { name, slug, parentId } });
}

async function ensureProduct([categorySlug, name, slug, price, stock]: (typeof PRODUCTS)[number]) {
  const category = await prisma.category.findFirstOrThrow({
    where: { slug: categorySlug, deletedAt: null },
  });
  const existing = await prisma.product.findFirst({ where: { slug, deletedAt: null } });
  if (!existing) {
    await prisma.product.create({ data: { categoryId: category.id, name, slug, price, stock } });
  }
}

/** What staff can do out of the box. Like any other role it can be changed or deleted. */
const ADMIN_PERMISSIONS: Permission[] = [
  'dashboard.view',
  'category.view',
  'category.manage',
  'product.view',
  'product.manage',
  'product.moderate',
  'shop.view',
  'shop.moderate',
  'user.view',
  'order.view',
  'flash_sale.manage',
];

async function ensureAdminRole() {
  if (!(await prisma.role.findFirst({ where: { code: 'ADMIN', deletedAt: null } }))) {
    await prisma.role.create({
      data: {
        code: 'ADMIN',
        name: 'Quản trị viên',
        description: 'Vận hành hằng ngày',
        permissions: { create: ADMIN_PERMISSIONS.map((permission) => ({ permission })) },
      },
    });
  }
}

/** AUTH-11: only when nobody is one yet, so running it again never brings an old account back. */
async function ensureSuperAdmin() {
  const held = await prisma.userRole.count({
    where: { role: { code: 'SUPER_ADMIN' }, user: { deletedAt: null } },
  });
  const { SEED_ADMIN_EMAIL: email, SEED_ADMIN_PASSWORD: password } = process.env;
  if (held > 0) {
    return;
  }
  if (!email || !password) {
    console.warn('No super admin created: set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD.');
    return;
  }
  const roles = await prisma.role.findMany({
    where: { code: { in: ['SUPER_ADMIN', 'BUYER'] }, deletedAt: null },
  });
  await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      fullName: 'Quản trị cấp cao',
      passwordHash: await hash(password),
      mustChangePassword: true,
      roles: { create: roles.map((role) => ({ roleId: role.id })) },
    },
  });
}

try {
  await ensureAdminRole();
  await ensureSuperAdmin();
  for (const { children, ...root } of TREE) {
    const parent = await ensureCategory(root.name, root.slug, null);
    for (const child of children) {
      await ensureCategory(child.name, child.slug, parent.id);
    }
  }
  for (const product of PRODUCTS) {
    await ensureProduct(product);
  }
} finally {
  await prisma.$disconnect();
}
