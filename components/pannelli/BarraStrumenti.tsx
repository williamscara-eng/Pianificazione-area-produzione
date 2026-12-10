'use client';
// Barra superiore: griglia, snap, vista e gestione del progetto (nuovo, esporta, importa).
import { useRef } from 'react';
import Pulsante from '@/components/ui/Pulsante';
import { esportaProgetto, leggiProgetto } from '@/lib/importExport';
import { progettoCorrente, useLayoutStore } from '@/store/useLayoutStore';

const PASSI_GRIGLIA = [1, 5, 10, 20, 25, 50, 100];

export default function BarraStrumenti() {
  const inputFileRef = useRef<HTMLInputElement>(null);
  const { grigliaCm, snap } = useLayoutStore((s) => s.impostazioni);
  const impostaGriglia = useLayoutStore((s) => s.impostaGriglia);
  const impostaSnap = useLayoutStore((s) => s.impostaSnap);
  const adattaVista = useLayoutStore((s) => s.adattaVista);
  const caricaProgetto = useLayoutStore((s) => s.caricaProgetto);
  const nuovoProgetto = useLayoutStore((s) => s.nuovoProgetto);

  const importa = async (file: File | undefined) => {
    if (!file) return;
    try {
      caricaProgetto(await leggiProgetto(file));
    } catch (errore) {
      alert(errore instanceof Error ? errore.message : 'Importazione non riuscita.');
    }
  };

  return (
    <header className="barra">
      <h1>Pianificazione area produzione</h1>

      <div className="barra-gruppo">
        <label className="barra-campo">
          Griglia
          <select value={grigliaCm} onChange={(e) => impostaGriglia(Number(e.target.value))}>
            {PASSI_GRIGLIA.map((p) => (
              <option key={p} value={p}>
                {p} cm
              </option>
            ))}
          </select>
        </label>
        <label className="barra-campo">
          <input type="checkbox" checked={snap} onChange={(e) => impostaSnap(e.target.checked)} />
          Aggancio
        </label>
        <Pulsante onClick={adattaVista}>Adatta vista</Pulsante>
      </div>

      <div className="barra-gruppo">
        <Pulsante
          onClick={() => {
            if (confirm('Creare un nuovo progetto? Il layout attuale verrà sostituito.')) nuovoProgetto();
          }}
        >
          Nuovo
        </Pulsante>
        <Pulsante onClick={() => esportaProgetto(progettoCorrente())}>Esporta JSON</Pulsante>
        <Pulsante onClick={() => inputFileRef.current?.click()}>Importa JSON</Pulsante>
        <input
          ref={inputFileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            importa(e.target.files?.[0]);
            e.target.value = ''; // permette di reimportare lo stesso file
          }}
        />
      </div>
    </header>
  );
}
