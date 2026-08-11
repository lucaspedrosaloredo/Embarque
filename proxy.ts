import { NextResponse, type NextRequest } from 'next/server';

// No Next.js 16 este arquivo se chama `proxy` (antes era `middleware`). Ele roda
// antes de qualquer página e serve como primeira barreira.
//
// Cuidado importante: aqui só olhamos se existe um cookie de sessão — não dá
// para confiar nisso como controle de acesso, porque não conferimos a
// assinatura nem o perfil. Isso é só para poupar a viagem até uma página que
// mandaria a pessoa de volta ao login de qualquer jeito. A checagem que vale
// está em `lib/autorizacao.ts`, rodando no servidor a cada página.

const ROTAS_PUBLICAS = ['/login', '/instalacao', '/diagnostico'];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (ROTAS_PUBLICAS.some((rota) => pathname.startsWith(rota))) {
    return NextResponse.next();
  }

  const temSessao = request.cookies.has('embarque_sessao');
  if (!temSessao) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Não roda em arquivos internos do Next nem em imagens.
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
};
