'use client';

import { useActionState } from 'react';
import { instalar } from '@/app/acoes/autenticacao';
import { Aviso, BotaoEnviar, Campo } from '@/app/componentes/formulario';

export default function FormularioInstalacao() {
  const [estado, acao] = useActionState(instalar, { erro: null });

  return (
    <form action={acao} className="flex flex-col gap-4">
      <Campo
        etiqueta="Senha de instalação"
        nome="token"
        tipo="password"
        required
        autoFocus
        placeholder="valor da variável SETUP_TOKEN"
      />

      <hr className="border-gray-200" />

      <Campo etiqueta="Seu nome" nome="nome" required autoComplete="name" />
      <Campo etiqueta="Seu e-mail" nome="email" tipo="email" required autoComplete="username" />
      <Campo
        etiqueta="Sua senha"
        nome="senha"
        tipo="password"
        required
        minLength={8}
        autoComplete="new-password"
      />

      {estado.erro && <Aviso>{estado.erro}</Aviso>}

      <BotaoEnviar>Criar administrador</BotaoEnviar>
    </form>
  );
}
