'use client';

import { useActionState } from 'react';
import { Aviso, BotaoEnviar } from './formulario';

type Estado = { erro: string | null; ok?: string };

/**
 * Casca comum de todos os formulários de cadastro: cuida do envio, mostra o
 * erro ou a confirmação e desabilita o botão enquanto o servidor responde.
 * Os campos vêm de fora, como children, para cada tela montar os seus.
 */
export function FormularioAcao({
  acao,
  children,
  textoBotao = 'Salvar',
}: {
  acao: (estado: Estado, formulario: FormData) => Promise<Estado>;
  children: React.ReactNode;
  textoBotao?: string;
}) {
  const [estado, enviar] = useActionState(acao, { erro: null });

  return (
    <form action={enviar} className="flex flex-col gap-4">
      {children}
      {estado.erro && <Aviso>{estado.erro}</Aviso>}
      {estado.ok && <Aviso tipo="ok">{estado.ok}</Aviso>}
      <BotaoEnviar>{textoBotao}</BotaoEnviar>
    </form>
  );
}
