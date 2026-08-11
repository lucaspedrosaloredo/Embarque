import type { SituacaoViagem } from '@/generated/prisma/enums';

const APARENCIA: Record<SituacaoViagem, { texto: string; cor: string }> = {
  PLANEJADA: { texto: 'Planejada', cor: 'bg-blue-100 text-blue-800' },
  EM_ANDAMENTO: { texto: 'Em andamento', cor: 'bg-amber-100 text-amber-900' },
  CONCLUIDA: { texto: 'Concluída', cor: 'bg-green-100 text-green-800' },
  CANCELADA: { texto: 'Cancelada', cor: 'bg-gray-200 text-gray-700' },
};

export function EtiquetaSituacao({ situacao }: { situacao: SituacaoViagem }) {
  const { texto, cor } = APARENCIA[situacao];

  return (
    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${cor}`}>{texto}</span>
  );
}
