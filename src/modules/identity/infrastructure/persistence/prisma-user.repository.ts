import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../../generated/prisma/client.js';
import { isUniqueViolation } from '../../../../shared/database/is-unique-violation.js';
import { PrismaTransactionManager } from '../../../../shared/database/prisma-transaction-manager.js';
import {
  DuplicateException,
  OptimisticLockException,
} from '../../../../shared/kernel/domain-exception.js';
import type { Page } from '../../../../shared/kernel/page.js';
import type { ListUsersInput } from '../../application/dto/identity.dto.js';
import { UserRepository } from '../../application/ports/user.repository.js';
import { isPermission } from '../../domain/permission.js';
import { SUPER_ADMIN } from '../../domain/role.js';
import type { Credentials, User, UserStatus } from '../../domain/user.js';

const WITH_ROLES = {
  roles: {
    include: { role: { include: { permissions: { select: { permission: true } } } } },
    orderBy: { roleId: 'asc' },
  },
} satisfies Prisma.UserInclude;
type UserRow = Prisma.UserGetPayload<{ include: typeof WITH_ROLES }>;

// id breaks ties, otherwise equal rows may repeat or vanish between pages.
const ORDER_BY: Record<ListUsersInput['sort'], Prisma.UserOrderByWithRelationInput[]> = {
  created_at: [{ createdAt: 'asc' }, { id: 'asc' }],
  '-created_at': [{ createdAt: 'desc' }, { id: 'asc' }],
  full_name: [{ fullName: 'asc' }, { id: 'asc' }],
  '-full_name': [{ fullName: 'desc' }, { id: 'asc' }],
  last_login_at: [{ lastLoginAt: { sort: 'asc', nulls: 'last' } }, { id: 'asc' }],
  '-last_login_at': [{ lastLoginAt: { sort: 'desc', nulls: 'last' } }, { id: 'asc' }],
};

@Injectable()
export class PrismaUserRepository extends UserRepository {
  constructor(private readonly transaction: PrismaTransactionManager) {
    super();
  }

  async list(input: ListUsersInput): Promise<Page<User>> {
    const { page, perPage, keyword, roleId, status, sort } = input;
    const contains = { contains: keyword, mode: 'insensitive' as const };
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      status,
      roles: roleId === undefined ? undefined : { some: { roleId } },
      OR: keyword ? [{ fullName: contains }, { email: contains }] : undefined,
    };

    const rows = await this.table.findMany({
      where,
      include: WITH_ROLES,
      orderBy: ORDER_BY[sort],
      skip: (page - 1) * perPage,
      take: perPage,
    });
    const total = await this.table.count({ where });

