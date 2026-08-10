import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Permission, Role } from '@embarque/shared';
import { PermissionsGuard } from './permissions.guard';
import type { RequestUser } from '../types/request-user';

function buildContext(user?: RequestUser): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
    getHandler: () => function handler() {},
    getClass: () => class Controller {},
  } as unknown as ExecutionContext;
}

function buildUser(permissions: Permission[]): RequestUser {
  return {
    id: 'user-1',
    email: 'user@embarque.local',
    name: 'Usuário',
    roles: [Role.OPERADOR],
    permissions,
    sessionId: 'session-1',
  };
}

describe('PermissionsGuard', () => {
  let reflector: Reflector;
  let guard: PermissionsGuard;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new PermissionsGuard(reflector);
  });

  function requirePermissions(permissions: Permission[] | undefined): void {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(permissions);
  }

  it('libera rota sem @RequirePermissions', () => {
    requirePermissions(undefined);
    expect(guard.canActivate(buildContext(buildUser([])))).toBe(true);
  });

  it('libera rota com lista de permissões vazia', () => {
    requirePermissions([]);
    expect(guard.canActivate(buildContext(buildUser([])))).toBe(true);
  });

  it('libera quando o usuário tem a permissão exigida', () => {
    requirePermissions([Permission.TRIP_READ]);
    expect(guard.canActivate(buildContext(buildUser([Permission.TRIP_READ])))).toBe(true);
  });

  it('exige TODAS as permissões declaradas', () => {
    requirePermissions([Permission.TRIP_READ, Permission.TRIP_WRITE]);
    const context = buildContext(buildUser([Permission.TRIP_READ]));
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('bloqueia quando o usuário não tem a permissão', () => {
    requirePermissions([Permission.PAYMENT_REFUND]);
    const context = buildContext(buildUser([Permission.PAYMENT_READ]));
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('informa quais permissões faltaram', () => {
    requirePermissions([Permission.TRIP_WRITE, Permission.TRIP_CANCEL]);
    const context = buildContext(buildUser([Permission.TRIP_WRITE]));
    expect(() => guard.canActivate(context)).toThrow(/trip:cancel/);
  });

  it('bloqueia requisição sem usuário autenticado', () => {
    requirePermissions([Permission.TRIP_READ]);
    expect(() => guard.canActivate(buildContext(undefined))).toThrow(ForbiddenException);
  });
});
