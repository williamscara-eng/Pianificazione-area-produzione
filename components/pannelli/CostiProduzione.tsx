'use client';
// Costi di produzione: tabella dei costi per macchinario e somma per turno e sul totale pezzi.
import CampoNumero from '@/components/ui/CampoNumero';
import { calcolaCosti, costiDi, formattaEuro, type RiepilogoCosti } from '@/lib/costi';
import { formattaDurata } from '@/lib/tempi';
import { useLayoutStore } from '@/store/useLayoutStore';
import type { CostiMacchina, Macchina } from '@/types/layout';

export default function CostiProduzione() {
  const macchine = useLayoutStore((s) => s.macchine);
  const aggiornaMacchina = useLayoutStore((s) => s.aggiornaMacchina);

  if (macchine.length === 0) return null;

  const cambia = (m: Macchina, modifiche: Partial<CostiMacchina>) =>
    aggiornaMacchina(m.id, { costi: { ...costiDi(m), ...modifiche } });

  const risultati = macchine.map((m) => ({ m, turno: calcolaCosti(m, 'turno'), totale: calcolaCosti(m, 'totale') }));
  const sommaTurno = risultati.reduce((s, r) => s + (r.turno?.totale ?? 0), 0);
  const sommaTotale = risultati.reduce((s, r) => s + (r.totale?.totale ?? 0), 0);

  return (
    <>
      <h3>Costi</h3>
      <p className="nota">
        € pezzo = costo di ogni pezzo da lavorare; € lavorazione = costo per pezzo lavorato; € fermo = costo di un&apos;ora di
        macchina ferma (pause e risettaggi della scheda Tempi); scarti = % prevista di pezzi scartati.
      </p>
      <div className="tabella-scorrevole">
        <table className="tabella tabella-dati tabella-costi">
          <thead>
            <tr>
              <th>Macchina</th>
              <th>€ pezzo</th>
              <th>€ lavoraz.</th>
              <th>€ fermo/h</th>
              <th>Scarti %</th>
            </tr>
          </thead>
          <tbody>
            {macchine.map((m) => {
              const c = costiDi(m);
              return (
                <tr key={m.id}>
                  <td>
                    <span className="pallino" style={{ background: m.colore }} />
                    {m.nome}
                  </td>
                  <td>
                    <CampoNumero compatto min={0} valore={c.costoPezzoGrezzo} onCambia={(costoPezzoGrezzo) => cambia(m, { costoPezzoGrezzo })} />
                  </td>
                  <td>
                    <CampoNumero compatto min={0} valore={c.costoLavorazione} onCambia={(costoLavorazione) => cambia(m, { costoLavorazione })} />
                  </td>
                  <td>
                    <CampoNumero compatto min={0} valore={c.costoFermoOra} onCambia={(costoFermoOra) => cambia(m, { costoFermoOra })} />
                  </td>
                  <td>
                    <CampoNumero
                      compatto
                      min={0}
                      valore={c.scartiPercento}
                      onCambia={(scartiPercento) => cambia(m, { scartiPercento: Math.min(100, scartiPercento) })}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <h3>Somma dei costi per macchina</h3>
      {risultati.map(({ m, turno, totale }) => (
        <div key={m.id} className="scheda-elemento">
          <h3>
            <span className="pallino" style={{ background: m.colore }} />
            {m.nome}
          </h3>
          {!turno && !totale ? (
            <p className="nota">
              Per calcolare i costi imposta la capacità (sopra) e/o il totale pezzi da fare (scheda Macchine).
            </p>
          ) : (
            <TabellaSomma turno={turno} totale={totale} />
          )}
          {totale && totale.fermo === null && (
            <p className="nota">Sul totale manca il costo dei fermi: imposta la capacità per sapere quante ore servono.</p>
          )}
        </div>
      ))}

      <table className="tabella tabella-dati">
        <thead>
          <tr>
            <th>Tutte le macchine</th>
            <th>Per turno</th>
            <th>Totale pezzi</th>
          </tr>
        </thead>
        <tbody>
          {risultati.map(({ m, turno, totale }) => (
            <tr key={m.id}>
              <td>{m.nome}</td>
              <td>{formattaEuro(turno?.totale ?? null)}</td>
              <td>{formattaEuro(totale?.totale ?? null)}</td>
            </tr>
          ))}
          <tr className="riga-totale">
            <td>Totale</td>
            <td>{formattaEuro(sommaTurno)}</td>
            <td>{formattaEuro(sommaTotale)}</td>
          </tr>
        </tbody>
      </table>
    </>
  );
}

/** Voci di costo di una macchina, per turno di 8 ore e sul totale pezzi. */
function TabellaSomma({ turno, totale }: { turno: RiepilogoCosti | null; totale: RiepilogoCosti | null }) {
  const pz = (r: RiepilogoCosti | null) => (r ? `${Math.round(r.pezzi).toLocaleString('it-IT')} pz` : '—');
  const righe: { voce: string; valore: (r: RiepilogoCosti) => number | null }[] = [
    { voce: 'Materiale', valore: (r) => r.materiale },
    { voce: 'Lavorazione', valore: (r) => r.lavorazione },
    { voce: 'Scarti', valore: (r) => r.scarti },
    { voce: 'Fermi', valore: (r) => r.fermo },
  ];
  return (
    <table className="tabella tabella-dati">
      <thead>
        <tr>
          <th />
          <th>Per turno 8 h</th>
          <th>Totale pezzi</th>
        </tr>
        <tr className="testo-tenue">
          <td />
          <td>{pz(turno)}</td>
          <td>
            {pz(totale)}
            {totale?.ore != null && ` · ${formattaDurata(totale.ore)}`}
          </td>
        </tr>
      </thead>
      <tbody>
        {righe.map((r) => (
          <tr key={r.voce}>
            <td>{r.voce}</td>
            <td>{formattaEuro(turno ? r.valore(turno) : null)}</td>
            <td>{formattaEuro(totale ? r.valore(totale) : null)}</td>
          </tr>
        ))}
        <tr className="riga-totale">
          <td>Totale</td>
          <td>{formattaEuro(turno?.totale ?? null)}</td>
          <td>{formattaEuro(totale?.totale ?? null)}</td>
        </tr>
        <tr className="testo-tenue">
          <td>€ per pezzo</td>
          <td>{formattaEuro(turno?.costoPerPezzo ?? null)}</td>
          <td>{formattaEuro(totale?.costoPerPezzo ?? null)}</td>
        </tr>
      </tbody>
    </table>
  );
}
