'use client';

import { useActionState } from 'react';
import { entrar } from '@/app/acoes/autenticacao';
import { Aviso, BotaoEnviar, Campo } from '@/app/componentes/formulario';

export default function FormularioLogin() {
  const [estado, acao] = useActionState(entrar, { erro: null });

  return (
    <form action={acao} className="flex flex-col gap-4">
      <Campo
        etiqueta="E-mail"
        nome="email"
        tipo="email"
        autoComplete="username"
        required
        autoFocus
      />
      <Campo
        etiqueta="Senha"
        nome="senha"
        tipo="password"
        autoComplete="current-password"
        required
      />

      {estado.erro && <Aviso>{estado.erro}</Aviso>}

      <BotaoEnviar>Entrar</BotaoEnviar>
    </form>
  );
}
