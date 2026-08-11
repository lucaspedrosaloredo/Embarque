import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma/client';

// O Prisma 7 conversa com o Postgres por meio de um "adaptador". É ele que
// mantém as conexões abertas e as reaproveita entre requisições.
function criarCliente(): PrismaClient {
  const connectionString = process.env.DATABASE_URL;

  if (!connectionString) {
    throw new Error(
      'DATABASE_URL não está definida. Configure-a nas variáveis de ambiente da Vercel.',
    );
  }

  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}

// Em desenvolvimento o Next.js recarrega o código a cada alteração. Sem este
// cuidado, cada recarga abriria novas conexões com o banco até estourar o
// limite. Guardando a conexão numa variável global, reaproveitamos a mesma.
const globalParaPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalParaPrisma.prisma ?? criarCliente();

if (process.env.NODE_ENV !== 'production') {
  globalParaPrisma.prisma = prisma;
}
