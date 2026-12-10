'use client';
// Pannello previsione: pezzi, pallet necessari e copertura scorte per i turni delle prossime 24 ore.
import { formattaDurata, formattaOrario } from '@/lib/tempi';
import { formattaDecimale, previsioneTurno, turniPrevisione, type Turno } from '@/lib/turni';
import { useAdesso } from '@/lib/useAdesso';
import { useLayoutStore } from '@/store/useLayoutStore';

/** Nome del turno in base all'ora di inizio. */
function nomeTurno(t: Turno): string {
  const ora = new Date(t.inizio).getHours();
  return ora === 6 ? 'Mattino' : ora === 14 ? 'Pomeriggio' : 'Notte';
}

/** Giorno del turno rispetto a oggi. */
function giornoTurno(t: Turno, adesso: number): string {
  const inizio = new Date(t.inizio);
  const oggi = new Date(adesso);
  oggi.setHours(0, 0, 0, 0);
  const giorni = Math.round((new Date(inizio).setHours(0, 0, 0, 0) - oggi.getTime()) / 86400000);
  if (giorni === 0) return 'oggi';
  if (giorni === 1) return 'domani';
  if (giorni === -1) return 'ieri';
  return inizio.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' });
}

export default function PannelloTurni() {
  const pallets = useLayoutStore((s) => s.pallets);
  const macchine = useLayoutStore((s) => s.macchine);
  const adesso = useAdesso();
  const turni = turniPrevisione(adesso);

  return (
    <section className="sezione">
      <h2>5. Previsione turni</h2>
      <p className="nota">
        Turni da 8 ore (6–14, 14–22, 22–6), dal turno in corso alle prossime 24 ore. Le scorte sono il pallet in uso più i
        livelli impilati. Il consumo parte dall&apos;avvio registrato o da adesso ed è considerato continuo.
      </p>

      {pallets.length === 0 && <p className="nota">Aggiungi dei pallet e imposta i consumi nella scheda Tempi.</p>}

      {pallets.length > 0 &&
        turni.map((t, i) => {
          const righe = previsioneTurno(pallets, macchine, t, adesso);
          const inCorso = i === 0 && adesso >= t.inizio;
          const totale = righe.reduce(
            (s, r) => ({ pezzi: s.pezzi + r.pezzi, pallet: s.pallet + r.palletNecessari, mancanti: s.mancanti + r.mancanti }),
            { pezzi: 0, pallet: 0, mancanti: 0 },
          );

          return (
            <div key={t.inizio} className="scheda-elemento">
              <h3>
                {nomeTurno(t)} {formattaOrario(t.inizio, t.inizio)}–{formattaOrario(t.fine, t.fine)}{' '}
                <span className="testo-tenue">· {giornoTurno(t, adesso)}</span>
              </h3>
              {inCorso && (
                <p className="nota">In corso: restano {formattaDurata((t.fine - adesso) / 3600000)}. I valori contano solo il tempo rimanente.</p>
              )}

              {righe.length === 0 ? (
                <p className="nota">Nessun consumo previsto in questo turno.</p>
              ) : (
                <table className="tabella tabella-dati">
                  <thead>
                    <tr>
                      <th>Macchinario</th>
                      <th>Pezzi</th>
                      <th>Pallet</th>
                      <th>Scorte</th>
                    </tr>
                  </thead>
                  <tbody>
                    {righe.map((r) => (
                      <tr key={r.id ?? 'nessuna'}>
                        <td>
                          <span className="pallino" style={{ background: r.colore }} />
                          {r.nome}
                          {r.senzaDati > 0 && <div className="testo-tenue">{r.senzaDati} pallet senza consumi</div>}
                        </td>
                        <td>{Math.round(r.pezzi).toLocaleString('it-IT')}</td>
                        <td>{formattaDecimale(r.palletNecessari)}</td>
                        <td>
                          {r.mancanti > 0.05 ? (
                            <span className="testo-rosso">
                              {r.fineScorte !== null && r.fineScorte <= t.inizio
                                ? 'Già esaurite'
                                : `Finiscono alle ${formattaOrario(r.fineScorte ?? t.inizio, adesso)}`}
                              {r.palletFineScorte !== null && ` (P${r.palletFineScorte})`}
                              <br />
                              mancano {formattaDecimale(r.mancanti)} pallet
                            </span>
                          ) : (
                            <span className="testo-verde">Coperto</span>
                          )}
                        </td>
                      </tr>
                    ))}
                    <tr className="riga-totale">
                      <td>Totale</td>
                      <td>{Math.round(totale.pezzi).toLocaleString('it-IT')}</td>
                      <td>{formattaDecimale(totale.pallet)}</td>
                      <td className={totale.mancanti > 0.05 ? 'testo-rosso' : 'testo-verde'}>
                        {totale.mancanti > 0.05 ? `−${formattaDecimale(totale.mancanti)} pallet` : 'OK'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              )}
            </div>
          );
        })}
    </section>
  );
}
