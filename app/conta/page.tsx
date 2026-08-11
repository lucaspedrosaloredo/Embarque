import Link from 'next/link';
import { trocarSenha } from '@/app/acoes/edicoes';
import { Campo } from '@/app/componentes/formulario';
import { FormularioAcao } from '@/app/componentes/formulario-acao';
import { exigirUsuario, telaInicialDoPerfil } from '@/lib/autorizacao';

export const dynamic = 'force-dynamic';

export default async function MinhaConta() {
  const usuario = await exigirUsuario();

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col gap-6 p-6">
      <div>
        <Link href={telaInicialDoPerfil(usuario.perfil)} className="text-sm text-gray-600 underline">
          ← Voltar
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Minha conta</h1>
        <p className="text-gray-600">
          {usuario.nome} · {usuario.email}
        </p>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-4 font-semibold">Trocar senha</h2>
        <FormularioAcao acao={trocarSenha} textoBotao="Trocar senha">
          <Campo
            etiqueta="Senha atual"
            nome="atual"
            tipo="password"
            required
            autoComplete="current-password"
          />
          <Campo
            etiqueta="Nova senha"
            nome="nova"
            tipo="password"
            required
            minLength={8}
            autoComplete="new-password"
          />
          <Campo
            etiqueta="Repita a nova senha"
            nome="confirmacao"
            tipo="password"
            required
            minLength={8}
            autoComplete="new-password"
          />
        </FormularioAcao>
      </section>
    </main>
  );
}
