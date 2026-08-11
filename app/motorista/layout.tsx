import { Cabecalho } from '@/app/componentes/cabecalho';
import { exigirUsuario } from '@/lib/autorizacao';

// A área do motorista exige apenas estar logado — o ADM também pode abrir, o
// que ajuda a conferir o que o motorista está vendo. A restrição que importa
// (ver só as próprias viagens) é aplicada nas consultas ao banco, em cada
// página, e não aqui.
export default async function LayoutMotorista({ children }: LayoutProps<'/'>) {
  const usuario = await exigirUsuario();

  return (
    <>
      <Cabecalho usuario={usuario} atalhos={[{ href: '/motorista', texto: 'Minhas viagens' }]} />
      <div className="mx-auto w-full max-w-2xl flex-1 p-4">{children}</div>
    </>
  );
}
