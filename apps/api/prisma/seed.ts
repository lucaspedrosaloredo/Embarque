/**
 * Seed idempotente do RBAC.
 *
 * Sincroniza o banco com a matriz declarada em @embarque/shared:
 * cria/atualiza permissões e papéis, reconcilia os vínculos papel↔permissão e
 * garante a existência de um usuário administrador inicial.
 *
 * Rodar quantas vezes for preciso — o resultado é sempre o mesmo estado final.
 */
import { PrismaClient } from '@prisma/client';
import {
  ALL_PERMISSIONS,
  ALL_ROLES,
  PERMISSION_DESCRIPTIONS,
  ROLE_DESCRIPTIONS,
  ROLE_PERMISSIONS,
  Role,
} from '@embarque/shared';
import { hash } from 'bcryptjs';

const prisma = new PrismaClient();

const BCRYPT_ROUNDS = 12;

async function seedPermissions(): Promise<Map<string, string>> {
  for (const permission of ALL_PERMISSIONS) {
    await prisma.permission.upsert({
      where: { key: permission },
      create: { key: permission, description: PERMISSION_DESCRIPTIONS[permission] },
      update: { description: PERMISSION_DESCRIPTIONS[permission] },
    });
  }

  const rows = await prisma.permission.findMany({ select: { id: true, key: true } });
  console.log(`✔ ${rows.length} permissões sincronizadas`);
  return new Map(rows.map((row) => [row.key, row.id]));
}

async function seedRoles(permissionIds: Map<string, string>): Promise<Map<string, string>> {
  for (const role of ALL_ROLES) {
    const record = await prisma.role.upsert({
      where: { key: role },
      create: { key: role, name: ROLE_DESCRIPTIONS[role], description: ROLE_DESCRIPTIONS[role] },
      update: { name: ROLE_DESCRIPTIONS[role], description: ROLE_DESCRIPTIONS[role] },
    });

    const desired = new Set(
      ROLE_PERMISSIONS[role]
        .map((permission) => permissionIds.get(permission))
        .filter((id): id is string => Boolean(id)),
    );
    const current = await prisma.rolePermission.findMany({
      where: { roleId: record.id },
      select: { permissionId: true },
    });
    const currentIds = new Set(current.map((row) => row.permissionId));

    const toAdd = [...desired].filter((id) => !currentIds.has(id));
    const toRemove = [...currentIds].filter((id) => !desired.has(id));

    if (toAdd.length > 0) {
      await prisma.rolePermission.createMany({
        data: toAdd.map((permissionId) => ({ roleId: record.id, permissionId })),
        skipDuplicates: true,
      });
    }
    if (toRemove.length > 0) {
      await prisma.rolePermission.deleteMany({
        where: { roleId: record.id, permissionId: { in: toRemove } },
      });
    }

    console.log(
      `✔ papel ${role}: ${desired.size} permissões (+${toAdd.length} / -${toRemove.length})`,
    );
  }

  const rows = await prisma.role.findMany({ select: { id: true, key: true } });
  return new Map(rows.map((row) => [row.key, row.id]));
}

async function seedAdmin(roleIds: Map<string, string>): Promise<void> {
  const email = process.env.SEED_ADMIN_EMAIL ?? 'admin@embarque.local';
  const password = process.env.SEED_ADMIN_PASSWORD;
  const name = process.env.SEED_ADMIN_NAME ?? 'Administrador';

  if (!password) {
    console.warn('⚠ SEED_ADMIN_PASSWORD não definida — usuário administrador não foi criado.');
    return;
  }

  const adminRoleId = roleIds.get(Role.ADMIN);
  if (!adminRoleId) {
    throw new Error('Papel ADMIN não encontrado após o seed de papéis.');
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    // Não sobrescrevemos a senha de um admin já existente: em produção ela
    // pode ter sido trocada de propósito.
    await prisma.userRole.upsert({
      where: { userId_roleId: { userId: existing.id, roleId: adminRoleId } },
      create: { userId: existing.id, roleId: adminRoleId },
      update: {},
    });
    console.log(`✔ administrador ${email} já existia — papel ADMIN garantido`);
    return;
  }

  const user = await prisma.user.create({
    data: {
      email,
      name,
      passwordHash: await hash(password, BCRYPT_ROUNDS),
      roles: { create: { roleId: adminRoleId } },
    },
  });
  console.log(`✔ administrador criado: ${user.email}`);
}

async function main(): Promise<void> {
  const permissionIds = await seedPermissions();
  const roleIds = await seedRoles(permissionIds);
  await seedAdmin(roleIds);
  console.log('Seed concluído.');
}

main()
  .catch((error: unknown) => {
    console.error('Falha no seed:', error);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });
