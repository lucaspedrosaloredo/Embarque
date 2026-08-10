# Embarque

Sistema de gestão de viagens, embarques e pagamentos para operação de jardineiras.

Este repositório está na **etapa 3 do roadmap**: a fundação do monorepo e o núcleo de
autenticação e controle de acesso (RBAC) estão prontos e testados. Os módulos de domínio
(veículos, viagens, passageiros, listas de embarque, pagamentos e histórico) entram nas
etapas seguintes.

## Stack

| Camada   | Tecnologia                                   |
| -------- | -------------------------------------------- |
| Backend  | NestJS 11 + TypeScript                       |
| Banco    | PostgreSQL 16 + Prisma 6                     |
| Auth     | JWT (access + refresh com rotação), bcryptjs |
| Frontend | Next.js + React _(etapa 4)_                  |
| Monorepo | pnpm workspaces                              |
| CI       | GitHub Actions                               |

## Estrutura

```
apps/
  api/                    API NestJS
    prisma/               schema, migrações e seed do RBAC
    src/
      auth/               login, tokens, guards e decorators de permissão
      users/              usuários e resolução de papéis/permissões
      config/             validação das variáveis de ambiente (zod)
      prisma/             PrismaService
    test/                 testes ponta a ponta
packages/
  shared/                 contratos compartilhados entre backend e frontend
    src/rbac/             catálogo de permissões, papéis e matriz papel→permissão
    src/contracts/        tipos das respostas de autenticação
```

## Como rodar

Pré-requisitos: Node 22+, pnpm 10+ e PostgreSQL (via Docker ou instalado localmente).

```bash
# 1. Dependências
pnpm install

# 2. Variáveis de ambiente
cp .env.example .env        # ajuste os segredos antes de usar em qualquer ambiente real

# 3. Banco de dados
pnpm db:up                  # sobe o Postgres via Docker
                            # (ou aponte DATABASE_URL para um Postgres já existente)

# 4. Compilar o pacote compartilhado (a API o consome pelo dist)
pnpm --filter @embarque/shared build

# 5. Migrações e dados iniciais
pnpm db:migrate
pnpm db:seed                # cria papéis, permissões e o usuário administrador

# 6. Subir a API
pnpm dev:api                # http://localhost:3333/api
```

### Verificando

```bash
pnpm lint          # ESLint
pnpm typecheck     # TypeScript
pnpm test          # testes unitários (23)
pnpm --filter @embarque/api test:e2e   # testes e2e (12) — exige banco migrado e com seed
pnpm build         # build de todos os pacotes
```

Teste rápido da API no ar:

```bash
curl http://localhost:3333/api/health
curl -X POST http://localhost:3333/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@embarque.local","password":"Admin@123456"}'
```

## Autenticação e permissões

### Endpoints

| Método | Rota                 | Acesso                    |
| ------ | -------------------- | ------------------------- |
| GET    | `/api/health`        | público                   |
| POST   | `/api/auth/register` | público (cria PASSAGEIRO) |
| POST   | `/api/auth/login`    | público                   |
| POST   | `/api/auth/refresh`  | público (exige refresh)   |
| POST   | `/api/auth/logout`   | autenticado               |
| GET    | `/api/auth/me`       | autenticado               |
| GET    | `/api/users`         | permissão `user:read`     |

### Papéis

| Papel        | Alcance                                                          |
| ------------ | ---------------------------------------------------------------- |
| `ADMIN`      | Acesso total, incluindo estornos e gestão de acesso              |
| `OPERADOR`   | Viagens, veículos, passageiros, reservas, embarques e pagamentos |
| `MOTORISTA`  | Consulta a viagem e registra o embarque dos passageiros          |
| `PASSAGEIRO` | Consulta as próprias viagens, reservas e pagamentos              |

A matriz completa vive em `packages/shared/src/rbac/roles.ts`.

### Validação nas duas camadas

O backend é a fonte de verdade. Toda rota nasce protegida — `JwtAuthGuard` e
`PermissionsGuard` são globais, então esquecer de proteger um endpoint não deixa nada
aberto por acidente. Rotas públicas precisam declarar `@Public()` explicitamente, e a
autorização é declarada por endpoint:

```ts
@Get()
@RequirePermissions(Permission.TRIP_READ)
list() { ... }
```

O frontend consome as mesmas permissões via `GET /api/auth/me` e usa os helpers de
`@embarque/shared` (`hasPermission`, `hasAllPermissions`) para esconder ou desabilitar
ações. Isso é conveniência de UX — **não** é a checagem de segurança.

Duas decisões que sustentam esse desenho:

- **Permissões são lidas do banco a cada requisição**, não dos claims do token. Custa uma
  consulta, e em troca revogar um papel ou desativar uma conta vale imediatamente, sem
  esperar o access token expirar. Se virar gargalo, o caminho é cachear essa leitura — não
  mover as permissões para dentro do token.
- **A matriz do `shared` é o ponto de partida, o banco é o estado corrente.** O seed
  sincroniza a matriz para as tabelas de RBAC; a partir daí um administrador pode ajustar
  permissões sem novo deploy.

### Sessões

O login emite um access token de curta duração e um refresh token. O refresh é rotacionado
a cada uso: o token antigo é revogado, e reapresentar um token já revogado é tratado como
possível roubo de credencial — todas as sessões do usuário são derrubadas. No banco
guardamos apenas o hash SHA-256 do refresh token, nunca o valor em claro.

## Roadmap

| #   | Etapa                                       | Status |
| --- | ------------------------------------------- | ------ |
| 1   | Fundação do monorepo                        | ✅     |
| 2   | Modelagem de dados e migrações iniciais     | ✅     |
| 3   | Autenticação e RBAC no backend              | ✅     |
| 4   | Shell do frontend (login e navegação)       | ⬜     |
| 5   | Módulo de Veículos                          | ⬜     |
| 6   | Módulo de Viagens                           | ⬜     |
| 7   | Passageiros e Listas de Embarque            | ⬜     |
| 8   | Pagamentos                                  | ⬜     |
| 9   | Histórico e auditoria                       | ⬜     |
| 10  | Testes e2e, auditoria de permissões, deploy | ⬜     |

## Pendências de decisão

- **Provedor de pagamento** (Mercado Pago, Stripe, PagSeguro): definir antes da etapa 8. A
  integração deve ficar atrás de uma interface `PaymentProvider` para não acoplar o domínio
  ao fornecedor.
- **Escopo por propriedade (_ownership_)**: o RBAC libera o tipo de recurso; restringir um
  passageiro aos próprios dados é responsabilidade da camada de serviço de cada módulo.
- **App mobile**: se entrar no plano, revisar a escolha de REST antes da etapa 5.

## Segurança

- Senhas com bcrypt (12 rounds); login gasta o mesmo tempo para e-mail inexistente e senha
  errada, para não vazar quais e-mails estão cadastrados.
- Validação de payload com `class-validator` (`whitelist` + `forbidNonWhitelisted`).
- `helmet` e CORS restrito à lista de `CORS_ORIGINS`.
- A API não sobe com ambiente inválido: `apps/api/src/config/env.ts` valida tudo no boot e
  exige segredos distintos para access e refresh.
- `.env` está no `.gitignore` — os valores de `.env.example` são placeholders de
  desenvolvimento e devem ser trocados em qualquer ambiente real.
