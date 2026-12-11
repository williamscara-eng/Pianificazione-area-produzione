'use client';
// Finestra con la somma dei tempi per ogni macchinario: elenco dei pallet associati e totali.
import CampoNumero from '@/components/ui/CampoNumero';
import { efficienza, fermiDi, MINUTI_TURNO, minutiFermo, minutiRisettaggio } from '@/lib/fermi';
import { formattaDurata, formattaOrario, riepilogoMacchine, sommaTempiMacchine } from '@/lib/tempi';
import type { FermiMacchina, Macchina, Pallet } from '@/types/layout';

interface Props {
  pallets: Pallet[];
  macchine: Macchina[];
  adesso: number;
  onSelezionaPallet: (id: string) => void;
  onCambiaFermi: (idMacchina: string, modifiche: Partial<FermiMacchina>) => void;
}

const durata = (ore: number | null) => (ore === null ? '—' : formattaDurata(ore));

export default function SommaTempiMacchine({ pallets, macchine, adesso, onSelezionaPallet, onCambiaFermi }: Props) {
  const gruppi = sommaTempiMacchine(pallets, macchine);
  const riepilogo = riepilogoMacchine(pallets, macchine, adesso);

  if (gruppi.length === 0) return null;

  return (
    <div className="somma-tempi">
      <h3>Tempi per macchinario</h3>
      {gruppi.map((g) => {
        const info = riepilogo.find((r) => r.id === g.id);
        const macchina = macchine.find((m) => m.id === g.id);
        return (
          <div key={g.id ?? 'nessuna'} className="scheda-elemento">
            <h3>
              <span className="pallino" style={{ background: g.colore }} />
              {g.nome} <span className="testo-tenue">· {g.righe.length} pallet</span>
            </h3>

            {macchina && <FermiTurno macchina={macchina} onCambia={(modifiche) => onCambiaFermi(macchina.id, modifiche)} />}

            {g.righe.length === 0 ? (
              <p className="nota">Nessun pallet associato: sceglilo nel campo Macchinario di un pallet.</p>
            ) : (
              <table className="tabella tabella-dati">
                <thead>
                  <tr>
                    <th>Pallet</th>
                    <th>In uso</th>
                    <th>Con livelli</th>
                  </tr>
                </thead>
                <tbody>
                  {g.righe.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <button type="button" className="link-pallet" onClick={() => onSelezionaPallet(r.id)}>
                          P{r.numero}
                        </button>
                        {r.livelli > 1 && <span className="testo-tenue"> ×{r.livelli}</span>}
                      </td>
                      <td>{durata(r.ore)}</td>
                      <td>{durata(r.oreConLivelli)}</td>
                    </tr>
                  ))}
                  <tr className="riga-totale">
                    <td>Totale</td>
                    <td>{formattaDurata(g.totaleOre)}</td>
                    <td>{formattaDurata(g.totaleOreConLivelli)}</td>
                  </tr>
                </tbody>
              </table>
            )}

            {g.senzaDati > 0 && (
              <p className="nota">{g.senzaDati} pallet senza pezzi o consumo: esclusi dal totale.</p>
            )}
            {info && info.pezziOra > 0 && (
              <p className="nota">
                Consumo {Math.round(info.pezziOra).toLocaleString('it-IT')} pz/h
                {info.primoCambio !== null && ` · primo cambio ${formattaOrario(info.primoCambio, adesso)} (P${info.palletPrimoCambio})`}
              </p>
            )}
          </div>
        );
      })}
      <p className="nota">
        I tempi tengono conto dei fermi di ogni macchinario: durante pause e risettaggi la macchina non consuma.
        &quot;In uso&quot; somma l&apos;autonomia di un livello per pallet; &quot;Con livelli&quot; somma anche i pallet impilati di
        scorta.
      </p>
    </div>
  );
}

/** Campi dei fermi per turno di 8 ore e riepilogo del tempo di lavoro effettivo. */
function FermiTurno({ macchina, onCambia }: { macchina: Macchina; onCambia: (modifiche: Partial<FermiMacchina>) => void }) {
  const f = fermiDi(macchina);
  const fermo = minutiFermo(f);
  const quota = efficienza(f);

  return (
    <div className="fermi-turno">
      <div className="griglia-campi griglia-3">
        <CampoNumero etichetta="Pause operatore" unita="min/turno" min={0} valore={f.pauseMinuti} onCambia={(pauseMinuti) => onCambia({ pauseMinuti })} />
        <CampoNumero etichetta="Errori per turno" min={0} valore={f.erroriTurno} onCambia={(erroriTurno) => onCambia({ erroriTurno })} />
        <CampoNumero etichetta="Risettaggio" unita="min/errore" min={0} valore={f.minutiErrore} onCambia={(minutiErrore) => onCambia({ minutiErrore })} />
      </div>
      {fermo > 0 && (
        <p className={fermo >= MINUTI_TURNO ? 'avvisi' : 'nota'}>
          Fermo {Math.round(fermo)} min su 8 h (pause {Math.round(f.pauseMinuti)} + risettaggi {Math.round(minutiRisettaggio(f))}) · lavora{' '}
          {formattaDurata((MINUTI_TURNO - Math.min(fermo, MINUTI_TURNO)) / 60)} ({Math.round(quota * 100)}%)
          {fermo >= MINUTI_TURNO && ': i fermi coprono tutto il turno'}
        </p>
      )}
    </div>
  );
}
