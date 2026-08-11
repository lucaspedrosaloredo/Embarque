import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SituacaoViagem } from '@/generated/prisma/enums';
import {
  adicionarPassageiro,
  mudarSituacaoViagem,
  removerPassageiro,
} from '@/app/acoes/viagens';
import { Campo, Selecao } from '@/app/componentes/formulario';
import { FormularioAcao } from '@/app/componentes/formulario-acao';
import { EtiquetaSituacao } from '@/app/componentes/etiqueta-situacao';
import { exigirAdm } from '@/lib/autorizacao';
import { prisma } from '@/lib/prisma';
import { formatarDataHora, formatarDinheiro, formatarHora } from '@/lib/formato';

export const dynamic = 'force-dynamic';

export default async function DetalheViagem({ params }: PageProps<'/viagens/[id]'>) {
  await exigirAdm();

  // No Next.js 16 os parâmetros da rota chegam como promessa.
  const { id } = await params;

  const [viagem, pontos] = await Promise.all([
    prisma.viagem.findUnique({
      where: { id },
      include: {
        veiculo: true,
        motorista: { select: { nome: true } },
        passageiros: {
          orderBy: [{ pontoEmbarque: { ordem: 'asc' } }, { nome: 'asc' }],
          include: {
            pontoEmbarque: { select: { nome: true } },
            embarcadoPor: { select: { nome: true } },
            pagamentoMarcadoPor: { select: { nome: true } },
          },
        },
      },
    }),
    prisma.pontoEmbarque.findMany({
      where: { ativo: true },
      orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
    }),
  ]);

  if (!viagem) notFound();

  const embarcados = viagem.passageiros.filter((p) => p.embarcou).length;
  const pendentes = viagem.passageiros.filter((p) => p.situacaoPagamento === 'PENDENTE');
  const recebido = viagem.passageiros
    .filter((p) => p.situacaoPagamento === 'PAGO')
    .reduce((soma, p) => soma + (p.valorCentavos ?? 0), 0);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/viagens" className="text-sm text-gray-600 underline">
          ← Voltar para viagens
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">{formatarDataHora(viagem.saidaEm)}</h1>
          <EtiquetaSituacao situacao={viagem.situacao} />
        </div>
        <p className="mt-1 text-gray-600">
          {viagem.veiculo.nome} ({viagem.veiculo.capacidade} lugares) · Motorista:{' '}
          {viagem.motorista.nome}
        </p>
        {viagem.observacao && <p className="mt-1 text-gray-600">{viagem.observacao}</p>}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Cartao numero={`${viagem.passageiros.length}`} rotulo="passageiros" />
        <Cartao numero={`${embarcados}`} rotulo="embarcaram" />
        <Cartao numero={`${pendentes.length}`} rotulo="devendo" />
        <Cartao numero={formatarDinheiro(recebido)} rotulo="recebido" />
      </div>

      <div className="flex flex-wrap gap-2">
        <Link
          href={`/viagens/${viagem.id}/editar`}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm hover:bg-gray-50"
        >
          Editar viagem
        </Link>
        <Link
          href={`/viagens/${viagem.id}/imprimir`}
          className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm hover:bg-gray-50"
        >
          Imprimir lista
        </Link>

        {(
          [
            ['EM_ANDAMENTO', 'Iniciar viagem'],
            ['CONCLUIDA', 'Concluir'],
            ['CANCELADA', 'Cancelar'],
            ['PLANEJADA', 'Voltar para planejada'],
          ] as const
        )
          .filter(([situacao]) => situacao !== viagem.situacao)
          .map(([situacao, texto]) => (
            <form
              key={situacao}
              action={mudarSituacaoViagem.bind(null, viagem.id, situacao as SituacaoViagem)}
            >
              <button
                type="submit"
                className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm hover:bg-gray-50"
              >
                {texto}
              </button>
            </form>
          ))}
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="mb-4 font-semibold">Adicionar passageiro</h2>
        <FormularioAcao acao={adicionarPassageiro} textoBotao="Adicionar">
          <input type="hidden" name="viagemId" value={viagem.id} />
          <Campo etiqueta="Nome" nome="nome" required />
          <Campo etiqueta="Documento (opcional)" nome="documento" placeholder="CPF ou RG" />
          <Selecao etiqueta="Ponto de embarque" nome="pontoEmbarqueId" defaultValue="">
            <option value="">Sem ponto definido</option>
            {pontos.map((ponto) => (
              <option key={ponto.id} value={ponto.id}>
                {ponto.nome}
              </option>
            ))}
          </Selecao>
          <Campo etiqueta="Valor (opcional)" nome="valor" placeholder="45,00" inputMode="decimal" />
        </FormularioAcao>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white">
        <h2 className="border-b border-gray-200 p-4 font-semibold">
          Lista de passageiros ({viagem.passageiros.length})
        </h2>

        {viagem.passageiros.length === 0 ? (
          <p className="p-4 text-sm text-gray-600">
            Nenhum passageiro na lista. Adicione acima.
          </p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {viagem.passageiros.map((passageiro) => (
              <li key={passageiro.id} className="flex items-start justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="font-medium">{passageiro.nome}</p>
                  <p className="text-sm text-gray-600">
                    {passageiro.pontoEmbarque?.nome ?? 'Sem ponto'}
                    {passageiro.documento && ` · ${passageiro.documento}`}
                    {passageiro.valorCentavos !== null &&
                      ` · ${formatarDinheiro(passageiro.valorCentavos)}`}
                  </p>

                  <p className="mt-1 text-sm">
                    {passageiro.embarcou ? (
                      <span className="text-green-700">
                        Embarcou às {passageiro.embarcadoEm && formatarHora(passageiro.embarcadoEm)}
                        {passageiro.embarcadoPor && ` (marcado por ${passageiro.embarcadoPor.nome})`}
                      </span>
                    ) : (
                      <span className="text-gray-500">Não embarcou</span>
                    )}
                  </p>

                  <p className="text-sm">
                    {passageiro.situacaoPagamento === 'PAGO' ? (
                      <span className="text-green-700">
                        Pago
                        {passageiro.pagamentoMarcadoPor &&
                          ` — recebido por ${passageiro.pagamentoMarcadoPor.nome}`}
                        {passageiro.pagamentoMarcadoEm &&
                          ` às ${formatarHora(passageiro.pagamentoMarcadoEm)}`}
                      </span>
                    ) : (
                      <span className="font-medium text-red-700">Pagamento pendente</span>
                    )}
                  </p>
                </div>

                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <Link
                    href={`/passageiros/${passageiro.id}/editar`}
                    className="text-sm text-gray-600 underline"
                  >
                    Editar
                  </Link>
                  <form action={removerPassageiro.bind(null, passageiro.id)}>
                    <button type="submit" className="text-sm text-red-700 underline">
                      Remover
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Cartao({ numero, rotulo }: { numero: string; rotulo: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <p className="text-xl font-bold">{numero}</p>
      <p className="text-sm text-gray-600">{rotulo}</p>
    </div>
  );
}
