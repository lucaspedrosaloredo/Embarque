import type { Permission, Role } from '@embarque/shared';

/**
 * Usuário autenticado anexado à requisição.
 * As permissões são resolvidas do banco a cada requisição (ver `JwtStrategy`),
 * e não lidas do token — assim revogar um papel tem efeito imediato.
 */
export interface RequestUser {
  id: string;
  email: string;
  name: string;
  roles: Role[];
  permissions: Permission[];
  /** Sessão à qual este access token pertence. */
  sessionId: string;
}
