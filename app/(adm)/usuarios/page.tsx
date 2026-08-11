import { alternarUsuario, salvarUsuario } from '@/app/acoes/cadastros';
import { Campo, Selecao } from '@/app/componentes/formulario';
import { FormularioAcao } from '@/app/componentes/formulario-acao';
import { exigirAdm } from '@/lib/autorizacao';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function PaginaUsuarios() {
  const admLogado = await exigirAdm();

  const usuarios = await prisma.usuario.findMany({
    orderBy: [{ perfil: 'asc' }, { nome: 'asc' }],
    select: { id: true, nome: true, email: true, perfil: true, ativo: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Usuários</h1>
        <p className="text-gray-600">Quem pode entrar no sistema.</p>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-4 font-semibold">Cadastrar usuário</h2>
        <FormularioAcao acao={salvarUsuario}>
          <Campo etiqueta="Nome completo" nome="nome" required />
          <Campo etiqueta="E-mail" nome="email" tipo="email" required />
          <Selecao etiqueta="Perfil" nome="perfil" defaultValue="MOTORISTA">
            <option value="MOTORISTA">Motorista</option>
            <option value="ADM">Administrador</option>
          </Selecao>
          <Campo
            etiqueta="Senha"
            nome="senha"
            tipo="password"
            minLength={8}
            required
            autoComplete="new-password"
          />
        </FormularioAcao>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white">
        <h2 className="border-b border-gray-200 p-4 font-semibold">
          Cadastrados ({usuarios.length})
        </h2>

        <ul className="divide-y divide-gray-100">
          {usuarios.map((usuario) => (
            <li key={usuario.id} className="flex items-center justify-between gap-3 p-4">
              <div>
                <p className="font-medium">
                  {usuario.nome}{' '}
                  {!usuario.ativo && <span className="text-xs text-gray-500">(desativado)</span>}
                </p>
                <p className="text-sm text-gray-600">
                  {usuario.email} · {usuario.perfil === 'ADM' ? 'Administrador' : 'Motorista'}
                </p>
              </div>

              {usuario.id === admLogado.id ? (
                <span className="text-sm text-gray-400">você</span>
              ) : (
                <form action={alternarUsuario.bind(null, usuario.id, !usuario.ativo)}>
                  <button type="submit" className="text-sm text-gray-600 underline">
                    {usuario.ativo ? 'Desativar' : 'Reativar'}
                  </button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
