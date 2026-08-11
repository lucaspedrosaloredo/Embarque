import Link from 'next/link';
import { SituacaoViagem } from '@/generated/prisma/enums';
import { exigirAdm } from '@/lib/autorizacao';
import { prisma } from '@/lib/prisma';
import { formatarDataHora } from '@/lib/formato';

export const dynamic = 'force-dynamic';

export default async function Painel() {
  const usuario = await exigirAdm();

  const agora = new Date();
  const [proximas, totalVeiculos, totalMotoristas] = await Promise.all([
    prisma.viagem.findMany({
      where: { saidaEm: { gte: agora }, situacao: { not: SituacaoViagem.CANCELADA } },
      orderBy: { saidaEm: 'asc' },
      take: 5,
      include: {
        veiculo: true,
        motorista: { select: { nome: true } },
        _count: { select: { passageiros: true } },
      },
    }),
    prisma.veiculo.count({ where: { ativo: true } }),
    prisma.usuario.count({ where: { perfil: 'MOTORISTA', ativo: true } }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Olá, {usuario.nome.split(' ')[0]}</h1>
        <p className="text-gray-600">Aqui está o resumo da operação.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Cartao numero={proximas.length} rotulo="próximas viagens" />
        <Cartao numero={totalVeiculos} rotulo="veículos ativos" />
        <Cartao numero={totalMotoristas} rotulo="motoristas" />
      </div>

      <section className="rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-200 p-4">
          <h2 className="font-semibold">Próximas viagens</h2>
          <Link href="/viagens" className="text-sm underline">
            Ver todas
          </Link>
        </div>

        {proximas.length === 0 ? (
          <p className="p-4 text-sm text-gray-600">
            Nenhuma viagem programada.{' '}
            <Link href="/viagens/nova" className="underline">
              Cadastrar a primeira
            </Link>
            .
          </p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {proximas.map((viagem) => (
              <li key={viagem.id}>
                <Link href={`/viagens/${viagem.id}`} className="block p-4 hover:bg-gray-50">
                  <p className="font-medium">{formatarDataHora(viagem.saidaEm)}</p>
                  <p className="text-sm text-gray-600">
                    {viagem.veiculo.nome} · {viagem.motorista.nome} ·{' '}
                    {viagem._count.passageiros} passageiro
                    {viagem._count.passageiros === 1 ? '' : 's'}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Cartao({ numero, rotulo }: { numero: number; rotulo: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <p className="text-2xl font-bold">{numero}</p>
      <p className="text-sm text-gray-600">{rotulo}</p>
    </div>
  );
}
