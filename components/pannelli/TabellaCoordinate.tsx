'use client';
// Tabella dei vertici dell'area: modifica diretta delle coordinate X/Y.
import TabellaVertici from '@/components/ui/TabellaVertici';
import { useLayoutStore } from '@/store/useLayoutStore';

export default function TabellaCoordinate() {
  const vertici = useLayoutStore((s) => s.area.vertici);
  const spostaVertice = useLayoutStore((s) => s.spostaVertice);
  const inserisciVertice = useLayoutStore((s) => s.inserisciVertice);
  const rimuoviVertice = useLayoutStore((s) => s.rimuoviVertice);

  return (
    <TabellaVertici
      vertici={vertici}
      onCambia={spostaVertice}
      onInserisci={inserisciVertice}
      onRimuovi={rimuoviVertice}
    />
  );
}
