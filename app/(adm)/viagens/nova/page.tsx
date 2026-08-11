import Link from 'next/link';
import { criarViagem } from '@/app/acoes/viagens';
import { Campo, Selecao } from '@/app/componentes/formulario';
import { FormularioAcao } from '@/app/componentes/formulario-acao';
import { exigirAdm } from '@/lib/autorizacao';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export default async function NovaViagem() {
  await exigirAdm();

  const [veiculos, motoristas] = await Promise.all([
    prisma.veiculo.findMany({ where: { ativo: true }, orderBy: { nome: 'asc' } }),
    prisma.usuario.findMany({
      where: { ativo: true, perfil: 'MOTORISTA' },
      orderBy: { nome: 'asc' },
      select: { id: true, nome: true },
    }),
  ]);

  const faltaCadastro = veiculos.length === 0 || motoristas.length === 0;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Nova viagem</h1>

      {faltaCadastro ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-amber-900">
          <p className="font-medium">Antes de criar uma viagem você precisa cadastrar:</p>
          <ul className="mt-2 list-inside list-disc text-sm">
            {veiculos.length === 0 && (
              <li>
                <Link href="/veiculos" className="underline">
                  ao menos um veículo
                </Link>
              </li>
            )}
            {motoristas.length === 0 && (
              <li>
                <Link href="/usuarios" className="underline">
                  ao menos um motorista
                </Link>
              </li>
            )}
          </ul>
        </div>
      ) : (
        <section className="rounded-xl border border-gray-200 bg-white p-5">
          <FormularioAcao acao={criarViagem} textoBotao="Criar viagem">
            <Campo
              etiqueta="Data e hora da saída"
              nome="saidaEm"
              tipo="datetime-local"
              required
            />

            <Selecao etiqueta="Veículo" nome="veiculoId" required>
              {veiculos.map((veiculo) => (
                <option key={veiculo.id} value={veiculo.id}>
                  {veiculo.nome} — {veiculo.placa} ({veiculo.capacidade} lugares)
                </option>
              ))}
            </Selecao>

            <Selecao etiqueta="Motorista responsável" nome="motoristaId" required>
              {motoristas.map((motorista) => (
                <option key={motorista.id} value={motorista.id}>
                  {motorista.nome}
                </option>
              ))}
            </Selecao>

            <Campo
              etiqueta="Observação (opcional)"
              nome="observacao"
              placeholder="Ex.: destino, grupo, combinado especial"
            />
          </FormularioAcao>
        </section>
      )}
    </div>
  );
}
