import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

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

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

/** Safe to run again: a slug that already exists is left as it is. */
async function ensureCategory(name: string, slug: string, parentId: number | null) {
  const existing = await prisma.category.findFirst({ where: { slug, deletedAt: null } });
  return existing ?? prisma.category.create({ data: { name, slug, parentId } });
}

try {
  for (const { children, ...root } of TREE) {
    const parent = await ensureCategory(root.name, root.slug, null);
    for (const child of children) {
      await ensureCategory(child.name, child.slug, parent.id);
    }
  }
} finally {
  await prisma.$disconnect();
}
