'use client';
// Barra superiore: griglia, snap, vista e gestione del progetto.
// Nuovo e Importa aprono un nuovo foglio, così il progetto attuale non viene mai sovrascritto.
import { useRef } from 'react';
import Pulsante from '@/components/ui/Pulsante';
import { esportaProgetto, leggiProgetto } from '@/lib/importExport';
import { useFogliStore } from '@/store/useFogliStore';
import { progettoCorrente, useLayoutStore } from '@/store/useLayoutStore';

const PASSI_GRIGLIA = [1, 5, 10, 20, 25, 50, 100];

export default function BarraStrumenti() {
  const inputFileRef = useRef<HTMLInputElement>(null);
  const { grigliaCm, snap } = useLayoutStore((s) => s.impostazioni);
  const impostaGriglia = useLayoutStore((s) => s.impostaGriglia);
  const impostaSnap = useLayoutStore((s) => s.impostaSnap);
  const adattaVista = useLayoutStore((s) => s.adattaVista);
  const nuovoFoglio = useFogliStore((s) => s.nuovoFoglio);
  const importaFoglio = useFogliStore((s) => s.importaFoglio);
  const nomeFoglio = useFogliStore((s) => s.fogli.find((f) => f.id === s.attivoId)?.nome ?? 'layout-area');

  const importa = async (file: File | undefined) => {
    if (!file) return;
    try {
      importaFoglio(await leggiProgetto(file), file.name.replace(/\.json$/i, ''));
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
        <Pulsante onClick={nuovoFoglio} title="Crea un progetto vuoto in un nuovo foglio">
          Nuovo
        </Pulsante>
        <Pulsante
          onClick={() => esportaProgetto(progettoCorrente(), `${nomeFoglio.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'layout-area'}.json`)}
        >
          Esporta JSON
        </Pulsante>
        <Pulsante onClick={() => inputFileRef.current?.click()} title="Apre il file in un nuovo foglio">
          Importa JSON
        </Pulsante>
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
