'use client';
// Hook che calcola gli elementi in conflitto (bordo rosso) a partire dallo stato.
import { useMemo } from 'react';
import { calcolaConflitti } from '@/lib/elementi';
import { useLayoutStore } from '@/store/useLayoutStore';

export function useConflitti() {
  const area = useLayoutStore((s) => s.area.vertici);
  const pallets = useLayoutStore((s) => s.pallets);
  const macchine = useLayoutStore((s) => s.macchine);
  const formati = useLayoutStore((s) => s.formati);
  const zoneVietate = useLayoutStore((s) => s.zoneVietate);
  return useMemo(
    () => calcolaConflitti(area, pallets, macchine, formati, zoneVietate),
    [area, pallets, macchine, formati, zoneVietate],
  );
}
