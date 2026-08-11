import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { Perfil } from '@/generated/prisma/enums';
import { telaInicialDoPerfil, usuarioAtual } from '@/lib/autorizacao';
import FormularioLogin from './formulario-login';

export const dynamic = 'force-dynamic';

export default async function PaginaLogin() {
  // Quem já está logado não precisa ver o login de novo.
  const usuario = await usuarioAtual();
  if (usuario) redirect(telaInicialDoPerfil(usuario.perfil));

  // Sistema recém-publicado, ainda sem ninguém cadastrado: mandamos para a
  // página de instalação em vez de mostrar um login impossível de usar.
  const totalAdms = await prisma.usuario.count({ where: { perfil: Perfil.ADM } });
  if (totalAdms === 0) redirect('/instalacao');

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center gap-8 p-6">
      <header>
        <h1 className="text-3xl font-bold">Embarque</h1>
        <p className="mt-1 text-gray-600">Entre para ver suas viagens.</p>
      </header>

      <FormularioLogin />
    </main>
  );
}
