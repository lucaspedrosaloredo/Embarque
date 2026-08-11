import Link from 'next/link';
import { Perfil, SituacaoViagem } from '@/generated/prisma/enums';
import { exigirUsuario } from '@/lib/autorizacao';
import { prisma } from '@/lib/prisma';
import { formatarDataHora } from '@/lib/formato';

export const dynamic = 'force-dynamic';

export default async function MinhasViagens() {
  const usuario = await exigirUsuario();

  // AQUI está a regra "cada motorista vê só as viagens dele": o filtro entra na
  // consulta ao banco. Não é a tela que esconde — os dados dos outros nem
  // chegam a sair do servidor. O ADM, por ser quem confere a operação, vê tudo.
  const filtroDeMotorista =
    usuario.perfil === Perfil.ADM ? {} : { motoristaId: usuario.id };

  const ontem = new Date();
  ontem.setDate(ontem.getDate() - 1);

  const viagens = await prisma.viagem.findMany({
    where: {
      ...filtroDeMotorista,
      saidaEm: { gte: ontem },
      situacao: { not: SituacaoViagem.CANCELADA },
    },
    orderBy: { saidaEm: 'asc' },
    include: {
      veiculo: { select: { nome: true, placa: true } },
      _count: { select: { passageiros: true } },
    },
  });

  const embarcadosPorViagem = await Promise.all(
    viagens.map((viagem) =>
      prisma.passageiroViagem.count({ where: { viagemId: viagem.id, embarcou: true } }),
    ),
  );

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold">Minhas viagens</h1>
        <p className="text-gray-600">Toque na viagem para abrir a lista de embarque.</p>
      </div>

      {viagens.length === 0 ? (
        <p className="rounded-xl border border-gray-200 bg-white p-5 text-gray-600">
          Você não tem nenhuma viagem programada.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {viagens.map((viagem, indice) => (
            <li key={viagem.id}>
              <Link
                href={`/motorista/viagens/${viagem.id}`}
                className="block rounded-xl border border-gray-200 bg-white p-5 active:bg-gray-50"
              >
                <p className="text-xl font-bold">{formatarDataHora(viagem.saidaEm)}</p>
                <p className="mt-1 text-gray-600">
                  {viagem.veiculo.nome} · {viagem.veiculo.placa}
                </p>
                <p className="mt-3 text-sm font-medium text-gray-900">
                  {embarcadosPorViagem[indice]} de {viagem._count.passageiros} embarcaram
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
