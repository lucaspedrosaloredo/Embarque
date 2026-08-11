# Embarque

Sistema para controlar o embarque de passageiros em jardineiras de uma empresa de turismo.
Substitui a prancheta de papel usada hoje.

**O fluxo central:** o ADM cadastra a viagem e digita os passageiros. No dia, o motorista
abre a viagem no celular, marca quem embarcou e cobra quem está devendo. O sistema guarda a
hora exata de cada marcação e quem a fez.

- **Regras de negócio e convenções:** [CLAUDE.md](./CLAUDE.md)
- **Etapas do desenvolvimento:** [ROADMAP.md](./ROADMAP.md)

## Tecnologias

| Peça      | Escolha                    |
| --------- | -------------------------- |
| Aplicação | Next.js 16 + TypeScript    |
| Estilo    | Tailwind CSS 4             |
| Banco     | PostgreSQL + Prisma 7      |
| Login     | Sessão em cookie assinado  |
| Publicação| Vercel                     |

Tela e servidor moram no mesmo projeto: um deploy, um endereço, uma linguagem só.

## Como publicar (tudo pelo navegador)

Este projeto foi montado para funcionar **sem ninguém rodar comandos no terminal**.

1. Na Vercel, crie a conta com **Continue with GitHub**.
2. Em **Storage → Create Database**, crie um Postgres (Neon). A `DATABASE_URL` é
   preenchida sozinha.
3. Em **Add New → Project**, importe o repositório `Embarque`.
4. Em **Settings → Environment Variables**, cadastre `AUTH_SECRET` e `SETUP_TOKEN`
   (ver [.env.example](./.env.example)).
5. Clique em **Deploy**.

A partir daí, **todo push publica sozinho**. As tabelas do banco são criadas durante a
publicação: o comando de build roda `prisma migrate deploy` antes de compilar o site.

## Comandos (para quem for mexer pelo terminal)

```bash
pnpm install       # instala as dependências e gera o client do Prisma
pnpm dev           # sobe o site em http://localhost:3000
pnpm build         # gera o client, aplica as migrações e compila
pnpm lint          # procura erros de código
pnpm typecheck     # confere os tipos do TypeScript
pnpm db:migrate    # cria/atualiza as tabelas no banco de desenvolvimento
pnpm db:studio     # abre uma tela para olhar os dados
```

## Como está organizado

```
app/            páginas e telas
lib/            código compartilhado (banco, sessão, permissões)
prisma/         modelo de dados e migrações
generated/      client do Prisma (gerado automaticamente, não versionado)
```
