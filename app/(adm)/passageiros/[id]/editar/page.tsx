import Link from 'next/link';
import { notFound } from 'next/navigation';
import { editarPassageiro } from '@/app/acoes/edicoes';
import { Campo, Selecao } from '@/app/componentes/formulario';
import { FormularioAcao } from '@/app/componentes/formulario-acao';
import { exigirAdm } from '@/lib/autorizacao';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function EditarPassageiro({
  params,
}: PageProps<'/passageiros/[id]/editar'>) {
  await exigirAdm();
  const { id } = await params;

  const [passageiro, pontos] = await Promise.all([
    prisma.passageiroViagem.findUnique({ where: { id } }),
    prisma.pontoEmbarque.findMany({
      where: { ativo: true },
      orderBy: [{ ordem: 'asc' }, { nome: 'asc' }],
    }),
  ]);

  if (!passageiro) notFound();

  // O valor é guardado em centavos; na tela mostramos como a pessoa digitou.
  const valorEmReais =
    passageiro.valorCentavos === null
      ? ''
      : (passageiro.valorCentavos / 100).toFixed(2).replace('.', ',');

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href={`/viagens/${passageiro.viagemId}`} className="text-sm text-gray-600 underline">
          ← Voltar para a viagem
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Editar passageiro</h1>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <FormularioAcao acao={editarPassageiro} textoBotao="Salvar alterações">
          <input type="hidden" name="id" value={passageiro.id} />

          <Campo etiqueta="Nome" nome="nome" required defaultValue={passageiro.nome} />
          <Campo
            etiqueta="Documento (opcional)"
            nome="documento"
            defaultValue={passageiro.documento ?? ''}
          />
          <Selecao
            etiqueta="Ponto de embarque"
            nome="pontoEmbarqueId"
            defaultValue={passageiro.pontoEmbarqueId ?? ''}
          >
            <option value="">Sem ponto definido</option>
            {pontos.map((ponto) => (
              <option key={ponto.id} value={ponto.id}>
                {ponto.nome}
              </option>
            ))}
          </Selecao>
          <Campo
            etiqueta="Valor (opcional)"
            nome="valor"
            inputMode="decimal"
            defaultValue={valorEmReais}
          />
        </FormularioAcao>
      </section>
    </div>
  );
}
