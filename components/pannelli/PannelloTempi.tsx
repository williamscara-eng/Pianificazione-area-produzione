'use client';
// Pannello tempi: dati di consumo di ogni pallet, compilazione multipla e somma dei tempi per macchinario.
import { useRef, useState } from 'react';
import '@/app/compilazione.css';
import CampoNumero from '@/components/ui/CampoNumero';
import Pulsante from '@/components/ui/Pulsante';
import { formatoDi } from '@/lib/elementi';
import { efficienzaMacchina, fermiDi } from '@/lib/fermi';
import { autonomiaOre, cambioPrevisto, formattaDurata, formattaOrario } from '@/lib/tempi';
import { useAdesso } from '@/lib/useAdesso';
import { useLayoutStore } from '@/store/useLayoutStore';
import type { Pallet, UnitaConsumo } from '@/types/layout';
import ModificaMultiplaPallet from './ModificaMultiplaPallet';
import SommaTempiMacchine from './SommaTempiMacchine';

export default function PannelloTempi() {
  const pallets = useLayoutStore((s) => s.pallets);
  const macchine = useLayoutStore((s) => s.macchine);
  const formati = useLayoutStore((s) => s.formati);
  const selezione = useLayoutStore((s) => s.selezione);
  const seleziona = useLayoutStore((s) => s.seleziona);
  const aggiornaPallet = useLayoutStore((s) => s.aggiornaPallet);
  const aggiornaMacchina = useLayoutStore((s) => s.aggiornaMacchina);
  const adesso = useAdesso();

  const ordinati = [...pallets].sort((a, b) => a.numero - b.numero);

  // Pallet spuntati per la compilazione multipla (si ignorano quelli eliminati nel frattempo)
  const [scelti, setScelti] = useState<string[]>([]);
  const sceltiValidi = scelti.filter((id) => pallets.some((p) => p.id === id));
  const riquadroRef = useRef<HTMLDivElement>(null);
  const spunta = (id: string, attivo: boolean) =>
    setScelti((attuali) => (attivo ? [...attuali.filter((x) => x !== id), id] : attuali.filter((x) => x !== id)));

  return (
    <section className="sezione">
      <h2>4. Tempi di consumo</h2>
      <p className="nota">
        Ora attuale {formattaOrario(adesso, adesso)}. L&apos;autonomia è calcolata sul pallet in uso (un livello). Il prossimo
        cambio parte dall&apos;ora attuale, oppure dall&apos;avvio se lo registri.
      </p>

      {ordinati.length === 0 && <p className="nota">Aggiungi dei pallet nella scheda Pallet per impostarne i consumi.</p>}

      {/* Finestra con la somma dei tempi per macchinario */}
      {ordinati.length > 0 && (
        <SommaTempiMacchine
          pallets={pallets}
          macchine={macchine}
          adesso={adesso}
          onSelezionaPallet={(id) => seleziona({ tipo: 'pallet', id })}
          onCambiaFermi={(id, modifiche) => {
            const m = macchine.find((x) => x.id === id);
            if (m) aggiornaMacchina(id, { fermi: { ...fermiDi(m), ...modifiche } });
          }}
        />
      )}

      {ordinati.length > 0 && (
        <>
          <h3>Dati dei pallet</h3>
          <p className="nota">Spunta più pallet per compilare una sola volta pezzi, macchinario, consumo e unità.</p>
          <div className="gruppo-pulsanti">
            <Pulsante onClick={() => setScelti(ordinati.map((p) => p.id))}>Seleziona tutti</Pulsante>
            {macchine.length > 0 && (
              <select
                className="selettore-gruppo"
                value=""
                onChange={(e) => {
                  // Aggiunge alla selezione tutti i pallet del macchinario scelto ("" = senza macchinario)
                  const id = e.target.value === '__nessuno__' ? null : e.target.value;
                  const ids = ordinati.filter((p) => p.macchinaId === id).map((p) => p.id);
                  setScelti((attuali) => [...new Set([...attuali, ...ids])]);
                }}
              >
                <option value="" disabled>
                  + Seleziona per macchinario…
                </option>
                {macchine.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome}
                  </option>
                ))}
                <option value="__nessuno__">Senza macchinario</option>
              </select>
            )}
            {sceltiValidi.length > 0 && <Pulsante onClick={() => setScelti([])}>Nessuno</Pulsante>}
          </div>
        </>
      )}

      {sceltiValidi.length > 0 && (
        <div ref={riquadroRef}>
          <ModificaMultiplaPallet
            quanti={sceltiValidi.length}
            macchine={macchine.map((m) => ({ id: m.id, nome: m.nome }))}
            onApplica={(modifiche) => sceltiValidi.forEach((id) => aggiornaPallet(id, modifiche))}
            onAnnulla={() => setScelti([])}
          />
        </div>
      )}

      {ordinati.map((p) => (
        <SchedaTempiPallet
          key={p.id}
          pallet={p}
          nomeFormato={formatoDi(p, formati).nome}
          macchine={macchine.map((m) => ({ id: m.id, nome: m.nome }))}
          selezionato={selezione?.id === p.id}
          adesso={adesso}
          onSeleziona={() => seleziona({ tipo: 'pallet', id: p.id })}
          onCambia={(modifiche) => aggiornaPallet(p.id, modifiche)}
          efficienza={efficienzaMacchina(macchine.find((m) => m.id === p.macchinaId))}
          spuntato={sceltiValidi.includes(p.id)}
          onSpunta={(attivo) => spunta(p.id, attivo)}
        />
      ))}

      {/* Barra fissa in basso: ricorda la selezione e porta al riquadro di compilazione */}
      {sceltiValidi.length > 0 && (
        <div className="barra-selezione">
          <span>
            <strong>{sceltiValidi.length}</strong> pallet selezionati
          </span>
          <Pulsante variante="primario" onClick={() => riquadroRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
            Compila
          </Pulsante>
          <Pulsante onClick={() => setScelti([])}>✕</Pulsante>
        </div>
      )}
    </section>
  );
}

