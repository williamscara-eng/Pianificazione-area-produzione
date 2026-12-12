'use client';
// Costi di produzione: tabella dei costi per macchinario e somma sul totale pezzi da fare.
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

  const risultati = macchine.map((m) => ({ m, totale: calcolaCosti(m, 'totale') }));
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
      {risultati.map(({ m, totale }) => (
        <div key={m.id} className="scheda-elemento">
          <h3>
            <span className="pallino" style={{ background: m.colore }} />
            {m.nome}
          </h3>
          {!totale ? (
            <p className="nota">Per calcolare i costi imposta il totale pezzi da fare (scheda Macchine).</p>
          ) : (
            <TabellaSomma totale={totale} />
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
            <th>Totale pezzi</th>
          </tr>
        </thead>
        <tbody>
          {risultati.map(({ m, totale }) => (
            <tr key={m.id}>
              <td>{m.nome}</td>
              <td>{formattaEuro(totale?.totale ?? null)}</td>
            </tr>
          ))}
          <tr className="riga-totale">
            <td>Totale</td>
            <td>{formattaEuro(sommaTotale)}</td>
          </tr>
        </tbody>
      </table>
    </>
  );
}

/** Voci di costo di una macchina sul totale pezzi da fare. */
function TabellaSomma({ totale }: { totale: RiepilogoCosti }) {
  const righe: { voce: string; valore: number | null }[] = [
    { voce: 'Materiale', valore: totale.materiale },
    { voce: 'Lavorazione', valore: totale.lavorazione },
    { voce: `Scarti (${Math.round(totale.pezziScartati).toLocaleString('it-IT')} pz)`, valore: totale.scarti },
    { voce: 'Fermi', valore: totale.fermo },
  ];
  return (
    <table className="tabella tabella-dati">
      <thead>
        <tr>
          <th />
          <th>
            {Math.round(totale.pezzi).toLocaleString('it-IT')} pz
            {totale.ore != null && <span className="testo-tenue"> · {formattaDurata(totale.ore)}</span>}
          </th>
        </tr>
      </thead>
      <tbody>
        {righe.map((r) => (
          <tr key={r.voce}>
            <td>{r.voce}</td>
            <td>{formattaEuro(r.valore)}</td>
          </tr>
        ))}
        <tr className="riga-totale">
          <td>Totale</td>
          <td>{formattaEuro(totale.totale)}</td>
        </tr>
        <tr className="testo-tenue">
          <td>€ per pezzo</td>
          <td>{formattaEuro(totale.costoPerPezzo)}</td>
        </tr>
      </tbody>
    </table>
  );
}
