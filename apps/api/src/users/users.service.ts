import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { type Permission, type Role, isPermission, isRole } from '@embarque/shared';
import { PrismaService } from '../prisma/prisma.service';

/** Projeção de um usuário com seus papéis e permissões já resolvidos. */
export interface UserWithAccess {
  id: string;
  email: string;
  name: string;
  isActive: boolean;
  roles: Role[];
  permissions: Permission[];
}

/** Usuário + papéis + permissões — usado pela autenticação e pelo endpoint /auth/me. */
const userWithRolesInclude = {
  roles: {
    include: {
      role: {
        include: {
          permissions: { include: { permission: true } },
        },
      },
    },
  },
} as const;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Carrega o usuário com papéis e permissões efetivas.
   * Retorna `null` para usuário inexistente ou desativado — é o que permite
   * que desativar uma conta derrube o acesso na requisição seguinte, mesmo com
   * um access token ainda dentro da validade.
   */
  async findAccessContext(userId: string): Promise<UserWithAccess | null> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: userWithRolesInclude,
    });

    if (!user || !user.isActive) {
      return null;
    }

    return this.toUserWithAccess(user);
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: userWithRolesInclude,
    });
  }

  async createWithRole(params: {
    email: string;
    name: string;
    passwordHash: string;
    role: Role;
  }): Promise<UserWithAccess> {
    const email = params.email.toLowerCase();

    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Já existe um usuário com este e-mail.');
    }

    const role = await this.prisma.role.findUnique({ where: { key: params.role } });
    if (!role) {
      throw new NotFoundException(
        `Papel ${params.role} não encontrado. Rode o seed do RBAC (pnpm db:seed).`,
      );
    }

    const user = await this.prisma.user.create({
      data: {
        email,
        name: params.name,
        passwordHash: params.passwordHash,
        roles: { create: { roleId: role.id } },
      },
      include: userWithRolesInclude,
    });

    return this.toUserWithAccess(user);
  }

  async listAll(): Promise<UserWithAccess[]> {
    const users = await this.prisma.user.findMany({
      include: userWithRolesInclude,
      orderBy: { createdAt: 'asc' },
    });

    return users.map((user) => this.toUserWithAccess(user));
  }

  /** Achata a estrutura de papéis do Prisma em listas simples de papéis e permissões. */
  toUserWithAccess(user: {
    id: string;
    email: string;
    name: string;
    isActive: boolean;
    roles: { role: { key: string; permissions: { permission: { key: string } }[] } }[];
  }): UserWithAccess {
    const roles = user.roles.map((link) => link.role.key).filter(isRole);

    const permissions = new Set<Permission>();
    for (const link of user.roles) {
      for (const rolePermission of link.role.permissions) {
        const key = rolePermission.permission.key;
        if (isPermission(key)) {
          permissions.add(key);
        }
      }
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      isActive: user.isActive,
      roles,
      permissions: [...permissions],
    };
  }
}
