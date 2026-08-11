// Formatação de datas e dinheiro no padrão brasileiro, num lugar só.
//
// O fuso é fixado em São Paulo de propósito: o servidor da Vercel roda em UTC,
// e sem isso um embarque das 7h da manhã apareceria com o horário errado.
const FUSO = 'America/Sao_Paulo';

export function formatarDataHora(data: Date): string {
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: FUSO,
  }).format(data);
}

export function formatarData(data: Date): string {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: FUSO }).format(data);
}

export function formatarHora(data: Date): string {
  return new Intl.DateTimeFormat('pt-BR', { timeStyle: 'short', timeZone: FUSO }).format(data);
}

/** Recebe centavos e devolve algo como "R$ 45,00". */
export function formatarDinheiro(centavos: number | null): string {
  if (centavos === null) return '—';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    centavos / 100,
  );
}

/** Converte "45,00" ou "45.00" digitado pelo usuário em 4500 centavos. */
export function paraCentavos(valor: string): number | null {
  const limpo = valor.trim().replace(/\./g, '').replace(',', '.');
  if (!limpo) return null;

  const numero = Number(limpo);
  if (!Number.isFinite(numero) || numero < 0) return null;

  return Math.round(numero * 100);
}
