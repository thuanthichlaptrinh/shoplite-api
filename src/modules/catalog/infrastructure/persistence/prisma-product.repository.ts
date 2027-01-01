import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../../generated/prisma/client.js';
import { isUniqueViolation } from '../../../../shared/database/is-unique-violation.js';
import { PrismaTransactionManager } from '../../../../shared/database/prisma-transaction-manager.js';
import {
  DuplicateException,
  OptimisticLockException,
} from '../../../../shared/kernel/domain-exception.js';
import type { Page } from '../../../../shared/kernel/page.js';
import type {
  CreateProductInput,
  DeleteProductInput,
  ListProductsInput,
  UpdateProductInput,
} from '../../application/dto/product.dto.js';
import { ProductRepository } from '../../application/ports/product.repository.js';
import type { Product } from '../../domain/product.js';

const WITH_CATEGORY = { category: { select: { name: true } } } satisfies Prisma.ProductInclude;
type ProductRow = Prisma.ProductGetPayload<{ include: typeof WITH_CATEGORY }>;

// id breaks ties, otherwise equal rows may repeat or vanish between pages.
const ORDER_BY: Record<ListProductsInput['sort'], Prisma.ProductOrderByWithRelationInput[]> = {
  newest: [{ createdAt: 'desc' }, { id: 'desc' }],
  name: [{ name: 'asc' }, { id: 'asc' }],
  '-name': [{ name: 'desc' }, { id: 'asc' }],
  price: [{ price: 'asc' }, { id: 'asc' }],
  '-price': [{ price: 'desc' }, { id: 'asc' }],
  updated_at: [{ updatedAt: 'asc' }, { id: 'asc' }],
  '-updated_at': [{ updatedAt: 'desc' }, { id: 'asc' }],
};

@Injectable()
export class PrismaProductRepository extends ProductRepository {
  constructor(private readonly transaction: PrismaTransactionManager) {
    super();
  }

  async list(input: ListProductsInput): Promise<Page<Product>> {
    const { page, perPage, keyword, categoryId, sort } = input;
    const where: Prisma.ProductWhereInput = {
      deletedAt: null,
      name: keyword ? { contains: keyword, mode: 'insensitive' } : undefined,
      categoryId: categoryId === undefined ? undefined : { in: await this.branchIds(categoryId) },
    };

    const rows = await this.table.findMany({
      where,
      include: WITH_CATEGORY,
      orderBy: ORDER_BY[sort],
      skip: (page - 1) * perPage,
      take: perPage,
    });
    const total = await this.table.count({ where });

    return { items: rows.map(toProduct), total, page, perPage };
  }

  async findById(id: number): Promise<Product | null> {
    const row = await this.table.findFirst({
      where: { id, deletedAt: null },
      include: WITH_CATEGORY,
    });
    return row && toProduct(row);
  }

  async existsInCategory(categoryId: number): Promise<boolean> {
    const row = await this.table.findFirst({
      where: { categoryId, deletedAt: null },
      select: { id: true },
    });
    return row !== null;
  }

  async create({ actorId, ...input }: CreateProductInput): Promise<Product> {
    const data = { ...input, createdBy: actorId, updatedBy: actorId };
    try {
      return toProduct(await this.table.create({ data, include: WITH_CATEGORY }));
    } catch (error) {
      throw translate(error);
    }
  }

  async update({ id, lockVersion, actorId, ...data }: UpdateProductInput): Promise<Product> {
    try {
      await this.writeVersion(id, lockVersion, { ...data, updatedBy: actorId });
    } catch (error) {
      throw translate(error);
    }
    return toProduct(await this.table.findUniqueOrThrow({ where: { id }, include: WITH_CATEGORY }));
  }

  /** Soft delete. */
  async delete({ id, lockVersion, actorId }: DeleteProductInput): Promise<void> {
    await this.writeVersion(id, lockVersion, { deletedAt: new Date(), updatedBy: actorId });
  }

  private get table() {
    return this.transaction.client.product;
  }

  /** The category and everything below it. UNION drops repeats, so a broken tree cannot loop. */
  private async branchIds(categoryId: number): Promise<number[]> {
    const rows = await this.transaction.client.$queryRaw<{ id: number }[]>`
      WITH RECURSIVE branch AS (
        SELECT id FROM mst_category WHERE id = ${categoryId} AND deleted_at IS NULL
        UNION
        SELECT child.id FROM mst_category child
        JOIN branch ON child.parent_id = branch.id
        WHERE child.deleted_at IS NULL
      )
      SELECT id FROM branch`;
    return rows.map((row) => row.id);
  }

  /** The version check and the write are one statement, so a stale form can never win. */
  private async writeVersion(
    id: number,
    lockVersion: number,
    data: Prisma.ProductUncheckedUpdateManyInput,
  ): Promise<void> {
    const { count } = await this.table.updateMany({
      where: { id, lockVersion, deletedAt: null },
      data: { ...data, lockVersion: { increment: 1 } },
    });
    if (count === 0) {
      throw new OptimisticLockException();
    }
  }
}

/** Keeps database columns such as deletedAt out of the inner layers. */
function toProduct(row: ProductRow): Product {
  return {
    id: row.id,
    categoryId: row.categoryId,
    categoryName: row.category.name,
    name: row.name,
    slug: row.slug,
    description: row.description,
    price: row.price,
    stock: row.stock,
    lockVersion: row.lockVersion,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function translate(error: unknown): unknown {
  // slug is the only unique column of this table.
  return isUniqueViolation(error) ? new DuplicateException('slug') : error;
}
