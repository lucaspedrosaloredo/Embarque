'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { Perfil } from '@/generated/prisma/enums';
import { prisma } from '@/lib/prisma';
import { conferirSenha, gerarHashSenha } from '@/lib/senha';
import { criarSessao, encerrarSessao } from '@/lib/sessao';
import { telaInicialDoPerfil } from '@/lib/autorizacao';

export type EstadoFormulario = { erro: string | null };

const dadosLogin = z.object({
  email: z.string().trim().toLowerCase().email('Informe um e-mail válido.'),
  senha: z.string().min(1, 'Digite sua senha.'),
});

export async function entrar(
  _estadoAnterior: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  const dados = dadosLogin.safeParse({
    email: formulario.get('email'),
    senha: formulario.get('senha'),
  });

  if (!dados.success) {
    return { erro: dados.error.issues[0]?.message ?? 'Dados inválidos.' };
  }

  const usuario = await prisma.usuario.findUnique({ where: { email: dados.data.email } });

  // A mesma mensagem para e-mail inexistente e senha errada, de propósito:
  // assim ninguém descobre quais e-mails estão cadastrados testando o login.
  const recusar = { erro: 'E-mail ou senha incorretos.' };

  if (!usuario) {
    // Gasta o mesmo tempo de uma conferência real, para que a demora da
    // resposta também não entregue se o e-mail existe.
    await gerarHashSenha(dados.data.senha);
    return recusar;
  }

  const senhaConfere = await conferirSenha(dados.data.senha, usuario.senhaHash);
  if (!senhaConfere || !usuario.ativo) return recusar;

  await criarSessao(usuario.id);
  redirect(telaInicialDoPerfil(usuario.perfil));
}

export async function sair(): Promise<void> {
  await encerrarSessao();
  redirect('/login');
}

const dadosInstalacao = z.object({
  token: z.string().min(1, 'Informe a senha de instalação.'),
  nome: z.string().trim().min(3, 'O nome deve ter ao menos 3 caracteres.'),
  email: z.string().trim().toLowerCase().email('Informe um e-mail válido.'),
  senha: z.string().min(8, 'A senha deve ter ao menos 8 caracteres.'),
});

/**
 * Cria o primeiro usuário ADM.
 *
 * Existe porque o dono do projeto não roda comandos no terminal: em vez de um
 * script, a instalação inicial é uma página protegida pela variável de
 * ambiente SETUP_TOKEN. Só funciona enquanto não houver nenhum ADM no sistema.
 */
export async function instalar(
  _estadoAnterior: EstadoFormulario,
  formulario: FormData,
): Promise<EstadoFormulario> {
  const dados = dadosInstalacao.safeParse({
    token: formulario.get('token'),
    nome: formulario.get('nome'),
    email: formulario.get('email'),
    senha: formulario.get('senha'),
  });

  if (!dados.success) {
    return { erro: dados.error.issues[0]?.message ?? 'Dados inválidos.' };
  }

  const tokenEsperado = process.env.SETUP_TOKEN;
  if (!tokenEsperado) {
    return { erro: 'A instalação está desligada: SETUP_TOKEN não foi configurada.' };
  }

  if (dados.data.token !== tokenEsperado) {
    return { erro: 'Senha de instalação incorreta.' };
  }

  const jaExisteAdm = await prisma.usuario.count({ where: { perfil: Perfil.ADM } });
  if (jaExisteAdm > 0) {
    return { erro: 'Já existe um administrador. Esta página não pode mais ser usada.' };
  }

  const emailEmUso = await prisma.usuario.findUnique({ where: { email: dados.data.email } });
  if (emailEmUso) {
    return { erro: 'Já existe um usuário com este e-mail.' };
  }

  const usuario = await prisma.usuario.create({
    data: {
      nome: dados.data.nome,
      email: dados.data.email,
      senhaHash: await gerarHashSenha(dados.data.senha),
      perfil: Perfil.ADM,
    },
  });

  await criarSessao(usuario.id);
  redirect('/painel');
}
