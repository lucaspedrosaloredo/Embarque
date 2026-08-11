import Link from 'next/link';
import { notFound } from 'next/navigation';
import { editarViagem } from '@/app/acoes/edicoes';
import { Campo, Selecao } from '@/app/componentes/formulario';
import { FormularioAcao } from '@/app/componentes/formulario-acao';
import { exigirAdm } from '@/lib/autorizacao';
import { prisma } from '@/lib/prisma';
import { paraCampoDataHora } from '@/lib/formato';

export const dynamic = 'force-dynamic';

export default async function EditarViagem({ params }: PageProps<'/viagens/[id]/editar'>) {
  await exigirAdm();
  const { id } = await params;

  const [viagem, veiculos, motoristas] = await Promise.all([
    prisma.viagem.findUnique({ where: { id } }),
    prisma.veiculo.findMany({ where: { ativo: true }, orderBy: { nome: 'asc' } }),
    prisma.usuario.findMany({
      where: { ativo: true, perfil: 'MOTORISTA' },
      orderBy: { nome: 'asc' },
      select: { id: true, nome: true },
    }),
  ]);

  if (!viagem) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href={`/viagens/${viagem.id}`} className="text-sm text-gray-600 underline">
          ← Voltar para a viagem
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Editar viagem</h1>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <FormularioAcao acao={editarViagem} textoBotao="Salvar alterações">
          <input type="hidden" name="id" value={viagem.id} />

          <Campo
            etiqueta="Data e hora da saída"
            nome="saidaEm"
            tipo="datetime-local"
            required
            defaultValue={paraCampoDataHora(viagem.saidaEm)}
          />

          <Selecao etiqueta="Veículo" nome="veiculoId" required defaultValue={viagem.veiculoId}>
            {veiculos.map((veiculo) => (
              <option key={veiculo.id} value={veiculo.id}>
                {veiculo.nome} — {veiculo.placa} ({veiculo.capacidade} lugares)
              </option>
            ))}
          </Selecao>

          <Selecao
            etiqueta="Motorista responsável"
            nome="motoristaId"
            required
            defaultValue={viagem.motoristaId}
          >
            {motoristas.map((motorista) => (
              <option key={motorista.id} value={motorista.id}>
                {motorista.nome}
              </option>
            ))}
          </Selecao>

          <Campo
            etiqueta="Observação (opcional)"
            nome="observacao"
            defaultValue={viagem.observacao ?? ''}
          />
        </FormularioAcao>
      </section>
    </div>
  );
}
