'use client';
// Pannello tempi: dati di consumo di ogni pallet, autonomia, prossimo cambio e riepilogo per macchinario.
import CampoNumero from '@/components/ui/CampoNumero';
import Pulsante from '@/components/ui/Pulsante';
import { formatoDi } from '@/lib/elementi';
import { autonomiaOre, cambioPrevisto, formattaDurata, formattaOrario, riepilogoMacchine } from '@/lib/tempi';
import { useAdesso } from '@/lib/useAdesso';
import { useLayoutStore } from '@/store/useLayoutStore';
import type { Pallet, UnitaConsumo } from '@/types/layout';

export default function PannelloTempi() {
  const pallets = useLayoutStore((s) => s.pallets);
  const macchine = useLayoutStore((s) => s.macchine);
  const formati = useLayoutStore((s) => s.formati);
  const selezione = useLayoutStore((s) => s.selezione);
  const seleziona = useLayoutStore((s) => s.seleziona);
  const aggiornaPallet = useLayoutStore((s) => s.aggiornaPallet);
  const adesso = useAdesso();

  const ordinati = [...pallets].sort((a, b) => a.numero - b.numero);
  const riepilogo = riepilogoMacchine(pallets, macchine, adesso);

  return (
    <section className="sezione">
      <h2>4. Tempi di consumo</h2>
      <p className="nota">
        Ora attuale {formattaOrario(adesso, adesso)}. L&apos;autonomia è calcolata sul pallet in uso (un livello). Il prossimo
        cambio parte dall&apos;ora attuale, oppure dall&apos;avvio se lo registri.
      </p>

      {ordinati.length === 0 && <p className="nota">Aggiungi dei pallet nella scheda Pallet per impostarne i consumi.</p>}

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
        />
      ))}

      {/* Riepilogo per macchinario */}
      {ordinati.length > 0 && (
        <>
          <h3>Riepilogo per macchinario</h3>
          <table className="tabella tabella-dati">
            <thead>
              <tr>
                <th>Macchinario</th>
                <th>Pallet</th>
                <th>Consumo</th>
                <th>Primo cambio</th>
              </tr>
            </thead>
            <tbody>
              {riepilogo.map((r) => (
                <tr key={r.id ?? 'nessuna'}>
                  <td>
                    <span className="pallino" style={{ background: r.colore }} />
                    {r.nome}
                  </td>
                  <td>{r.pallets}</td>
                  <td>{r.pezziOra > 0 ? `${Math.round(r.pezziOra).toLocaleString('it-IT')} pz/h` : '—'}</td>
                  <td>
                    {r.primoCambio !== null ? (
                      <>
                        {formattaOrario(r.primoCambio, adesso)} <span className="testo-tenue">(P{r.palletPrimoCambio})</span>
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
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
}

/** Scheda di un singolo pallet: dati da inserire e risultati calcolati. */
function SchedaTempiPallet({ pallet: p, nomeFormato, macchine, selezionato, adesso, onSeleziona, onCambia }: PropsScheda) {
  const ore = autonomiaOre(p);
  const cambio = cambioPrevisto(p, adesso);
  const mancano = cambio !== null ? (cambio - adesso) / 3600000 : null;

  return (
    <div className={`scheda-elemento ${selezionato ? 'scheda-selezionata' : ''}`}>
      <button type="button" className="titolo-scheda" onClick={onSeleziona}>
        <strong>P{p.numero}</strong> · {nomeFormato}
        {p.livelli > 1 && <span className="testo-tenue"> · {p.livelli} livelli ({p.livelli - 1} di scorta)</span>}
      </button>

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
