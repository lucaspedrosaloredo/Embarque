import { alternarVeiculo, salvarVeiculo } from '@/app/acoes/cadastros';
import { Campo } from '@/app/componentes/formulario';
import { FormularioAcao } from '@/app/componentes/formulario-acao';
import { exigirAdm } from '@/lib/autorizacao';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function PaginaVeiculos() {
  await exigirAdm();

  const veiculos = await prisma.veiculo.findMany({ orderBy: { nome: 'asc' } });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Veículos</h1>

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-4 font-semibold">Cadastrar jardineira</h2>
        <FormularioAcao acao={salvarVeiculo}>
          <Campo etiqueta="Nome" nome="nome" required placeholder="Jardineira 1" />
          <Campo etiqueta="Placa" nome="placa" required placeholder="ABC1D23" />
          <Campo
            etiqueta="Capacidade (lugares)"
            nome="capacidade"
            tipo="number"
            min={1}
            required
            defaultValue={20}
          />
        </FormularioAcao>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white">
        <h2 className="border-b border-gray-200 p-4 font-semibold">
          Cadastrados ({veiculos.length})
        </h2>

        {veiculos.length === 0 ? (
          <p className="p-4 text-sm text-gray-600">Nenhum veículo cadastrado ainda.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {veiculos.map((veiculo) => (
              <li key={veiculo.id} className="flex items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-medium">
                    {veiculo.nome}{' '}
                    {!veiculo.ativo && (
                      <span className="text-xs text-gray-500">(desativado)</span>
                    )}
                  </p>
                  <p className="text-sm text-gray-600">
                    {veiculo.placa} · {veiculo.capacidade} lugares
                  </p>
                </div>

                <form action={alternarVeiculo.bind(null, veiculo.id, !veiculo.ativo)}>
                  <button type="submit" className="text-sm underline text-gray-600">
                    {veiculo.ativo ? 'Desativar' : 'Reativar'}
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
