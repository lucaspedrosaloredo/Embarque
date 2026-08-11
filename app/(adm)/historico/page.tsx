import Link from 'next/link';
import { Prisma } from '@/generated/prisma/client';
import { exigirAdm } from '@/lib/autorizacao';
import { prisma } from '@/lib/prisma';
import { formatarData, formatarDataHora } from '@/lib/formato';
import { EtiquetaSituacao } from '@/app/componentes/etiqueta-situacao';

export const dynamic = 'force-dynamic';

export default async function PaginaHistorico({ searchParams }: PageProps<'/historico'>) {
  await exigirAdm();

  // No Next.js 16 os parâmetros da busca também chegam como promessa.
  const filtros = await searchParams;
  const de = typeof filtros.de === 'string' ? filtros.de : '';
  const ate = typeof filtros.ate === 'string' ? filtros.ate : '';
  const motoristaId = typeof filtros.motorista === 'string' ? filtros.motorista : '';
  const veiculoId = typeof filtros.veiculo === 'string' ? filtros.veiculo : '';

  const condicoes: Prisma.ViagemWhereInput = {};

  if (de || ate) {
    condicoes.saidaEm = {
      ...(de ? { gte: new Date(`${de}T00:00:00`) } : {}),
      ...(ate ? { lte: new Date(`${ate}T23:59:59`) } : {}),
    };
  }
  if (motoristaId) condicoes.motoristaId = motoristaId;
  if (veiculoId) condicoes.veiculoId = veiculoId;

  const [viagens, motoristas, veiculos] = await Promise.all([
    prisma.viagem.findMany({
      where: condicoes,
      orderBy: { saidaEm: 'desc' },
      take: 100,
      include: {
        veiculo: { select: { nome: true } },
        motorista: { select: { nome: true } },
        _count: { select: { passageiros: true } },
        passageiros: { select: { embarcou: true, situacaoPagamento: true } },
      },
    }),
    prisma.usuario.findMany({
      where: { perfil: 'MOTORISTA' },
      orderBy: { nome: 'asc' },
      select: { id: true, nome: true },
    }),
    prisma.veiculo.findMany({ orderBy: { nome: 'asc' }, select: { id: true, nome: true } }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Histórico</h1>
        <p className="text-gray-600">Consulte viagens passadas e o que aconteceu nelas.</p>
      </div>

      {/* Formulário simples com GET: os filtros ficam no endereço, então dá
          para salvar ou compartilhar o link de uma consulta. */}
      <form className="grid gap-3 rounded-xl border border-gray-200 bg-white p-5 sm:grid-cols-4">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-gray-700">De</span>
          <input
            type="date"
            name="de"
            defaultValue={de}
            className="rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-gray-700">Até</span>
          <input
            type="date"
            name="ate"
            defaultValue={ate}
            className="rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-gray-700">Motorista</span>
          <select
            name="motorista"
            defaultValue={motoristaId}
            className="rounded-lg border border-gray-300 px-3 py-2"
          >
            <option value="">Todos</option>
            {motoristas.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-gray-700">Veículo</span>
          <select
            name="veiculo"
            defaultValue={veiculoId}
            className="rounded-lg border border-gray-300 px-3 py-2"
          >
            <option value="">Todos</option>
            {veiculos.map((v) => (
              <option key={v.id} value={v.id}>
                {v.nome}
              </option>
            ))}
          </select>
        </label>

        <div className="sm:col-span-4">
          <button
            type="submit"
            className="rounded-lg bg-gray-900 px-4 py-2.5 font-medium text-white hover:bg-gray-800"
          >
            Buscar
          </button>{' '}
          <Link href="/historico" className="ml-2 text-sm text-gray-600 underline">
            Limpar filtros
          </Link>
        </div>
      </form>

      <section className="rounded-xl border border-gray-200 bg-white">
        <h2 className="border-b border-gray-200 p-4 font-semibold">
          {viagens.length} viagem{viagens.length === 1 ? '' : 's'} encontrada
          {viagens.length === 1 ? '' : 's'}
        </h2>

        {viagens.length === 0 ? (
          <p className="p-4 text-sm text-gray-600">Nada encontrado com esses filtros.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {viagens.map((viagem) => {
              const embarcados = viagem.passageiros.filter((p) => p.embarcou).length;
              const devendo = viagem.passageiros.filter(
                (p) => p.situacaoPagamento === 'PENDENTE',
              ).length;

              return (
                <li key={viagem.id}>
                  <Link
                    href={`/viagens/${viagem.id}`}
                    className="flex items-center justify-between gap-3 p-4 hover:bg-gray-50"
                  >
                    <div>
                      <p className="font-medium">{formatarDataHora(viagem.saidaEm)}</p>
                      <p className="text-sm text-gray-600">
                        {viagem.veiculo.nome} · {viagem.motorista.nome}
                      </p>
                      <p className="text-sm text-gray-600">
                        {embarcados} de {viagem._count.passageiros} embarcaram
                        {devendo > 0 && ` · ${devendo} devendo`}
                      </p>
                    </div>
                    <EtiquetaSituacao situacao={viagem.situacao} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="text-xs text-gray-500">
        Mostrando no máximo 100 viagens. Consultas a partir de {de ? formatarData(new Date(`${de}T00:00:00`)) : 'qualquer data'}.
      </p>
    </div>
  );
}
