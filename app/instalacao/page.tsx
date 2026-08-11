import { redirect } from 'next/navigation';
import { Perfil } from '@/generated/prisma/enums';
import { prisma } from '@/lib/prisma';
import FormularioInstalacao from './formulario-instalacao';

export const dynamic = 'force-dynamic';

/**
 * Cria o primeiro administrador do sistema.
 *
 * Normalmente isso seria um comando de terminal. Como o dono trabalha só pelo
 * navegador, virou uma página — protegida pela senha guardada em SETUP_TOKEN e
 * disponível apenas enquanto não existir nenhum ADM.
 */
export default async function PaginaInstalacao() {
  const totalAdms = await prisma.usuario.count({ where: { perfil: Perfil.ADM } });
  if (totalAdms > 0) redirect('/login');

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center gap-8 p-6">
      <header>
        <h1 className="text-3xl font-bold">Instalação</h1>
        <p className="mt-1 text-gray-600">
          Crie o primeiro administrador. Esta página some assim que ele existir.
        </p>
      </header>

      <FormularioInstalacao />
    </main>
  );
}
