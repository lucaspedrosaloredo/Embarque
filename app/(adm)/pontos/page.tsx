import { alternarPonto, salvarPonto } from '@/app/acoes/cadastros';
import { Campo } from '@/app/componentes/formulario';
import { FormularioAcao } from '@/app/componentes/formulario-acao';
import { exigirAdm } from '@/lib/autorizacao';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function PaginaPontos() {
  await exigirAdm();

  const pontos = await prisma.pontoEmbarque.findMany({
    orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
  });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Pontos de embarque</h1>
        <p className="text-gray-600">
          Os locais onde a jardineira para para pegar passageiros.
        </p>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-4 font-semibold">Cadastrar ponto</h2>
        <FormularioAcao acao={salvarPonto}>
          <Campo etiqueta="Nome do local" nome="nome" required placeholder="Praça da Matriz" />
          <Campo
            etiqueta="Ordem na rota"
            nome="ordem"
            tipo="number"
            min={0}
            defaultValue={0}
            placeholder="0"
          />
          <p className="-mt-2 text-xs text-gray-500">
            A ordem define a sequência das paradas na lista do motorista. Menor número aparece
            primeiro.
          </p>
        </FormularioAcao>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white">
        <h2 className="border-b border-gray-200 p-4 font-semibold">
          Cadastrados ({pontos.length})
        </h2>

        {pontos.length === 0 ? (
          <p className="p-4 text-sm text-gray-600">Nenhum ponto cadastrado ainda.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {pontos.map((ponto) => (
              <li key={ponto.id} className="flex items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-medium">
                    {ponto.nome}{' '}
                    {!ponto.ativo && <span className="text-xs text-gray-500">(desativado)</span>}
                  </p>
                  <p className="text-sm text-gray-600">Ordem {ponto.ordem}</p>
                </div>

                <form action={alternarPonto.bind(null, ponto.id, !ponto.ativo)}>
                  <button type="submit" className="text-sm text-gray-600 underline">
                    {ponto.ativo ? 'Desativar' : 'Reativar'}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
