/**
 * Teste ponta a ponta do fluxo de autenticação e autorização.
 *
 * Exige um PostgreSQL acessível via DATABASE_URL, já migrado e com o seed do
 * RBAC aplicado (`pnpm db:migrate && pnpm db:seed`).
 */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { Permission, Role } from '@embarque/shared';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Autenticação e permissões (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const passageiro = {
    email: `passageiro-${randomUUID()}@embarque.test`,
    password: 'Senha@123456',
    name: 'Passageiro de Teste',
  };

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? 'admin@embarque.local';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? 'Admin@123456';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
    );
    await app.init();

    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: passageiro.email } });
    await app.close();
  });

  const server = () => app.getHttpServer();

  describe('cadastro e sessão', () => {
    let accessToken: string;
    let refreshToken: string;

    it('cadastra um passageiro e devolve tokens', async () => {
      const response = await request(server())
        .post('/api/auth/register')
        .send(passageiro)
        .expect(201);

      expect(response.body.accessToken).toEqual(expect.any(String));
      expect(response.body.refreshToken).toEqual(expect.any(String));
      expect(response.body.expiresIn).toBeGreaterThan(0);
      expect(response.body.user.roles).toEqual([Role.PASSAGEIRO]);

      accessToken = response.body.accessToken;
      refreshToken = response.body.refreshToken;
    });

    it('recusa cadastro com e-mail duplicado', async () => {
      await request(server()).post('/api/auth/register').send(passageiro).expect(409);
    });

    it('recusa cadastro com senha curta', async () => {
      await request(server())
        .post('/api/auth/register')
        .send({ email: `outro-${randomUUID()}@embarque.test`, password: '123', name: 'Curta' })
        .expect(400);
    });

    it('devolve papéis e permissões em /auth/me', async () => {
      const response = await request(server())
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.email).toBe(passageiro.email);
      expect(response.body.roles).toEqual([Role.PASSAGEIRO]);
      expect(response.body.permissions).toContain(Permission.TRIP_READ);
      expect(response.body.permissions).not.toContain(Permission.USER_READ);
    });

    it('rotaciona o refresh token e invalida o anterior', async () => {
      const rotated = await request(server())
        .post('/api/auth/refresh')
        .send({ refreshToken })
        .expect(200);

      expect(rotated.body.accessToken).toEqual(expect.any(String));

      // Reapresentar o token antigo é tratado como possível roubo.
      await request(server()).post('/api/auth/refresh').send({ refreshToken }).expect(401);

      // E o reuso derruba todas as sessões, inclusive a recém-criada.
      await request(server())
        .post('/api/auth/refresh')
        .send({ refreshToken: rotated.body.refreshToken })
        .expect(401);
    });
  });

  describe('proteção das rotas', () => {
    it('bloqueia rota protegida sem token', async () => {
      await request(server()).get('/api/users').expect(401);
    });

    it('bloqueia rota protegida com token inválido', async () => {
      await request(server())
        .get('/api/users')
        .set('Authorization', 'Bearer nao-e-um-token')
        .expect(401);
    });

    it('mantém /health público', async () => {
      const response = await request(server()).get('/api/health').expect(200);
      expect(response.body.status).toBe('ok');
    });

    it('recusa credenciais inválidas sem revelar se o e-mail existe', async () => {
      const inexistente = await request(server())
        .post('/api/auth/login')
        .send({ email: `fantasma-${randomUUID()}@embarque.test`, password: 'Senha@123456' })
        .expect(401);

      const senhaErrada = await request(server())
        .post('/api/auth/login')
        .send({ email: passageiro.email, password: 'SenhaErrada@123' })
        .expect(401);

      expect(inexistente.body.message).toBe(senhaErrada.body.message);
    });
  });

  describe('autorização por permissão', () => {
    it('nega ao PASSAGEIRO a listagem de usuários (falta user:read)', async () => {
      const login = await request(server())
        .post('/api/auth/login')
        .send({ email: passageiro.email, password: passageiro.password })
        .expect(200);

      const response = await request(server())
        .get('/api/users')
        .set('Authorization', `Bearer ${login.body.accessToken}`)
        .expect(403);

      expect(response.body.message).toContain(Permission.USER_READ);
    });

    it('permite ao ADMIN listar usuários', async () => {
      const login = await request(server())
        .post('/api/auth/login')
        .send({ email: adminEmail, password: adminPassword })
        .expect(200);

      expect(login.body.user.roles).toContain(Role.ADMIN);

      const response = await request(server())
        .get('/api/users')
        .set('Authorization', `Bearer ${login.body.accessToken}`)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
    });

    it('derruba o acesso ao desativar a conta, mesmo com token válido', async () => {
      const login = await request(server())
        .post('/api/auth/login')
        .send({ email: passageiro.email, password: passageiro.password })
        .expect(200);

      const token = login.body.accessToken;
      await request(server())
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      await prisma.user.update({
        where: { email: passageiro.email },
        data: { isActive: false },
      });

      await request(server())
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${token}`)
        .expect(401);

      await prisma.user.update({
        where: { email: passageiro.email },
        data: { isActive: true },
      });
    });
  });
});
