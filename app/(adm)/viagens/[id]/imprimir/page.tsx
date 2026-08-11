import { notFound } from 'next/navigation';
import { exigirAdm } from '@/lib/autorizacao';
import { prisma } from '@/lib/prisma';
import { formatarDataHora, formatarDinheiro } from '@/lib/formato';
import { BotaoImprimir } from './botao-imprimir';

export const dynamic = 'force-dynamic';

/**
 * Versão em papel da lista de embarque.
 *
 * Existe como plano B: se o celular do motorista descarregar ou quebrar, ele
 * ainda consegue trabalhar com a folha impressa — do jeito que a empresa faz
 * hoje. Por isso a folha tem quadradinhos para marcar à mão.
 */
export default async function ImprimirLista({ params }: PageProps<'/viagens/[id]/imprimir'>) {
  await exigirAdm();
  const { id } = await params;

  const viagem = await prisma.viagem.findUnique({
    where: { id },
    include: {
      veiculo: true,
      motorista: { select: { nome: true } },
      passageiros: {
        orderBy: [{ pontoEmbarque: { ordem: 'asc' } }, { nome: 'asc' }],
        include: { pontoEmbarque: { select: { nome: true } } },
      },
    },
  });

  if (!viagem) notFound();

  const devendo = viagem.passageiros.filter((p) => p.situacaoPagamento === 'PENDENTE').length;

  return (
    <div className="mx-auto max-w-3xl bg-white p-6 text-black print:p-0">
      {/* Some na impressão: serve só para disparar a caixa de imprimir. */}
      <div className="mb-6 flex gap-3 print:hidden">
        <BotaoImprimir />
      </div>

      <header className="border-b-2 border-black pb-3">
        <h1 className="text-xl font-bold">Lista de embarque</h1>
        <p className="mt-1">
          <strong>{formatarDataHora(viagem.saidaEm)}</strong> · {viagem.veiculo.nome} (
          {viagem.veiculo.placa}) · Motorista: {viagem.motorista.nome}
        </p>
        <p className="text-sm">
          {viagem.passageiros.length} passageiro{viagem.passageiros.length === 1 ? '' : 's'} ·{' '}
          {devendo} devendo
          {viagem.observacao ? ` · ${viagem.observacao}` : ''}
        </p>
      </header>

      <table className="mt-4 w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-black text-left">
            <th className="w-12 py-2">Ok</th>
            <th className="py-2">Nome</th>
            <th className="py-2">Documento</th>
            <th className="py-2">Ponto</th>
            <th className="py-2 text-right">Valor</th>
            <th className="w-20 py-2">Pago</th>
          </tr>
        </thead>
        <tbody>
          {viagem.passageiros.map((passageiro) => (
            <tr key={passageiro.id} className="border-b border-gray-300">
              <td className="py-2.5">
                <span className="inline-block size-5 border-2 border-black" />
              </td>
              <td className="py-2.5 font-medium">{passageiro.nome}</td>
              <td className="py-2.5">{passageiro.documento ?? '—'}</td>
              <td className="py-2.5">{passageiro.pontoEmbarque?.nome ?? '—'}</td>
              <td className="py-2.5 text-right">{formatarDinheiro(passageiro.valorCentavos)}</td>
              <td className="py-2.5">
                {passageiro.situacaoPagamento === 'PAGO' ? (
                  'Sim'
                ) : (
                  <span className="inline-block size-5 border-2 border-black" />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {viagem.passageiros.length === 0 && (
        <p className="mt-4 text-sm">Nenhum passageiro nesta viagem.</p>
      )}

      <footer className="mt-8 border-t border-gray-300 pt-3 text-xs">
        <p>Assinatura do motorista: ______________________________________</p>
        <p className="mt-4 text-gray-600">
          Emitido pelo Embarque. Se usar esta folha, lembre de passar as marcações para o
          sistema depois.
        </p>
      </footer>
    </div>
  );
}
