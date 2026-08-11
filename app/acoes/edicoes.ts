'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { exigirAdm, exigirUsuario } from '@/lib/autorizacao';
import { prisma } from '@/lib/prisma';
import { paraCentavos } from '@/lib/formato';
import { conferirSenha, gerarHashSenha } from '@/lib/senha';

export type EstadoFormulario = { erro: string | null; ok?: string };

const dadosViagem = z.object({
  id: z.string().min(1),
  saidaEm: z.string().min(1, 'Informe a data e a hora da saída.'),
  veiculoId: z.string().min(1, 'Escolha o veículo.'),
  motoristaId: z.string().min(1, 'Escolha o motorista.'),
  observacao: z.string().trim().max(500).optional(),
});

export async function editarViagem(
  _anterior: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  await exigirAdm();

  const dados = dadosViagem.safeParse({
    id: formulario.get('id'),
    saidaEm: formulario.get('saidaEm'),
    veiculoId: formulario.get('veiculoId'),
    motoristaId: formulario.get('motoristaId'),
    observacao: formulario.get('observacao') ?? undefined,
  });

  if (!dados.success) return { erro: dados.error.issues[0]?.message ?? 'Dados inválidos.' };

  const saida = new Date(dados.data.saidaEm);
  if (Number.isNaN(saida.getTime())) return { erro: 'Data ou hora inválida.' };

  await prisma.viagem.update({
    where: { id: dados.data.id },
    data: {
      saidaEm: saida,
      veiculoId: dados.data.veiculoId,
      motoristaId: dados.data.motoristaId,
      observacao: dados.data.observacao || null,
    },
  });

  revalidatePath('/viagens');
  redirect(`/viagens/${dados.data.id}`);
}

const dadosPassageiro = z.object({
  id: z.string().min(1),
  nome: z.string().trim().min(2, 'Informe o nome do passageiro.'),
  documento: z.string().trim().max(30).optional(),
  pontoEmbarqueId: z.string().optional(),
  valor: z.string().optional(),
});

export async function editarPassageiro(
  _anterior: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  await exigirAdm();

  const dados = dadosPassageiro.safeParse({
    id: formulario.get('id'),
    nome: formulario.get('nome'),
    documento: formulario.get('documento') ?? undefined,
    pontoEmbarqueId: formulario.get('pontoEmbarqueId') ?? undefined,
    valor: formulario.get('valor') ?? undefined,
  });

  if (!dados.success) return { erro: dados.error.issues[0]?.message ?? 'Dados inválidos.' };

  const passageiro = await prisma.passageiroViagem.update({
    where: { id: dados.data.id },
    data: {
      nome: dados.data.nome,
      documento: dados.data.documento || null,
      pontoEmbarqueId: dados.data.pontoEmbarqueId || null,
      valorCentavos: dados.data.valor ? paraCentavos(dados.data.valor) : null,
    },
  });

  revalidatePath(`/viagens/${passageiro.viagemId}`);
  redirect(`/viagens/${passageiro.viagemId}`);
}

const dadosSenha = z
  .object({
    atual: z.string().min(1, 'Digite sua senha atual.'),
    nova: z.string().min(8, 'A nova senha deve ter ao menos 8 caracteres.'),
    confirmacao: z.string().min(1, 'Repita a nova senha.'),
  })
  .refine((d) => d.nova === d.confirmacao, {
    message: 'A confirmação não confere com a nova senha.',
  });

/**
 * Troca a própria senha. Vale para os dois perfis — o motorista precisa poder
 * trocar a senha que o escritório criou para ele, sem depender de ninguém.
 */
export async function trocarSenha(
  _anterior: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  const usuario = await exigirUsuario();

  const dados = dadosSenha.safeParse({
    atual: formulario.get('atual'),
    nova: formulario.get('nova'),
    confirmacao: formulario.get('confirmacao'),
  });

  if (!dados.success) return { erro: dados.error.issues[0]?.message ?? 'Dados inválidos.' };

  const registro = await prisma.usuario.findUnique({ where: { id: usuario.id } });
  if (!registro) return { erro: 'Usuário não encontrado.' };

  // Confere a senha atual antes de trocar: senão, quem pegasse o celular
  // destravado do motorista trocaria a senha dele e o trancaria para fora.
  const confere = await conferirSenha(dados.data.atual, registro.senhaHash);
  if (!confere) return { erro: 'A senha atual está incorreta.' };

  await prisma.usuario.update({
    where: { id: usuario.id },
    data: { senhaHash: await gerarHashSenha(dados.data.nova) },
  });

  return { erro: null, ok: 'Senha trocada.' };
}
