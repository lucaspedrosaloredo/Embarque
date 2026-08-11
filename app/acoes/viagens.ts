'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { Perfil, SituacaoViagem } from '@/generated/prisma/enums';
import { exigirAdm, exigirUsuario } from '@/lib/autorizacao';
import { prisma } from '@/lib/prisma';
import { paraCentavos } from '@/lib/formato';

export type EstadoFormulario = { erro: string | null; ok?: string };

const dadosViagem = z.object({
  saidaEm: z.string().min(1, 'Informe a data e a hora da saída.'),
  veiculoId: z.string().min(1, 'Escolha o veículo.'),
  motoristaId: z.string().min(1, 'Escolha o motorista.'),
  observacao: z.string().trim().max(500).optional(),
});

export async function criarViagem(
  _anterior: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  await exigirAdm();

  const dados = dadosViagem.safeParse({
    saidaEm: formulario.get('saidaEm'),
    veiculoId: formulario.get('veiculoId'),
    motoristaId: formulario.get('motoristaId'),
    observacao: formulario.get('observacao') ?? undefined,
  });

  if (!dados.success) return { erro: dados.error.issues[0]?.message ?? 'Dados inválidos.' };

  const saida = new Date(dados.data.saidaEm);
  if (Number.isNaN(saida.getTime())) return { erro: 'Data ou hora inválida.' };

  const viagem = await prisma.viagem.create({
    data: {
      saidaEm: saida,
      veiculoId: dados.data.veiculoId,
      motoristaId: dados.data.motoristaId,
      observacao: dados.data.observacao || null,
    },
  });

  revalidatePath('/viagens');
  redirect(`/viagens/${viagem.id}`);
}

export async function mudarSituacaoViagem(id: string, situacao: SituacaoViagem): Promise<void> {
  await exigirAdm();
  await prisma.viagem.update({ where: { id }, data: { situacao } });
  revalidatePath(`/viagens/${id}`);
  revalidatePath('/viagens');
}

const dadosPassageiro = z.object({
  viagemId: z.string().min(1),
  nome: z.string().trim().min(2, 'Informe o nome do passageiro.'),
  documento: z.string().trim().max(30).optional(),
  pontoEmbarqueId: z.string().optional(),
  valor: z.string().optional(),
});

export async function adicionarPassageiro(
  _anterior: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  await exigirAdm();

  const dados = dadosPassageiro.safeParse({
    viagemId: formulario.get('viagemId'),
    nome: formulario.get('nome'),
    documento: formulario.get('documento') ?? undefined,
    pontoEmbarqueId: formulario.get('pontoEmbarqueId') ?? undefined,
    valor: formulario.get('valor') ?? undefined,
  });

  if (!dados.success) return { erro: dados.error.issues[0]?.message ?? 'Dados inválidos.' };

  const viagem = await prisma.viagem.findUnique({
    where: { id: dados.data.viagemId },
    include: { veiculo: true, _count: { select: { passageiros: true } } },
  });

  if (!viagem) return { erro: 'Viagem não encontrada.' };

  // Aviso de lotação: não bloqueia, porque na prática pode haver criança de
  // colo ou um lugar extra combinado. Mas o ADM precisa saber.
  const passaraDaCapacidade = viagem._count.passageiros + 1 > viagem.veiculo.capacidade;

  await prisma.passageiroViagem.create({
    data: {
      viagemId: dados.data.viagemId,
      nome: dados.data.nome,
      documento: dados.data.documento || null,
      pontoEmbarqueId: dados.data.pontoEmbarqueId || null,
      valorCentavos: dados.data.valor ? paraCentavos(dados.data.valor) : null,
    },
  });

  revalidatePath(`/viagens/${dados.data.viagemId}`);

  return {
    erro: null,
    ok: passaraDaCapacidade
      ? `Passageiro adicionado — atenção: passou da capacidade de ${viagem.veiculo.capacidade} lugares.`
      : 'Passageiro adicionado.',
  };
}

export async function removerPassageiro(id: string): Promise<void> {
  await exigirAdm();

  const passageiro = await prisma.passageiroViagem.delete({ where: { id } });
  revalidatePath(`/viagens/${passageiro.viagemId}`);
}

/**
 * Marca ou desmarca o embarque de um passageiro.
 *
 * Quem pode: o ADM, ou o motorista responsável por aquela viagem. Um motorista
 * não consegue mexer na lista de outro nem mandando o id na mão — a checagem
 * acontece aqui, no servidor.
 */
export async function alternarEmbarque(passageiroId: string, embarcou: boolean): Promise<void> {
  const usuario = await exigirUsuario();

  const passageiro = await prisma.passageiroViagem.findUnique({
    where: { id: passageiroId },
    include: { viagem: { select: { id: true, motoristaId: true } } },
  });

  if (!passageiro) return;

  const ehDono = passageiro.viagem.motoristaId === usuario.id;
  if (usuario.perfil !== Perfil.ADM && !ehDono) return;

  await prisma.passageiroViagem.update({
    where: { id: passageiroId },
    data: {
      embarcou,
      // Guardamos quem marcou e quando. É o que substitui o risco na prancheta
      // e protege o motorista se houver dúvida depois.
      embarcadoEm: embarcou ? new Date() : null,
      embarcadoPorId: embarcou ? usuario.id : null,
    },
  });

  revalidatePath(`/motorista/viagens/${passageiro.viagem.id}`);
  revalidatePath(`/viagens/${passageiro.viagem.id}`);
}

/**
 * Marca ou desmarca o pagamento.
 *
 * O motorista é quem cobra no embarque, então ele pode marcar "recebi" na
 * viagem dele. O ADM pode corrigir qualquer marcação.
 */
export async function alternarPagamento(passageiroId: string, pago: boolean): Promise<void> {
  const usuario = await exigirUsuario();

  const passageiro = await prisma.passageiroViagem.findUnique({
    where: { id: passageiroId },
    include: { viagem: { select: { id: true, motoristaId: true } } },
  });

  if (!passageiro) return;

  const ehDono = passageiro.viagem.motoristaId === usuario.id;
  if (usuario.perfil !== Perfil.ADM && !ehDono) return;

  await prisma.passageiroViagem.update({
    where: { id: passageiroId },
    data: {
      situacaoPagamento: pago ? 'PAGO' : 'PENDENTE',
      pagamentoMarcadoEm: pago ? new Date() : null,
      pagamentoMarcadoPorId: pago ? usuario.id : null,
    },
  });

  revalidatePath(`/motorista/viagens/${passageiro.viagem.id}`);
  revalidatePath(`/viagens/${passageiro.viagem.id}`);
}
