import { Cabecalho } from '@/app/componentes/cabecalho';
import { exigirAdm } from '@/lib/autorizacao';

// Este layout envolve TODAS as telas do escritório. A checagem fica aqui, no
// servidor, então nenhuma página abaixo dele abre para quem não é ADM — nem
// digitando o endereço na mão.
export default async function LayoutAdm({ children }: LayoutProps<'/'>) {
  const usuario = await exigirAdm();

  return (
    <>
      <Cabecalho
        usuario={usuario}
        atalhos={[
          { href: '/painel', texto: 'Início' },
          { href: '/viagens', texto: 'Viagens' },
          { href: '/veiculos', texto: 'Veículos' },
          { href: '/pontos', texto: 'Pontos de embarque' },
          { href: '/usuarios', texto: 'Usuários' },
          { href: '/historico', texto: 'Histórico' },
        ]}
      />
      <div className="mx-auto w-full max-w-5xl flex-1 p-4">{children}</div>
    </>
  );
}
