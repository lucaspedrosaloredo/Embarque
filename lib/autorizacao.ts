import { redirect } from 'next/navigation';
import { Perfil } from '@/generated/prisma/enums';
import { prisma } from './prisma';
import { lerSessao } from './sessao';

// Este arquivo é a checagem que VALE. Esconder um botão na tela é conveniência
// visual; quem autoriza de fato é o servidor, e é aqui que isso acontece.
//
// Repare que os dados do usuário são lidos do banco a cada requisição, e não do
// cookie. Custa uma consulta, e em troca desativar uma conta ou trocar o perfil
// de alguém tem efeito imediato, sem esperar o bilhete de sessão expirar.

export type UsuarioLogado = {
  id: string;
  nome: string;
  email: string;
  perfil: Perfil;
};

export async function usuarioAtual(): Promise<UsuarioLogado | null> {
  const usuarioId = await lerSessao();
  if (!usuarioId) return null;

  const usuario = await prisma.usuario.findUnique({
    where: { id: usuarioId },
    select: { id: true, nome: true, email: true, perfil: true, ativo: true },
  });

  if (!usuario || !usuario.ativo) return null;

  return {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    perfil: usuario.perfil,
  };
}

/** Use em toda página interna. Quem não está logado vai parar no login. */
export async function exigirUsuario(): Promise<UsuarioLogado> {
  const usuario = await usuarioAtual();
  if (!usuario) redirect('/login');
  return usuario;
}

/** Use em tudo que só o escritório pode fazer. */
export async function exigirAdm(): Promise<UsuarioLogado> {
  const usuario = await exigirUsuario();
  if (usuario.perfil !== Perfil.ADM) redirect('/motorista');
  return usuario;
}

/** Para onde cada perfil vai depois de entrar. */
export function telaInicialDoPerfil(perfil: Perfil): string {
  return perfil === Perfil.ADM ? '/painel' : '/motorista';
}
