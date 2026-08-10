import type { Permission } from '../rbac/permissions';
import type { Role } from '../rbac/roles';

/**
 * Contratos da API de autenticação, compartilhados com o frontend para que
 * cliente e servidor concordem sobre o formato das respostas.
 */

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  roles: Role[];
  /** Permissões efetivas (união dos papéis), já resolvidas pelo backend. */
  permissions: Permission[];
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  /** Validade do access token, em segundos. */
  expiresIn: number;
}

export interface LoginResponse extends AuthTokens {
  user: AuthenticatedUser;
}

/** Claims do access token. `sub` é o id do usuário. */
export interface AccessTokenPayload {
  sub: string;
  email: string;
  /** Identificador da sessão, usado para casar o refresh token. */
  sid: string;
}
