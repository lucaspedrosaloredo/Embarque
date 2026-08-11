'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { Perfil } from '@/generated/prisma/enums';
import { exigirAdm } from '@/lib/autorizacao';
import { prisma } from '@/lib/prisma';
import { gerarHashSenha } from '@/lib/senha';

export type EstadoFormulario = { erro: string | null; ok?: string };

// Toda ação começa chamando exigirAdm(). É essa linha que impede um motorista
// de cadastrar um veículo mandando uma requisição direto, sem passar pela tela.

const dadosVeiculo = z.object({
  nome: z.string().trim().min(2, 'Informe o nome do veículo.'),
  placa: z
    .string()
    .trim()
    .toUpperCase()
    .min(6, 'Informe a placa.')
    .max(10, 'Placa longa demais.'),
  capacidade: z.coerce.number().int().positive('A capacidade deve ser maior que zero.'),
});

export async function salvarVeiculo(
  _anterior: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  await exigirAdm();

  const dados = dadosVeiculo.safeParse({
    nome: formulario.get('nome'),
    placa: formulario.get('placa'),
    capacidade: formulario.get('capacidade'),
  });

  if (!dados.success) return { erro: dados.error.issues[0]?.message ?? 'Dados inválidos.' };

  const id = formulario.get('id');

  try {
    if (typeof id === 'string' && id) {
      await prisma.veiculo.update({ where: { id }, data: dados.data });
    } else {
      await prisma.veiculo.create({ data: dados.data });
    }
  } catch {
    return { erro: 'Já existe um veículo com esta placa.' };
  }

  revalidatePath('/veiculos');
  return { erro: null, ok: 'Veículo salvo.' };
}

export async function alternarVeiculo(id: string, ativo: boolean): Promise<void> {
  await exigirAdm();
  await prisma.veiculo.update({ where: { id }, data: { ativo } });
  revalidatePath('/veiculos');
}

const dadosPonto = z.object({
  nome: z.string().trim().min(2, 'Informe o nome do ponto.'),
  ordem: z.coerce.number().int().min(0).default(0),
});

export async function salvarPonto(
  _anterior: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  await exigirAdm();

  const dados = dadosPonto.safeParse({
    nome: formulario.get('nome'),
    ordem: formulario.get('ordem') || 0,
  });

  if (!dados.success) return { erro: dados.error.issues[0]?.message ?? 'Dados inválidos.' };

  const id = formulario.get('id');

  try {
    if (typeof id === 'string' && id) {
      await prisma.pontoEmbarque.update({ where: { id }, data: dados.data });
    } else {
      await prisma.pontoEmbarque.create({ data: dados.data });
    }
  } catch {
    return { erro: 'Já existe um ponto de embarque com este nome.' };
  }

  revalidatePath('/pontos');
  return { erro: null, ok: 'Ponto salvo.' };
}

export async function alternarPonto(id: string, ativo: boolean): Promise<void> {
  await exigirAdm();
  await prisma.pontoEmbarque.update({ where: { id }, data: { ativo } });
  revalidatePath('/pontos');
}

const dadosUsuario = z.object({
  nome: z.string().trim().min(3, 'Informe o nome completo.'),
  email: z.string().trim().toLowerCase().email('Informe um e-mail válido.'),
  perfil: z.enum([Perfil.ADM, Perfil.MOTORISTA]),
});

export async function salvarUsuario(
  _anterior: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  await exigirAdm();

  const dados = dadosUsuario.safeParse({
    nome: formulario.get('nome'),
    email: formulario.get('email'),
    perfil: formulario.get('perfil'),
  });

  if (!dados.success) return { erro: dados.error.issues[0]?.message ?? 'Dados inválidos.' };

  const id = formulario.get('id');
  const senha = String(formulario.get('senha') ?? '');
  const editando = typeof id === 'string' && id.length > 0;

  if (!editando && senha.length < 8) {
    return { erro: 'A senha deve ter ao menos 8 caracteres.' };
  }

  if (editando && senha.length > 0 && senha.length < 8) {
    return { erro: 'A nova senha deve ter ao menos 8 caracteres.' };
  }

  try {
    if (editando) {
      await prisma.usuario.update({
        where: { id },
        data: {
          ...dados.data,
          // Senha em branco significa "não quero trocar".
          ...(senha ? { senhaHash: await gerarHashSenha(senha) } : {}),
        },
      });
    } else {
      await prisma.usuario.create({
        data: { ...dados.data, senhaHash: await gerarHashSenha(senha) },
      });
    }
  } catch {
    return { erro: 'Já existe um usuário com este e-mail.' };
  }

  revalidatePath('/usuarios');
  return { erro: null, ok: 'Usuário salvo.' };
}

export async function alternarUsuario(id: string, ativo: boolean): Promise<void> {
  const adm = await exigirAdm();

  // Sem isso, o ADM conseguiria se desativar e ficar trancado para fora do
  // sistema, sem ninguém para reativá-lo.
  if (id === adm.id && !ativo) return;

  await prisma.usuario.update({ where: { id }, data: { ativo } });
  revalidatePath('/usuarios');
}
