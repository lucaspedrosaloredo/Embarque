import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { compare, hash } from 'bcryptjs';
import { type AuthenticatedUser, type LoginResponse, Role } from '@embarque/shared';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService, type UserWithAccess } from '../users/users.service';
import type { LoginDto, RegisterDto } from './dto/auth.dto';

const BCRYPT_ROUNDS = 12;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly users: UsersService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  /** Autocadastro: sempre cria um PASSAGEIRO. Papéis internos são atribuídos por um ADMIN. */
  async register(dto: RegisterDto): Promise<LoginResponse> {
    const user = await this.users.createWithRole({
      email: dto.email,
      name: dto.name,
      passwordHash: await hash(dto.password, BCRYPT_ROUNDS),
      role: Role.PASSAGEIRO,
    });

    return this.issueSession(user);
  }

  async login(dto: LoginDto): Promise<LoginResponse> {
    const record = await this.users.findByEmail(dto.email);

    // Mesmo erro para e-mail inexistente e senha errada, para não revelar
    // quais e-mails estão cadastrados.
    const invalid = new UnauthorizedException('Credenciais inválidas.');

    if (!record) {
      // Gasta o mesmo tempo de um bcrypt real, evitando distinguir os casos
      // pelo tempo de resposta.
      await hash(dto.password, BCRYPT_ROUNDS);
      throw invalid;
    }

    const passwordMatches = await compare(dto.password, record.passwordHash);
    if (!passwordMatches || !record.isActive) {
      throw invalid;
    }

    return this.issueSession(this.users.toUserWithAccess(record));
  }

  /**
   * Troca um refresh token válido por um novo par de tokens (rotação).
   *
   * Se um token já revogado for apresentado, tratamos como possível roubo de
   * credencial e derrubamos todas as sessões do usuário.
   */
  async refresh(refreshToken: string): Promise<LoginResponse> {
    const invalid = new UnauthorizedException('Refresh token inválido ou expirado.');

    let payload: { sub: string; sid: string };
    try {
      payload = await this.jwt.verifyAsync<{ sub: string; sid: string }>(refreshToken, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw invalid;
    }

    const stored = await this.prisma.refreshToken.findUnique({
      where: { sessionId: payload.sid },
    });

    if (!stored || stored.userId !== payload.sub) {
      throw invalid;
    }

    if (stored.revokedAt) {
      this.logger.warn(
        `Reuso de refresh token detectado (usuário ${stored.userId}). Revogando todas as sessões.`,
      );
      await this.revokeAllSessions(stored.userId);
      throw invalid;
    }

    if (
      stored.expiresAt.getTime() <= Date.now() ||
      !this.hashMatches(refreshToken, stored.tokenHash)
    ) {
      throw invalid;
    }

    const user = await this.users.findAccessContext(payload.sub);
    if (!user) {
      throw invalid;
    }

    await this.prisma.refreshToken.update({
      where: { sessionId: stored.sessionId },
      data: { revokedAt: new Date() },
    });

    return this.issueSession(user);
  }

  async logout(sessionId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { sessionId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllSessions(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  toAuthenticatedUser(user: UserWithAccess): AuthenticatedUser {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      roles: user.roles,
      permissions: user.permissions,
    };
  }

  /** Emite access + refresh token e registra a sessão. */
  private async issueSession(user: UserWithAccess): Promise<LoginResponse> {
    const sessionId = randomUUID();

    const accessToken = await this.jwt.signAsync(
      { sub: user.id, email: user.email, sid: sessionId },
      {
        secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: this.ttl('JWT_ACCESS_TTL'),
      },
    );

    const refreshToken = await this.jwt.signAsync(
      { sub: user.id, sid: sessionId },
      {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.ttl('JWT_REFRESH_TTL'),
      },
    );

    await this.prisma.refreshToken.create({
      data: {
        sessionId,
        userId: user.id,
        // SHA-256, e não bcrypt: o token já é de alta entropia, e o limite de
        // 72 bytes do bcrypt truncaria o JWT.
        tokenHash: this.hashToken(refreshToken),
        expiresAt: this.expiresAt(refreshToken),
      },
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: this.expiresInSeconds(accessToken),
      user: this.toAuthenticatedUser(user),
    };
  }

  /**
   * `expiresIn` é tipado como um template literal do `ms`, estreito demais para
   * uma string vinda do ambiente. O formato já foi validado no schema de env
   * (ver `TTL_PATTERN`), então a conversão aqui é segura.
   */
  private ttl(key: 'JWT_ACCESS_TTL' | 'JWT_REFRESH_TTL'): JwtSignOptions['expiresIn'] {
    return this.config.getOrThrow<string>(key) as JwtSignOptions['expiresIn'];
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private hashMatches(token: string, expectedHash: string): boolean {
    const actual = Buffer.from(this.hashToken(token), 'hex');
    const expected = Buffer.from(expectedHash, 'hex');
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  }

  private decodeExp(token: string): number {
    const decoded = this.jwt.decode<{ exp?: number } | null>(token);
    if (!decoded?.exp) {
      throw new Error('Token emitido sem claim de expiração.');
    }
    return decoded.exp;
  }

  private expiresAt(token: string): Date {
    return new Date(this.decodeExp(token) * 1000);
  }

  private expiresInSeconds(token: string): number {
    return Math.max(0, this.decodeExp(token) - Math.floor(Date.now() / 1000));
  }
}
