'use client';
// Barra sopra il disegno mentre si sposta l'area: istruzioni, opzione elementi e pulsante Fine.
import Pulsante from '@/components/ui/Pulsante';
import { useLayoutStore } from '@/store/useLayoutStore';

export default function BarraSpostaArea() {
  const attiva = useLayoutStore((s) => s.modalita === 'spostaArea');
  const conElementi = useLayoutStore((s) => s.spostaConElementi);
  const impostaSpostaConElementi = useLayoutStore((s) => s.impostaSpostaConElementi);
  const termina = useLayoutStore((s) => s.terminaSpostamentoArea);

  if (!attiva) return null;

  return (
    <div className="azioni-selezione">
      <strong>Trascina l&apos;area per spostarla</strong>
      <label className="barra-campo">
        <input type="checkbox" checked={conElementi} onChange={(e) => impostaSpostaConElementi(e.target.checked)} />
        con pallet e macchinari
      </label>
      <Pulsante variante="primario" onClick={termina}>
        Fine
      </Pulsante>
    </div>
  );
}
