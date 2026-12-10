'use client';
// Barra mobile sopra il disegno per l'elemento selezionato: utile soprattutto da cellulare.
import Pulsante from '@/components/ui/Pulsante';
import { useLayoutStore } from '@/store/useLayoutStore';

export default function AzioniSelezione() {
  const selezione = useLayoutStore((s) => s.selezione);
  const pallet = useLayoutStore((s) => (s.selezione?.tipo === 'pallet' ? s.pallets.find((p) => p.id === s.selezione?.id) : undefined));
  const macchina = useLayoutStore((s) =>
    s.selezione?.tipo === 'macchina' ? s.macchine.find((m) => m.id === s.selezione?.id) : undefined,
  );
  const aggiornaPallet = useLayoutStore((s) => s.aggiornaPallet);
  const ruota = useLayoutStore((s) => s.ruotaSelezione);
  const duplica = useLayoutStore((s) => s.duplicaSelezione);
  const elimina = useLayoutStore((s) => s.eliminaSelezione);
  const seleziona = useLayoutStore((s) => s.seleziona);

  if (!selezione || (!pallet && !macchina)) return null;

  return (
    <div className="azioni-selezione">
      <strong>{pallet ? `P${pallet.numero}` : macchina?.nome}</strong>
      {pallet && (
        <span className="azioni-livelli" title="Livelli impilati">
          <Pulsante onClick={() => aggiornaPallet(pallet.id, { livelli: Math.max(1, pallet.livelli - 1) })}>−</Pulsante>
          <span>{pallet.livelli} liv.</span>
          <Pulsante onClick={() => aggiornaPallet(pallet.id, { livelli: pallet.livelli + 1 })}>+</Pulsante>
        </span>
      )}
      <Pulsante onClick={ruota} title="Ruota di 90° (R)">⟳ Ruota</Pulsante>
      <Pulsante onClick={duplica} title="Duplica (Ctrl+D)">⧉ Duplica</Pulsante>
      <Pulsante variante="pericolo" onClick={elimina} title="Elimina (Canc)">Elimina</Pulsante>
      <Pulsante onClick={() => seleziona(null)} title="Chiudi">✕</Pulsante>
    </div>
  );
}
