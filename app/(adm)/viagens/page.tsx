import Link from 'next/link';
import { exigirAdm } from '@/lib/autorizacao';
import { prisma } from '@/lib/prisma';
import { formatarDataHora } from '@/lib/formato';
import { EtiquetaSituacao } from '@/app/componentes/etiqueta-situacao';

export const dynamic = 'force-dynamic';

export default async function PaginaViagens() {
  await exigirAdm();

  const viagens = await prisma.viagem.findMany({
    orderBy: { saidaEm: 'desc' },
    take: 50,
    include: {
      veiculo: { select: { nome: true } },
      motorista: { select: { nome: true } },
      _count: { select: { passageiros: true } },
    },
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Viagens</h1>
        <Link
          href="/viagens/nova"
          className="rounded-lg bg-gray-900 px-4 py-2.5 font-medium text-white hover:bg-gray-800"
        >
          Nova viagem
        </Link>
      </div>

      {viagens.length === 0 ? (
        <p className="rounded-xl border border-gray-200 bg-white p-5 text-gray-600">
          Nenhuma viagem cadastrada ainda.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {viagens.map((viagem) => (
            <li key={viagem.id}>
              <Link
                href={`/viagens/${viagem.id}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4 hover:bg-gray-50"
              >
                <div>
                  <p className="font-medium">{formatarDataHora(viagem.saidaEm)}</p>
                  <p className="text-sm text-gray-600">
                    {viagem.veiculo.nome} · {viagem.motorista.nome} ·{' '}
                    {viagem._count.passageiros} passageiro
                    {viagem._count.passageiros === 1 ? '' : 's'}
                  </p>
                </div>
                <EtiquetaSituacao situacao={viagem.situacao} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
