'use client';
// Hook che restituisce larghezza e altezza di un elemento, aggiornate al ridimensionamento.
import { useEffect, useState, type RefObject } from 'react';

export function useDimensioni(ref: RefObject<HTMLElement | null>) {
  const [dim, setDim] = useState({ larghezza: 0, altezza: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const aggiorna = () => setDim({ larghezza: el.clientWidth, altezza: el.clientHeight });
    aggiorna();
    const osservatore = new ResizeObserver(aggiorna);
    osservatore.observe(el);
    return () => osservatore.disconnect();
  }, [ref]);

  return dim;
}
