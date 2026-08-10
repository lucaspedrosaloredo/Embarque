import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { type Permission, hasAllPermissions } from '@embarque/shared';
import { REQUIRED_PERMISSIONS_KEY } from '../decorators/require-permissions.decorator';
import type { RequestUser } from '../types/request-user';

/**
 * Guard global de autorização (RBAC).
 *
 * Roda depois do `JwtAuthGuard`. Rotas sem `@RequirePermissions()` passam
 * direto — a exigência é declarada explicitamente em cada endpoint.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Permission[]>(REQUIRED_PERMISSIONS_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!required || required.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request & { user?: RequestUser }>();
    const user = request.user;

    // Rota que exige permissão sem passar pela autenticação é erro de
    // configuração (`@Public()` combinado com `@RequirePermissions()`).
    if (!user) {
      throw new ForbiddenException('Autenticação necessária para acessar este recurso.');
    }

    if (!hasAllPermissions(user.permissions, required)) {
      const missing = required.filter((permission) => !user.permissions.includes(permission));
      throw new ForbiddenException(`Permissão insuficiente. Faltando: ${missing.join(', ')}.`);
    }

    return true;
  }
}
