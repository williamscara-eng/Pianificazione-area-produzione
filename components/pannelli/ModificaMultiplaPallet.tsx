'use client';
// Compilazione multipla: applica pezzi, macchinario, consumo e unità a tutti i pallet selezionati.
// I campi lasciati vuoti (o su "non cambiare") restano invariati su ogni pallet.
import { useState } from 'react';
import Pulsante from '@/components/ui/Pulsante';
import type { Pallet, UnitaConsumo } from '@/types/layout';

interface Props {
  quanti: number;
  macchine: { id: string; nome: string }[];
  onApplica: (modifiche: Partial<Pallet>) => void;
  onAnnulla: () => void;
}

const NON_CAMBIARE = '__invariato__';

/** Converte il testo in numero positivo (accetta la virgola); null se vuoto o non valido. */
function numero(testo: string): number | null {
  if (testo.trim() === '') return null;
  const n = Number(testo.replace(',', '.'));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export default function ModificaMultiplaPallet({ quanti, macchine, onApplica, onAnnulla }: Props) {
  const [pezzi, setPezzi] = useState('');
  const [consumo, setConsumo] = useState('');
  const [macchina, setMacchina] = useState(NON_CAMBIARE);
  const [unita, setUnita] = useState(NON_CAMBIARE);

  const modifiche: Partial<Pallet> = {};
  if (numero(pezzi) !== null) modifiche.pezziPerPallet = numero(pezzi)!;
  if (numero(consumo) !== null) modifiche.consumo = numero(consumo)!;
  if (macchina !== NON_CAMBIARE) modifiche.macchinaId = macchina || null;
  if (unita !== NON_CAMBIARE) modifiche.unitaConsumo = unita as UnitaConsumo;
  const campiValidi = Object.keys(modifiche).length;
  const erroreNumero = (pezzi.trim() !== '' && numero(pezzi) === null) || (consumo.trim() !== '' && numero(consumo) === null);

  const applica = () => {
    onApplica(modifiche);
    setPezzi('');
    setConsumo('');
    setMacchina(NON_CAMBIARE);
    setUnita(NON_CAMBIARE);
  };

  return (
    <div className="modifica-multipla">
      <h3>Compila {quanti} pallet selezionati</h3>
      <p className="nota">Lascia vuoto un campo per non modificarlo.</p>
      <div className="griglia-campi">
        <label className="campo">
          <span className="campo-etichetta">Pezzi per pallet</span>
          <input type="text" inputMode="decimal" placeholder="invariato" value={pezzi} onChange={(e) => setPezzi(e.target.value)} />
        </label>
        <label className="campo">
          <span className="campo-etichetta">Macchinario</span>
          <select value={macchina} onChange={(e) => setMacchina(e.target.value)}>
            <option value={NON_CAMBIARE}>— non cambiare —</option>
            <option value="">nessuno</option>
            {macchine.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </select>
        </label>
        <label className="campo">
          <span className="campo-etichetta">Consumo</span>
          <input type="text" inputMode="decimal" placeholder="invariato" value={consumo} onChange={(e) => setConsumo(e.target.value)} />
        </label>
        <label className="campo">
          <span className="campo-etichetta">Unità</span>
          <select value={unita} onChange={(e) => setUnita(e.target.value)}>
            <option value={NON_CAMBIARE}>— non cambiare —</option>
            <option value="pzOra">pezzi/ora</option>
            <option value="secPezzo">secondi/pezzo</option>
          </select>
        </label>
      </div>
      {erroreNumero && <p className="avvisi">Inserisci un numero valido (es. 500 o 12,5).</p>}
      <div className="gruppo-pulsanti spazio-sopra">
        <Pulsante variante="primario" disabled={campiValidi === 0 || erroreNumero} onClick={applica}>
          Applica a {quanti} pallet
        </Pulsante>
        <Pulsante onClick={onAnnulla}>Deseleziona</Pulsante>
      </div>
    </div>
  );
}
