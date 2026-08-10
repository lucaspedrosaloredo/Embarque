import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { AccessTokenPayload } from '@embarque/shared';
import { UsersService } from '../../users/users.service';
import type { RequestUser } from '../types/request-user';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(
    config: ConfigService,
    private readonly users: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_ACCESS_SECRET'),
    });
  }

  /**
   * Recarrega papéis e permissões do banco a cada requisição.
   *
   * Custa uma consulta por requisição, e em troca mudanças de papel ou
   * desativação de conta valem imediatamente, sem esperar o token expirar.
   * Se isso virar gargalo, o caminho é cachear esta leitura — não mover as
   * permissões para dentro do token.
   */
  async validate(payload: AccessTokenPayload): Promise<RequestUser> {
    const user = await this.users.findAccessContext(payload.sub);

    if (!user) {
      throw new UnauthorizedException('Usuário não encontrado ou inativo.');
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      roles: user.roles,
      permissions: user.permissions,
      sessionId: payload.sid,
    };
  }
}
