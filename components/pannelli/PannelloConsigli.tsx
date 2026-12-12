'use client';
// Pannello consigli: movimentazioni, ingombri e layout consigliato FIFO (applicabile in un nuovo foglio).
import { useEffect, useMemo, useState } from 'react';
import CampoNumero from '@/components/ui/CampoNumero';
import Pulsante from '@/components/ui/Pulsante';
import { calcolaConflitti, formatoDi } from '@/lib/elementi';
import { analizzaFlussi, layoutConsigliato, percorsoTotale, spazioManovra, type LayoutConsigliato } from '@/lib/flussi';
import { areaPoligono } from '@/lib/geometria';
import { useFogliStore } from '@/store/useFogliStore';
import { useLayoutStore } from '@/store/useLayoutStore';
import type { Progetto } from '@/types/layout';

const metri = (m: number) => `${m.toLocaleString('it-IT', { maximumFractionDigits: m < 10 ? 1 : 0 })} m`;
const DISTANZA_LONTANA_M = 5; // oltre questa distanza dall'ingresso un pallet viene segnalato

export default function PannelloConsigli() {
  const area = useLayoutStore((s) => s.area);
  const dimRett = useLayoutStore((s) => s.dimRett);
  const dimL = useLayoutStore((s) => s.dimL);
  const impostazioni = useLayoutStore((s) => s.impostazioni);
  const formati = useLayoutStore((s) => s.formati);
  const pallets = useLayoutStore((s) => s.pallets);
  const macchine = useLayoutStore((s) => s.macchine);
  const zoneVietate = useLayoutStore((s) => s.zoneVietate);
  const impostaSpazioManovra = useLayoutStore((s) => s.impostaSpazioManovra);
  const importaFoglio = useFogliStore((s) => s.importaFoglio);
  const nomeFoglio = useFogliStore((s) => s.fogli.find((f) => f.id === s.attivoId)?.nome ?? 'Progetto');

  const progetto: Progetto = useMemo(
    () => ({ versione: 2, area, dimRett, dimL, impostazioni, formati, pallets, macchine, zoneVietate }),
    [area, dimRett, dimL, impostazioni, formati, pallets, macchine, zoneVietate],
  );
  const manovra = spazioManovra(progetto);

  // Analisi del layout attuale (veloce: si aggiorna a ogni modifica)
  const analisi = useMemo(() => analizzaFlussi(progetto), [progetto]);
  const conflitti = useMemo(
    () => calcolaConflitti(area.vertici, pallets, macchine, formati, zoneVietate),
    [area, pallets, macchine, formati, zoneVietate],
  );

  // Layout consigliato: si calcola a richiesta (la ricerca dei posti può richiedere qualche istante)
  const [consigliato, setConsigliato] = useState<LayoutConsigliato | null>(null);
  const [inCalcolo, setInCalcolo] = useState(false);
  useEffect(() => setConsigliato(null), [progetto]); // il risultato vale solo per il layout da cui è partito
  const calcola = () => {
    setInCalcolo(true);
    // Lascia disegnare "Calcolo in corso…" prima di partire
    setTimeout(() => {
      setConsigliato(layoutConsigliato(progetto));
      setInCalcolo(false);
    }, 30);
  };

  const percorsoAttuale = percorsoTotale(analisi);
  const percorsoNuovo = consigliato ? percorsoTotale(analizzaFlussi(consigliato.progetto)) : null;
  const risparmio = percorsoNuovo !== null && percorsoAttuale > 0 ? (1 - percorsoNuovo / percorsoAttuale) * 100 : 0;

  // Ingombri: superficie occupata da pallet e macchinari
  const superficieArea = areaPoligono(area.vertici);
  const occupata =
    pallets.reduce((s, p) => {
      const f = formatoDi(p, formati);
      return s + f.larghezza * f.profondita;
    }, 0) +
    macchine.reduce((s, m) => s + (m.forma === 'poligono' && m.vertici.length >= 3 ? areaPoligono(m.vertici) : m.larghezza * m.profondita), 0);

  // Elenco dei consigli
  const consigli: { testo: string; livello: 'avviso' | 'info' }[] = [];
  if (conflitti.size > 0) consigli.push({ livello: 'avviso', testo: `${conflitti.size} elementi hanno il bordo rosso: sistemali prima di tutto.` });
  for (const a of analisi) {
    const m = a.macchina;
    if (!m.ingresso) consigli.push({ livello: 'info', testo: `${m.nome}: imposta il lato di ingresso merce (scheda Macchine) per calcolare i percorsi.` });
    if (!m.uscita) consigli.push({ livello: 'info', testo: `${m.nome}: imposta il lato di uscita merce (scheda Macchine).` });
    if (a.uscitaLibera === false)
      consigli.push({ livello: 'avviso', testo: `${m.nome}: davanti all'uscita non c'è spazio libero per appoggiare un pallet prodotto.` });
    if (!m.totalePezzi) consigli.push({ livello: 'info', testo: `${m.nome}: senza "totale pezzi da fare" le movimentazioni sono calcolate su un turno di 8 h.` });
    for (const r of a.righe) {
      if (r.pallet.pezziPerPallet <= 0)
        consigli.push({ livello: 'info', testo: `P${r.pallet.numero}: imposta i pezzi per pallet (scheda Tempi) per contare le movimentazioni.` });
      else if (m.ingresso && r.distanzaM > DISTANZA_LONTANA_M)
        consigli.push({
          livello: 'avviso',
          testo: `P${r.pallet.numero} è a ${metri(r.distanzaM)} dall'ingresso di ${m.nome}: ${r.movimenti} movimentazioni, ${metri(r.percorsoM)} di percorso.`,
        });
      // FIFO e pallet impilati: si preleva per forza quello sopra, cioè l'ultimo arrivato
      if (r.pallet.livelli > 1)
        consigli.push({
          livello: 'avviso',
          testo: `P${r.pallet.numero} è impilato su ${r.pallet.livelli} livelli: con il FIFO si dovrebbe lavorare per primo quello sotto, ma si preleva quello sopra (l'ultimo arrivato). Il FIFO non è garantito.`,
        });
    }
  }
  const nonAssegnati = pallets.filter((p) => !macchine.some((m) => m.id === p.macchinaId)).length;
  if (nonAssegnati > 0) consigli.push({ livello: 'info', testo: `${nonAssegnati} pallet senza macchinario: non entrano nel calcolo dei percorsi.` });

  return (
    <section className="sezione">
      <h2>6. Consigli</h2>
      <p className="nota">
        La merce in entrata si lavora con il metodo <strong>FIFO</strong>: il primo pallet arrivato è il primo a essere
        lavorato. Il layout consigliato mette il pallet in uso davanti all&apos;ingresso della macchina e la scorta in una zona
        separata, nel punto libero più comodo, con il pallet più vecchio nel posto più vicino. Attorno a pallet, scorte e
        macchine lascia libero lo spazio di manovra dell&apos;operatore.
      </p>

      {macchine.length === 0 ? (
        <p className="nota">Aggiungi macchinari e pallet per ricevere consigli.</p>
      ) : (
        <>
          <div className="griglia-campi">
            <CampoNumero
              etichetta="Spazio di manovra operatore"
              unita="cm"
              min={0}
              valore={manovra}
              onCambia={(cm) => impostaSpazioManovra(cm)}
            />
          </div>
          <p className="nota">Indicativo: 80 cm a piedi, 120 cm con transpallet manuale, 200 cm o più con carrello elevatore.</p>

          {/* Calcolo e confronto attuale / consigliato */}
          <div className="gruppo-pulsanti spazio-sopra">
            <Pulsante variante="primario" disabled={inCalcolo} onClick={calcola}>
              {inCalcolo ? 'Calcolo in corso…' : consigliato ? 'Ricalcola layout consigliato' : 'Calcola layout consigliato'}
            </Pulsante>
          </div>

          <dl className="riepilogo">
            <div>
              <dt>Percorso attuale</dt>
              <dd>{metri(percorsoAttuale)}</dd>
            </div>
            <div>
              <dt>Consigliato</dt>
              <dd className={percorsoNuovo !== null && percorsoNuovo < percorsoAttuale ? 'testo-verde' : undefined}>
                {percorsoNuovo === null ? '—' : metri(percorsoNuovo)}
              </dd>
            </div>
            <div>
              <dt>Risparmio</dt>
              <dd>{risparmio > 0.5 ? `−${Math.round(risparmio)}%` : '—'}</dd>
            </div>
          </dl>

          {consigliato && (
            <>
              <h3>Layout consigliato (FIFO)</h3>
              {consigliato.piani.length === 0 ? (
                <p className="nota">
                  Nessuna macchina ha lato di ingresso e pallet assegnati: imposta l&apos;ingresso nella scheda Macchine e il
                  macchinario dei pallet nella scheda Tempi.
                </p>
              ) : (
                <ul className="elenco-consigli">
                  {consigliato.piani.map((pi) => (
                    <li key={pi.macchina.id} className={pi.nonSistemati > 0 ? 'consiglio-avviso' : undefined}>
                      <strong>{pi.macchina.nome}</strong>: in uso P{pi.inUso?.numero} davanti all&apos;ingresso
                      {pi.scorta.length > 0 &&
                        (pi.scortaDistanzaM !== null
                          ? ` · zona scorta di ${pi.scorta.length} pallet a ${metri(pi.scortaDistanzaM)} (ordine di prelievo: ${pi.scorta.map((p) => `P${p.numero}`).join(' → ')})`
                          : ` · nessuno spazio libero per la zona scorta di ${pi.scorta.length} pallet`)}
                      {pi.nonSistemati > 0 && ` · ${pi.nonSistemati} pallet restano dove sono: libera spazio o riduci la manovra`}
                    </li>
                  ))}
                </ul>
              )}
              <div className="gruppo-pulsanti spazio-sopra">
                <Pulsante
                  variante="primario"
                  disabled={consigliato.spostati === 0}
                  onClick={() => importaFoglio(consigliato.progetto, `${nomeFoglio} (consigliato)`)}
                >
                  Crea foglio con il layout consigliato
                </Pulsante>
              </div>
              <p className="nota">
                {consigliato.spostati > 0
                  ? `Sposta ${consigliato.spostati} pallet. Si apre in un nuovo foglio: questo progetto non cambia.`
                  : 'Il layout attuale è già il migliore che riesco a trovare.'}{' '}
                I macchinari non vengono spostati.
              </p>
            </>
          )}

          {/* Movimentazioni per macchina */}
          <h3>Movimentazioni per macchina</h3>
          <table className="tabella tabella-dati">
            <thead>
              <tr>
                <th>Macchina</th>
                <th>Pallet IN</th>
                <th>Percorso</th>
                <th>Pallet OUT</th>
              </tr>
            </thead>
            <tbody>
              {analisi.map((a) => (
                <tr key={a.macchina.id}>
                  <td>
                    <span className="pallino" style={{ background: a.macchina.colore }} />
                    {a.macchina.nome}
                    <div className="testo-tenue">{a.base === 'totale' ? 'sul totale pezzi' : 'per turno 8 h'}</div>
                  </td>
                  <td>{a.righe.reduce((s, r) => s + r.movimenti, 0)}</td>
                  <td>{a.macchina.ingresso ? metri(a.percorsoM) : '—'}</td>
                  <td>
                    {a.palletUscita ?? '—'}
                    {a.uscitaLibera === false && <div className="testo-rosso">uscita bloccata</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Ingombri */}
          <h3>Ingombri</h3>
          <p className="nota">
            Pallet e macchinari occupano {(occupata / 10000).toLocaleString('it-IT', { maximumFractionDigits: 1 })} m² su{' '}
            {(superficieArea / 10000).toLocaleString('it-IT', { maximumFractionDigits: 1 })} m² (
            {superficieArea > 0 ? Math.round((occupata / superficieArea) * 100) : 0}% dell&apos;area); restano liberi per i
            passaggi {(Math.max(0, superficieArea - occupata) / 10000).toLocaleString('it-IT', { maximumFractionDigits: 1 })} m².
          </p>

          {/* Consigli puntuali */}
          <h3>Consigli</h3>
          {consigli.length === 0 ? (
            <p className="testo-verde">Nessun problema: il layout è in ordine.</p>
          ) : (
            <ul className="elenco-consigli">
              {consigli.map((c, i) => (
                <li key={i} className={c.livello === 'avviso' ? 'consiglio-avviso' : undefined}>
                  {c.livello === 'avviso' ? '⚠ ' : '💡 '}
                  {c.testo}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
