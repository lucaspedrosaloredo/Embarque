import { redirect } from 'next/navigation';
import { telaInicialDoPerfil, usuarioAtual } from '@/lib/autorizacao';

export const dynamic = 'force-dynamic';

// A raiz do site não tem tela própria: ela só encaminha cada um para o seu
// lugar. Quem não está logado vai para o login; o ADM cai no painel e o
// motorista, direto na lista de viagens dele.
export default async function Raiz() {
  const usuario = await usuarioAtual();

  if (!usuario) redirect('/login');
  redirect(telaInicialDoPerfil(usuario.perfil));
}
