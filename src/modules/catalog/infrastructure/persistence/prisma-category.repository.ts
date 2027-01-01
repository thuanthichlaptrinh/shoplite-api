import { Injectable } from '@nestjs/common';
import type { Category as CategoryRow } from '../../../../generated/prisma/client.js';
import { isUniqueViolation } from '../../../../shared/database/is-unique-violation.js';
import { PrismaTransactionManager } from '../../../../shared/database/prisma-transaction-manager.js';
import {
  DuplicateException,
  OptimisticLockException,
} from '../../../../shared/kernel/domain-exception.js';
import type { Page } from '../../../../shared/kernel/page.js';
import type {
  CreateCategoryInput,
  DeleteCategoryInput,
  ListCategoriesInput,
  UpdateCategoryInput,
} from '../../application/dto/category.dto.js';
import { CategoryRepository } from '../../application/ports/category.repository.js';
import { CategoryTree } from '../../domain/category-tree.js';
import type { Category } from '../../domain/category.js';

const CATEGORY_TREE_LOCK = 1001;

@Injectable()
export class PrismaCategoryRepository extends CategoryRepository {
  constructor(private readonly transaction: PrismaTransactionManager) {
    super();
  }

  async list({ page, perPage, keyword, sort }: ListCategoriesInput): Promise<Page<Category>> {
    const where = {
      deletedAt: null,
      ...(keyword ? { name: { contains: keyword, mode: 'insensitive' as const } } : {}),
    };
    const direction = sort.startsWith('-') ? ('desc' as const) : ('asc' as const);
    const column = sort.endsWith('name') ? 'name' : 'updatedAt';

    const rows = await this.table.findMany({
      where,
      // id breaks ties, otherwise equal rows may repeat or vanish between pages.
      orderBy: [{ [column]: direction }, { id: 'asc' }],
      skip: (page - 1) * perPage,
      take: perPage,
    });
    const total = await this.table.count({ where });

    return { items: rows.map(toCategory), total, page, perPage };
  }

  async findById(id: number): Promise<Category | null> {
    const row = await this.table.findFirst({ where: { id, deletedAt: null } });
    return row && toCategory(row);
  }

  async findAll(): Promise<Category[]> {
    const rows = await this.table.findMany({
      where: { deletedAt: null },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
    return rows.map(toCategory);
  }

  async loadTreeForUpdate(): Promise<CategoryTree> {
    this.transaction.assertActive();
    await this.transaction.client.$executeRaw`SELECT pg_advisory_xact_lock(${CATEGORY_TREE_LOCK})`;
    const nodes = await this.table.findMany({
      where: { deletedAt: null },
      select: { id: true, parentId: true },
    });
    return new CategoryTree(nodes);
  }

  async lockForNewProduct(id: number): Promise<boolean> {
    this.transaction.assertActive();
    const rows = await this.transaction.client.$queryRaw<unknown[]>`
      SELECT id FROM mst_category WHERE id = ${id} AND deleted_at IS NULL FOR SHARE`;
    return rows.length > 0;
  }

  async lockForDelete(id: number): Promise<void> {
    this.transaction.assertActive();
    await this.transaction.client.$executeRaw`
      SELECT id FROM mst_category WHERE id = ${id} FOR UPDATE`;
  }

  async create({ actorId, parentId, name, slug }: CreateCategoryInput): Promise<Category> {
    try {
      return toCategory(
        await this.table.create({
          data: { parentId, name, slug, createdBy: actorId, updatedBy: actorId },
        }),
      );
    } catch (error) {
      throw translate(error);
    }
  }

  async update({
    id,
    lockVersion,
    actorId,
    parentId,
    name,
    slug,
  }: UpdateCategoryInput): Promise<Category> {
    try {
      await this.writeVersion(id, lockVersion, { parentId, name, slug, updatedBy: actorId });
    } catch (error) {
      throw translate(error);
    }
    return toCategory(await this.table.findUniqueOrThrow({ where: { id } }));
  }

  /** Soft delete. */
  async delete({ id, lockVersion, actorId }: DeleteCategoryInput): Promise<void> {
    await this.writeVersion(id, lockVersion, { deletedAt: new Date(), updatedBy: actorId });
  }

  private get table() {
    return this.transaction.client.category;
  }

  /** The version check and the write are one statement, so a stale form can never win. */
  private async writeVersion(
    id: number,
    lockVersion: number,
    data: Partial<Pick<CategoryRow, 'parentId' | 'name' | 'slug' | 'deletedAt' | 'updatedBy'>>,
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
function toCategory(row: CategoryRow): Category {
  const { id, parentId, name, slug, lockVersion, createdAt, updatedAt } = row;
  return { id, parentId, name, slug, lockVersion, createdAt, updatedAt };
}

function translate(error: unknown): unknown {
  // slug is the only unique column of this table.
  return isUniqueViolation(error) ? new DuplicateException('slug') : error;
}
