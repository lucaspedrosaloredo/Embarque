import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';

// Quando alguém entra, gravamos um bilhete assinado num cookie. O navegador
// devolve esse bilhete a cada visita, e é assim que sabemos quem está usando.
// Como o bilhete é assinado com uma chave secreta, ninguém consegue forjar um.

const NOME_COOKIE = 'embarque_sessao';
const DURACAO_DIAS = 7;

function chaveDeAssinatura(): Uint8Array {
  const segredo = process.env.AUTH_SECRET;

  if (!segredo || segredo.length < 32) {
    throw new Error(
      'AUTH_SECRET ausente ou curta demais. Defina uma chave com pelo menos 32 caracteres nas variáveis de ambiente.',
    );
  }

  return new TextEncoder().encode(segredo);
}

export async function criarSessao(usuarioId: string): Promise<void> {
  const bilhete = await new SignJWT({ usuarioId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${DURACAO_DIAS}d`)
    .sign(chaveDeAssinatura());

  const armazem = await cookies();
  armazem.set(NOME_COOKIE, bilhete, {
    // httpOnly impede que JavaScript da página leia o cookie, o que protege
    // contra roubo de sessão caso algum script malicioso entre na tela.
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: DURACAO_DIAS * 24 * 60 * 60,
  });
}

/** Devolve o id de quem está logado, ou null se o bilhete não existe ou é inválido. */
export async function lerSessao(): Promise<string | null> {
  const armazem = await cookies();
  const bilhete = armazem.get(NOME_COOKIE)?.value;

  if (!bilhete) return null;

  try {
    const { payload } = await jwtVerify(bilhete, chaveDeAssinatura());
    return typeof payload.usuarioId === 'string' ? payload.usuarioId : null;
  } catch {
    // Bilhete adulterado, expirado ou assinado com outra chave.
    return null;
  }
}

export async function encerrarSessao(): Promise<void> {
  const armazem = await cookies();
  armazem.delete(NOME_COOKIE);
}
