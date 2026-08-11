import Link from 'next/link';
import { sair } from '@/app/acoes/autenticacao';
import type { UsuarioLogado } from '@/lib/autorizacao';

type Atalho = { href: string; texto: string };

export function Cabecalho({ usuario, atalhos }: { usuario: UsuarioLogado; atalhos: Atalho[] }) {
  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href={atalhos[0]?.href ?? '/'} className="text-lg font-bold">
          Embarque
        </Link>

        <div className="flex items-center gap-4">
          <Link href="/conta" className="text-sm text-gray-600 underline hover:text-gray-900">
            <span className="hidden sm:inline">
              {usuario.nome} · {usuario.perfil === 'ADM' ? 'Administrador' : 'Motorista'}
            </span>
            <span className="sm:hidden">Minha conta</span>
          </Link>
          <form action={sair}>
            <button type="submit" className="text-sm text-gray-600 underline hover:text-gray-900">
              Sair
            </button>
          </form>
        </div>
      </div>

      {atalhos.length > 1 && (
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 pb-2">
          {atalhos.map((atalho) => (
            <Link
              key={atalho.href}
              href={atalho.href}
              className="whitespace-nowrap rounded-lg px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100"
            >
              {atalho.texto}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}
