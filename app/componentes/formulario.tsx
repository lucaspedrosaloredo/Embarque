'use client';

import { useFormStatus } from 'react-dom';

// Peças de tela reaproveitadas em todos os formulários. Ficam num lugar só para
// o visual não sair diferente em cada página.

export function Campo({
  etiqueta,
  nome,
  tipo = 'text',
  ...resto
}: {
  etiqueta: string;
  nome: string;
  tipo?: string;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-gray-700">{etiqueta}</span>
      <input
        name={nome}
        type={tipo}
        className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900"
        {...resto}
      />
    </label>
  );
}

export function Selecao({
  etiqueta,
  nome,
  children,
  ...resto
}: {
  etiqueta: string;
  nome: string;
  children: React.ReactNode;
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-gray-700">{etiqueta}</span>
      <select
        name={nome}
        className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base outline-none focus:border-gray-900 focus:ring-1 focus:ring-gray-900"
        {...resto}
      >
        {children}
      </select>
    </label>
  );
}

/**
 * Botão que se desabilita sozinho enquanto o servidor responde, evitando que a
 * pessoa clique duas vezes e cadastre a mesma coisa em duplicidade.
 */
export function BotaoEnviar({
  children,
  variante = 'principal',
}: {
  children: React.ReactNode;
  variante?: 'principal' | 'perigo';
}) {
  const { pending } = useFormStatus();

  const cores =
    variante === 'perigo'
      ? 'bg-red-600 hover:bg-red-700'
      : 'bg-gray-900 hover:bg-gray-800';

  return (
    <button
      type="submit"
      disabled={pending}
      className={`rounded-lg px-4 py-2.5 font-medium text-white transition disabled:opacity-50 ${cores}`}
    >
      {pending ? 'Aguarde…' : children}
    </button>
  );
}

export function Aviso({ children, tipo = 'erro' }: { children: React.ReactNode; tipo?: 'erro' | 'ok' }) {
  const cores =
    tipo === 'erro' ? 'bg-red-50 text-red-800 border-red-200' : 'bg-green-50 text-green-900 border-green-200';

  return (
    <p role="alert" className={`rounded-lg border px-3 py-2.5 text-sm ${cores}`}>
      {children}
    </p>
  );
}
