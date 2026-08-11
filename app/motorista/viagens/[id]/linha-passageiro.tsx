'use client';

import { useTransition } from 'react';
import { alternarEmbarque, alternarPagamento } from '@/app/acoes/viagens';

/**
 * Uma linha da lista de embarque, pensada para o dedo e não para o mouse:
 * a área de toque ocupa a linha inteira, o texto é grande e o estado de
 * embarcado é visível de relance, mesmo no sol.
 */
export function LinhaPassageiro({
  id,
  nome,
  documento,
  embarcou,
  pago,
  valorFormatado,
}: {
  id: string;
  nome: string;
  documento: string | null;
  embarcou: boolean;
  pago: boolean;
  valorFormatado: string;
}) {
  const [enviando, iniciarTransicao] = useTransition();

  return (
    <li
      className={`rounded-xl border-2 transition ${
        embarcou ? 'border-green-500 bg-green-50' : 'border-gray-200 bg-white'
      } ${enviando ? 'opacity-60' : ''}`}
    >
      <button
        type="button"
        onClick={() => iniciarTransicao(() => alternarEmbarque(id, !embarcou))}
        disabled={enviando}
        className="flex w-full items-center gap-4 p-4 text-left"
        aria-pressed={embarcou}
      >
        <span
          aria-hidden
          className={`flex size-9 shrink-0 items-center justify-center rounded-full border-2 text-lg font-bold ${
            embarcou
              ? 'border-green-600 bg-green-600 text-white'
              : 'border-gray-300 text-transparent'
          }`}
        >
          ✓
        </span>

        <span className="min-w-0 flex-1">
          <span className="block text-lg font-semibold">{nome}</span>
          {documento && <span className="block text-sm text-gray-600">{documento}</span>}
        </span>
      </button>

      <div className="flex items-center justify-between gap-3 border-t border-gray-200/70 px-4 py-2.5">
        {pago ? (
          <span className="text-sm font-medium text-green-700">Pago · {valorFormatado}</span>
        ) : (
          <span className="text-sm font-bold text-red-700">Devendo {valorFormatado}</span>
        )}

        <button
          type="button"
          onClick={() => iniciarTransicao(() => alternarPagamento(id, !pago))}
          disabled={enviando}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
            pago
              ? 'border border-gray-300 bg-white text-gray-700'
              : 'bg-gray-900 text-white'
          }`}
        >
          {pago ? 'Desfazer' : 'Recebi'}
        </button>
      </div>
    </li>
  );
}
