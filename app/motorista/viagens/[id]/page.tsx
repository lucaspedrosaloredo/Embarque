import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Perfil } from '@/generated/prisma/enums';
import { exigirUsuario } from '@/lib/autorizacao';
import { prisma } from '@/lib/prisma';
import { formatarDataHora, formatarDinheiro } from '@/lib/formato';
import { LinhaPassageiro } from './linha-passageiro';

export const dynamic = 'force-dynamic';

export default async function ListaDeEmbarque({
  params,
}: PageProps<'/motorista/viagens/[id]'>) {
  const usuario = await exigirUsuario();
  const { id } = await params;

  const viagem = await prisma.viagem.findUnique({
    where: { id },
    include: {
      veiculo: { select: { nome: true, placa: true } },
      passageiros: {
        orderBy: [{ pontoEmbarque: { ordem: 'asc' } }, { nome: 'asc' }],
        include: { pontoEmbarque: { select: { id: true, nome: true, ordem: true } } },
      },
    },
  });

  if (!viagem) notFound();

  // A regra que importa: um motorista só abre a viagem dele. Se tentar o
  // endereço de outra, o servidor responde "não encontrada" — nem confirma que
  // aquela viagem existe.
  const ehDono = viagem.motoristaId === usuario.id;
  if (usuario.perfil !== Perfil.ADM && !ehDono) notFound();

  const embarcados = viagem.passageiros.filter((p) => p.embarcou).length;
  const devendo = viagem.passageiros.filter((p) => p.situacaoPagamento === 'PENDENTE');
  const recebido = viagem.passageiros
    .filter((p) => p.situacaoPagamento === 'PAGO')
    .reduce((soma, p) => soma + (p.valorCentavos ?? 0), 0);

  // Agrupa por ponto de embarque: o motorista para num ponto por vez, e quer
  // ver só quem sobe ali.
  const grupos = new Map<string, { nome: string; passageiros: typeof viagem.passageiros }>();

  for (const passageiro of viagem.passageiros) {
    const chave = passageiro.pontoEmbarque?.id ?? 'sem-ponto';
    const nome = passageiro.pontoEmbarque?.nome ?? 'Sem ponto definido';

    if (!grupos.has(chave)) grupos.set(chave, { nome, passageiros: [] });
    grupos.get(chave)!.passageiros.push(passageiro);
  }

  return (
    <div className="flex flex-col gap-5">
      <div>
        <Link href="/motorista" className="text-sm text-gray-600 underline">
          ← Minhas viagens
        </Link>
        <h1 className="mt-2 text-2xl font-bold">{formatarDataHora(viagem.saidaEm)}</h1>
        <p className="text-gray-600">
          {viagem.veiculo.nome} · {viagem.veiculo.placa}
        </p>
      </div>

      <div className="sticky top-0 z-10 -mx-4 flex gap-3 border-b border-gray-200 bg-gray-50/95 px-4 py-3 backdrop-blur">
        <Resumo valor={`${embarcados}/${viagem.passageiros.length}`} rotulo="embarcaram" />
        <Resumo valor={`${devendo.length}`} rotulo="devendo" destaque={devendo.length > 0} />
        <Resumo valor={formatarDinheiro(recebido)} rotulo="recebido" />
      </div>

      {viagem.passageiros.length === 0 ? (
        <p className="rounded-xl border border-gray-200 bg-white p-5 text-gray-600">
          Nenhum passageiro nesta viagem.
        </p>
      ) : (
        [...grupos.values()].map((grupo) => (
          <section key={grupo.nome} className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold tracking-wide text-gray-500 uppercase">
              {grupo.nome} ({grupo.passageiros.length})
            </h2>

            <ul className="flex flex-col gap-2">
              {grupo.passageiros.map((passageiro) => (
                <LinhaPassageiro
                  key={passageiro.id}
                  id={passageiro.id}
                  nome={passageiro.nome}
                  documento={passageiro.documento}
                  embarcou={passageiro.embarcou}
                  pago={passageiro.situacaoPagamento === 'PAGO'}
                  valorFormatado={formatarDinheiro(passageiro.valorCentavos)}
                />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

function Resumo({
  valor,
  rotulo,
  destaque = false,
}: {
  valor: string;
  rotulo: string;
  destaque?: boolean;
}) {
  return (
    <div className="flex-1">
      <p className={`text-lg font-bold ${destaque ? 'text-red-700' : ''}`}>{valor}</p>
      <p className="text-xs text-gray-600">{rotulo}</p>
    </div>
  );
}