interface PropsScheda {
  pallet: Pallet;
  nomeFormato: string;
  macchine: { id: string; nome: string }[];
  selezionato: boolean;
  adesso: number;
  onSeleziona: () => void;
  onCambia: (modifiche: Partial<Pallet>) => void;
  efficienza: number; // quota di tempo in cui la macchina lavora (fermi esclusi)
  spuntato: boolean;
  onSpunta: (attivo: boolean) => void;
}

/** Scheda di un singolo pallet: dati da inserire e risultati calcolati. */
function SchedaTempiPallet({
  pallet: p,
  nomeFormato,
  macchine,
  selezionato,
  adesso,
  onSeleziona,
  onCambia,
  efficienza,
  spuntato,
  onSpunta,
}: PropsScheda) {
  const ore = autonomiaOre(p, efficienza);
  const cambio = cambioPrevisto(p, adesso, efficienza);
  const mancano = cambio !== null ? (cambio - adesso) / 3600000 : null;

  return (
    <div className={`scheda-elemento ${selezionato ? 'scheda-selezionata' : ''} ${spuntato ? 'scheda-spuntata' : ''}`}>
      <div className="intestazione-scheda">
        <input
          type="checkbox"
          className="spunta"
          checked={spuntato}
          onChange={(e) => onSpunta(e.target.checked)}
          aria-label={`Seleziona P${p.numero} per la compilazione multipla`}
        />
        <button type="button" className="titolo-scheda" onClick={onSeleziona}>
          <strong>P{p.numero}</strong> · {nomeFormato}
          {p.livelli > 1 && <span className="testo-tenue"> · {p.livelli} livelli ({p.livelli - 1} di scorta)</span>}
        </button>
      </div>

      <div className="griglia-campi">
        <CampoNumero etichetta="Pezzi per pallet" min={0} valore={p.pezziPerPallet} onCambia={(pezziPerPallet) => onCambia({ pezziPerPallet })} />
        <label className="campo">
          <span className="campo-etichetta">Macchinario</span>
          <select value={p.macchinaId ?? ''} onChange={(e) => onCambia({ macchinaId: e.target.value || null })}>
            <option value="">— nessuno —</option>
            {macchine.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </select>
        </label>
        <CampoNumero etichetta="Consumo" min={0} valore={p.consumo} onCambia={(consumo) => onCambia({ consumo })} />
        <label className="campo">
          <span className="campo-etichetta">Unità</span>
          <select value={p.unitaConsumo} onChange={(e) => onCambia({ unitaConsumo: e.target.value as UnitaConsumo })}>
            <option value="pzOra">pezzi/ora</option>
            <option value="secPezzo">secondi/pezzo</option>
          </select>
        </label>
      </div>

      {/* Risultati */}
      {efficienza < 1 && (
        <p className="nota">Fermi del macchinario inclusi: lavora il {Math.round(efficienza * 100)}% del turno.</p>
      )}
      {ore === null ? (
        <p className="nota">Inserisci pezzi per pallet e consumo per calcolare l&apos;autonomia.</p>
      ) : (
        <dl className="riepilogo">
          <div>
            <dt>Autonomia</dt>
            <dd>{formattaDurata(ore)}</dd>
          </div>
          <div>
            <dt>Prossimo cambio</dt>
            <dd className={mancano !== null && mancano < 0 ? 'testo-rosso' : undefined}>{formattaOrario(cambio!, adesso)}</dd>
          </div>
          <div>
            <dt>{mancano !== null && mancano < 0 ? 'In ritardo di' : 'Tra'}</dt>
            <dd className={mancano !== null && mancano < 0 ? 'testo-rosso' : undefined}>{formattaDurata(mancano ?? 0)}</dd>
          </div>
        </dl>
      )}

      <div className="gruppo-pulsanti spazio-sopra">
        {p.avvio === null ? (
          <Pulsante onClick={() => onCambia({ avvio: Date.now() })} title="Registra che il pallet è appena stato messo in uso">
            ▶ Avviato adesso
          </Pulsante>
        ) : (
          <>
            <span className="nota">Avviato alle {formattaOrario(p.avvio, adesso)}</span>
            <Pulsante onClick={() => onCambia({ avvio: Date.now() })} title="Pallet cambiato: riparte il conteggio">
              ↻ Cambiato adesso
            </Pulsante>
            <Pulsante onClick={() => onCambia({ avvio: null })}>Azzera</Pulsante>
          </>
        )}
      </div>
    </div>
  );
}
