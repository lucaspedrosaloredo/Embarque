import { compare, hash } from 'bcryptjs';

// Quanto maior o número, mais lento é conferir a senha — e mais caro fica para
// alguém tentar adivinhar senhas em massa. 12 é o padrão recomendado hoje.
const FORCA = 12;

/** Transforma a senha em um embaralhado irreversível. É isso que vai para o banco. */
export function gerarHashSenha(senha: string): Promise<string> {
  return hash(senha, FORCA);
}

/** Confere se a senha digitada corresponde ao embaralhado guardado. */
export function conferirSenha(senha: string, hashSalvo: string): Promise<boolean> {
  return compare(senha, hashSalvo);
}