    return { items: rows.map(toUser), total, page, perPage };
  }

  async findById(id: number): Promise<User | null> {
    const row = await this.table.findFirst({
      where: { id, deletedAt: null },
      include: WITH_ROLES,
    });
    return row && toUser(row);
  }

  async findByEmail(email: string): Promise<Credentials | null> {
    const row = await this.table.findFirst({
      where: { email, deletedAt: null },
      include: WITH_ROLES,
    });
    return row && toCredentials(row);
  }

  async lock(id: number): Promise<Credentials | null> {
    this.transaction.assertActive();
    await this.transaction.client.$executeRaw`
      SELECT id FROM mst_user WHERE id = ${id} FOR UPDATE`;
    const row = await this.table.findFirst({
      where: { id, deletedAt: null },
      include: WITH_ROLES,
    });
    return row && toCredentials(row);
  }

  async lockSuperAdmins(): Promise<number[]> {
    this.transaction.assertActive();
    await this.transaction.client.$executeRaw`
      SELECT id FROM mst_role WHERE code = ${SUPER_ADMIN} AND deleted_at IS NULL FOR UPDATE`;
    const rows = await this.table.findMany({
      where: {
        deletedAt: null,
        status: 'ACTIVE',
        roles: { some: { role: { code: SUPER_ADMIN } } },
      },
      select: { id: true },
    });
    return rows.map((row) => row.id);
  }

  async create({
    roleIds,
    actorId,
    ...data
  }: Parameters<UserRepository['create']>[0]): Promise<User> {
    try {
      const row = await this.table.create({
        data: {
          ...data,
          createdBy: actorId,
          updatedBy: actorId,
          roles: { create: roleIds.map((roleId) => ({ roleId, createdBy: actorId })) },
        },
        include: WITH_ROLES,
      });
      return toUser(row);
    } catch (error) {
      throw translate(error);
    }
  }

  async updateProfile({
    id,
    lockVersion,
    email,
    fullName,
    actorId,
  }: Parameters<UserRepository['updateProfile']>[0]): Promise<User> {
    try {
      await this.writeVersion(id, lockVersion, { email, fullName, updatedBy: actorId });
    } catch (error) {
      throw translate(error);
    }
    return this.read(id);
  }

  async changeRoles({
    id,
    lockVersion,
    add,
    remove,
    actorId,
  }: Parameters<UserRepository['changeRoles']>[0]): Promise<User> {
    await this.writeVersion(id, lockVersion, { updatedBy: actorId });
    const { userRole } = this.transaction.client;
    await userRole.deleteMany({ where: { userId: id, roleId: { in: remove } } });
    await userRole.createMany({
      data: add.map((roleId) => ({ userId: id, roleId, createdBy: actorId })),
    });
    return this.read(id);
  }

  async setStatus(id: number, status: UserStatus, actorId: number): Promise<User> {
    const row = await this.table.update({
      where: { id },
      data: { status, updatedBy: actorId, lockVersion: { increment: 1 } },
      include: WITH_ROLES,
    });
    return toUser(row);
  }

  async setPassword({
    id,
    passwordHash,
    mustChangePassword,
    actorId,
  }: Parameters<UserRepository['setPassword']>[0]): Promise<User> {
    const row = await this.table.update({
      where: { id },
      data: {
        passwordHash,
        mustChangePassword,
        updatedBy: actorId,
        lockVersion: { increment: 1 },
      },
      include: WITH_ROLES,
    });
    return toUser(row);
  }

  async recordLogin(id: number): Promise<void> {
    await this.table.update({ where: { id }, data: { lastLoginAt: new Date() } });
  }

  /** Soft delete. */
  async delete({
    id,
    lockVersion,
    actorId,
  }: Parameters<UserRepository['delete']>[0]): Promise<void> {
    await this.writeVersion(id, lockVersion, { deletedAt: new Date(), updatedBy: actorId });
  }

  private get table() {
    return this.transaction.client.user;
  }

  private async read(id: number): Promise<User> {
    return toUser(await this.table.findUniqueOrThrow({ where: { id }, include: WITH_ROLES }));
  }

  /** The version check and the write are one statement, so a stale form can never win. */
  private async writeVersion(
    id: number,
    lockVersion: number,
    data: Prisma.UserUncheckedUpdateManyInput,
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

function toUser(row: UserRow): User {
  return {
    id: row.id,
    email: row.email,
    fullName: row.fullName,
    status: row.status as UserStatus,
    mustChangePassword: row.mustChangePassword,
    roles: row.roles.map(({ role }) => ({
      id: role.id,
      code: role.code,
      name: role.name,
      permissions: role.permissions.map(({ permission }) => permission).filter(isPermission),
    })),
    lastLoginAt: row.lastLoginAt,
    lockVersion: row.lockVersion,
    createdAt: row.createdAt,
  };
}

const toCredentials = (row: UserRow): Credentials => ({
  user: toUser(row),
  passwordHash: row.passwordHash,
});

function translate(error: unknown): unknown {
  // email is the only unique column of this table.
  return isUniqueViolation(error) ? new DuplicateException('email') : error;
}
