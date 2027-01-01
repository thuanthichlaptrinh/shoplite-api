import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../../generated/prisma/client.js';
import { isUniqueViolation } from '../../../../shared/database/is-unique-violation.js';
import { PrismaTransactionManager } from '../../../../shared/database/prisma-transaction-manager.js';
import {
  DuplicateException,
  OptimisticLockException,
} from '../../../../shared/kernel/domain-exception.js';
import { RoleRepository } from '../../application/ports/role.repository.js';
import { PERMISSIONS, isPermission, type Permission } from '../../domain/permission.js';
import { permissionsOf, type Role } from '../../domain/role.js';

const DETAILS = {
  permissions: { select: { permission: true } },
  _count: { select: { users: { where: { user: { deletedAt: null } } } } },
} satisfies Prisma.RoleInclude;
type RoleRow = Prisma.RoleGetPayload<{ include: typeof DETAILS }>;

@Injectable()
export class PrismaRoleRepository extends RoleRepository {
  constructor(private readonly transaction: PrismaTransactionManager) {
    super();
  }

  async findAll(): Promise<Role[]> {
    const rows = await this.table.findMany({
      where: { deletedAt: null },
      include: DETAILS,
      orderBy: [{ isSystem: 'desc' }, { name: 'asc' }, { id: 'asc' }],
    });
    return rows.map(toRole);
  }

  async findById(id: number): Promise<Role | null> {
    const row = await this.table.findFirst({ where: { id, deletedAt: null }, include: DETAILS });
    return row && toRole(row);
  }

  async findByCode(code: string): Promise<Role> {
    return toRole(
      await this.table.findFirstOrThrow({ where: { code, deletedAt: null }, include: DETAILS }),
    );
  }

  async lockForAssign(ids: number[]): Promise<Role[]> {
    this.transaction.assertActive();
    await this.transaction.client.$executeRaw`
      SELECT id FROM mst_role WHERE id = ANY(${ids}) ORDER BY id FOR SHARE`;
    const rows = await this.table.findMany({
      where: { id: { in: ids }, deletedAt: null },
      include: DETAILS,
    });
    return rows.map(toRole);
  }

  async lockForChange(id: number): Promise<Role | null> {
    this.transaction.assertActive();
    await this.transaction.client.$executeRaw`
      SELECT id FROM mst_role WHERE id = ${id} FOR UPDATE`;
    return this.findById(id);
  }

  async create({
    permissions,
    actorId,
    ...data
  }: Parameters<RoleRepository['create']>[0]): Promise<Role> {
    try {
      const row = await this.table.create({
        data: {
          ...data,
          createdBy: actorId,
          updatedBy: actorId,
          permissions: {
            create: permissions.map((permission) => ({ permission, createdBy: actorId })),
          },
        },
        include: DETAILS,
      });
      return toRole(row);
    } catch (error) {
      throw translate(error);
    }
  }

  async update({
    id,
    lockVersion,
    permissions,
    actorId,
    ...data
  }: Parameters<RoleRepository['update']>[0]): Promise<Role> {
    try {
      await this.writeVersion(id, lockVersion, { ...data, updatedBy: actorId });
    } catch (error) {
      throw translate(error);
    }
    const { rolePermission } = this.transaction.client;
    await rolePermission.deleteMany({ where: { roleId: id, permission: { notIn: permissions } } });
    await rolePermission.createMany({
      data: permissions.map((permission) => ({ roleId: id, permission, createdBy: actorId })),
      skipDuplicates: true,
    });
    return toRole(await this.table.findUniqueOrThrow({ where: { id }, include: DETAILS }));
  }

  /** Soft delete. */
  async delete({
    id,
    lockVersion,
    actorId,
  }: Parameters<RoleRepository['delete']>[0]): Promise<void> {
    await this.writeVersion(id, lockVersion, { deletedAt: new Date(), updatedBy: actorId });
  }

  private get table() {
    return this.transaction.client.role;
  }

  private async writeVersion(
    id: number,
    lockVersion: number,
    data: Prisma.RoleUncheckedUpdateManyInput,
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

const IN_LIST_ORDER = new Map(PERMISSIONS.map((permission, index) => [permission, index]));

function toRole(row: RoleRow): Role {
  const stored: Permission[] = row.permissions
    .map(({ permission }) => permission)
    .filter(isPermission)
    .sort((a, b) => IN_LIST_ORDER.get(a)! - IN_LIST_ORDER.get(b)!);
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description,
    isSystem: row.isSystem,
    permissions: permissionsOf({ code: row.code, permissions: stored }),
    userCount: row._count.users,
    lockVersion: row.lockVersion,
    updatedAt: row.updatedAt,
  };
}

function translate(error: unknown): unknown {
  if (isUniqueViolation(error, 'uq_mst_role_name')) {
    return new DuplicateException('name');
  }
  return isUniqueViolation(error, 'uq_mst_role_code') ? new DuplicateException('code') : error;
}
