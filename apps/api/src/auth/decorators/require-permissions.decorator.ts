import { SetMetadata } from '@nestjs/common';
import type { Permission } from '@embarque/shared';

export const REQUIRED_PERMISSIONS_KEY = 'embarque:requiredPermissions';

/**
 * Exige que o usuário autenticado possua TODAS as permissões informadas.
 *
 * Esta é a checagem que vale: o frontend também esconde o que o usuário não
 * pode fazer, mas quem autoriza de fato é este decorator + `PermissionsGuard`.
 */
export const RequirePermissions = (...permissions: Permission[]) =>
  SetMetadata(REQUIRED_PERMISSIONS_KEY, permissions);
