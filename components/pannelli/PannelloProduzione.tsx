'use client';
// Pannello produzione: per ogni macchinario capacità, formato e quantità del pallet in uscita.
import CampoNumero from '@/components/ui/CampoNumero';
import CostiProduzione from './CostiProduzione';
import { efficienzaMacchina } from '@/lib/fermi';
import { capacitaPezziOra, orePerPallet, palletOra, produzioneDi, totaliPerFormato } from '@/lib/produzione';
import { formattaDurata } from '@/lib/tempi';
import { useLayoutStore } from '@/store/useLayoutStore';
import type { FormatoPallet, Macchina, ProduzioneMacchina, UnitaConsumo } from '@/types/layout';

/** Numero con al massimo una cifra decimale, in italiano. */
const decimale = (n: number) => n.toLocaleString('it-IT', { maximumFractionDigits: 1 });

export default function PannelloProduzione() {
  const macchine = useLayoutStore((s) => s.macchine);
  const formati = useLayoutStore((s) => s.formati);
  const selezione = useLayoutStore((s) => s.selezione);
  const seleziona = useLayoutStore((s) => s.seleziona);
  const aggiornaMacchina = useLayoutStore((s) => s.aggiornaMacchina);

  const totali = totaliPerFormato(macchine, formati);

  return (
    <section className="sezione">
      <h2>5. Capacità di produzione</h2>
      <p className="nota">
        Per ogni macchinario imposta quanto produce e su quale pallet viene messa la merce prodotta: l&apos;app calcola il
        tempo per riempire un pallet e quanti pallet escono all&apos;ora.
      </p>

      {macchine.length === 0 && <p className="nota">Aggiungi dei macchinari nella scheda Macchine.</p>}

      {macchine.map((m) => (
        <SchedaProduzione
          key={m.id}
          macchina={m}
          formati={formati}
          selezionata={selezione?.id === m.id}
          onSeleziona={() => seleziona({ tipo: 'macchina', id: m.id })}
          // Unisce le modifiche ai dati di produzione già presenti
          onCambia={(modifiche) => aggiornaMacchina(m.id, { produzione: { ...produzioneDi(m), ...modifiche } })}
        />
      ))}

      {/* Totali per formato: quanti pallet in uscita servono all'ora */}
      {totali.length > 0 && (
        <>
          <h3>Pallet prodotti per formato</h3>
          <table className="tabella tabella-dati">
            <thead>
              <tr>
                <th>Formato</th>
                <th>Macchine</th>
                <th>Pezzi/h</th>
                <th>Pallet/h</th>
              </tr>
            </thead>
            <tbody>
              {totali.map((t) => (
                <tr key={t.formato.id}>
                  <td>{t.formato.nome}</td>
                  <td>{t.macchine}</td>
                  <td>{Math.round(t.pezziOra).toLocaleString('it-IT')}</td>
                  <td>{decimale(t.palletOra)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {/* Costi e somma per macchina */}
      <CostiProduzione />
    </section>
  );
}

interface PropsScheda {
  macchina: Macchina;
  formati: FormatoPallet[];
  selezionata: boolean;
  onSeleziona: () => void;
  onCambia: (modifiche: Partial<ProduzioneMacchina>) => void;
}

/** Scheda di un macchinario: dati di produzione e risultati. */
function SchedaProduzione({ macchina: m, formati, selezionata, onSeleziona, onCambia }: PropsScheda) {
  const p = produzioneDi(m);
  // Valori medi al netto dei fermi (pause e risettaggi impostati nella scheda Tempi)
  const quota = efficienzaMacchina(m);
  const ore = orePerPallet(p, quota);
  const perOra = palletOra(p, quota);
  const velocita = capacitaPezziOra(p, quota);
  const nominale = capacitaPezziOra(p);
  const formato = formati.find((f) => f.id === p.formatoId);

  return (
    <div className={`scheda-elemento ${selezionata ? 'scheda-selezionata' : ''}`}>
      <button type="button" className="titolo-scheda" onClick={onSeleziona}>
        <span className="pallino" style={{ background: m.colore }} />
        <strong>{m.nome}</strong>
      </button>

      <div className="griglia-campi">
        <CampoNumero etichetta="Capacità" min={0} valore={p.capacita} onCambia={(capacita) => onCambia({ capacita })} />
        <label className="campo">
          <span className="campo-etichetta">Unità</span>
          <select value={p.unita} onChange={(e) => onCambia({ unita: e.target.value as UnitaConsumo })}>
            <option value="pzOra">pezzi/ora</option>
            <option value="secPezzo">secondi/pezzo</option>
          </select>
        </label>
        <label className="campo">
          <span className="campo-etichetta">Pallet in uscita</span>
          <select value={p.formatoId ?? ''} onChange={(e) => onCambia({ formatoId: e.target.value || null })}>
            <option value="">— scegli —</option>
            {formati.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome}
              </option>
            ))}
          </select>
        </label>
        <CampoNumero
          etichetta="Pezzi per pallet"
          min={0}
          valore={p.pezziPerPallet}
          onCambia={(pezziPerPallet) => onCambia({ pezziPerPallet })}
        />
      </div>

      {ore === null ? (
        <p className="nota">Inserisci capacità e pezzi per pallet per calcolare la produzione.</p>
      ) : (
        <dl className="riepilogo">
          <div>
            <dt>{quota < 1 ? 'Capacità effettiva' : 'Capacità'}</dt>
            <dd>{Math.round(velocita).toLocaleString('it-IT')} pz/h</dd>
          </div>
          <div>
            <dt>Un pallet ogni</dt>
            <dd>{formattaDurata(ore)}</dd>
          </div>
          <div>
            <dt>Pallet all&apos;ora</dt>
            <dd>{decimale(perOra ?? 0)}</dd>
          </div>
        </dl>
      )}
      {ore !== null && quota < 1 && (
        <p className="nota">
          Con i fermi impostati nella scheda Tempi la macchina lavora il {Math.round(quota * 100)}% del turno (nominale{' '}
          {Math.round(nominale).toLocaleString('it-IT')} pz/h).
        </p>
      )}
      {ore !== null && !formato && <p className="nota">Scegli il formato del pallet in uscita per i totali per formato.</p>}
    </div>
  );
}
