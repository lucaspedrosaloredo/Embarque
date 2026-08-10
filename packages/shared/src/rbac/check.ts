import { Permission } from './permissions';
import { ROLE_PERMISSIONS, Role } from './roles';

/**
 * Helpers de checagem usados nas DUAS camadas:
 * - backend: dentro do `PermissionsGuard`, para autorizar de fato a requisição;
 * - frontend: para esconder/desabilitar ações que o usuário não pode executar.
 *
 * A checagem no frontend é conveniência de UX. A decisão que vale é sempre a do
 * backend — nunca presuma que o cliente respeitou a regra.
 */

/** Verifica se o conjunto de permissões concedidas contém a permissão exigida. */
export function hasPermission(
  granted: Iterable<Permission | string>,
  required: Permission,
): boolean {
  for (const permission of granted) {
    if (permission === required) return true;
  }
  return false;
}

/** Verifica se TODAS as permissões exigidas foram concedidas (semântica padrão dos guards). */
export function hasAllPermissions(
  granted: Iterable<Permission | string>,
  required: readonly Permission[],
): boolean {
  if (required.length === 0) return true;
  const grantedSet = new Set<string>(granted);
  return required.every((permission) => grantedSet.has(permission));
}

/** Verifica se PELO MENOS UMA das permissões exigidas foi concedida. */
export function hasAnyPermission(
  granted: Iterable<Permission | string>,
  required: readonly Permission[],
): boolean {
  if (required.length === 0) return true;
  const grantedSet = new Set<string>(granted);
  return required.some((permission) => grantedSet.has(permission));
}

/** União das permissões de todos os papéis informados, sem duplicatas. */
export function permissionsForRoles(roles: readonly Role[]): Permission[] {
  const permissions = new Set<Permission>();
  for (const role of roles) {
    for (const permission of ROLE_PERMISSIONS[role] ?? []) {
      permissions.add(permission);
    }
  }
  return [...permissions];
}

/** Type guard para strings vindas do banco, de tokens ou de payloads externos. */
export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && Object.values(Role).includes(value as Role);
}

/** Type guard para strings vindas do banco, de tokens ou de payloads externos. */
export function isPermission(value: unknown): value is Permission {
  return typeof value === 'string' && Object.values(Permission).includes(value as Permission);
}
