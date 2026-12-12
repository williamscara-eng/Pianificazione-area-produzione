'use client';
// Pannello macchinari: elenco, aggiunta e modifica di nome, colore, forma e zona di rispetto.
import CampoNumero from '@/components/ui/CampoNumero';
import CampoTesto from '@/components/ui/CampoTesto';
import Pulsante from '@/components/ui/Pulsante';
import TabellaVertici from '@/components/ui/TabellaVertici';
import { verticiLocaliMacchina } from '@/lib/elementi';
import { efficienzaMacchina } from '@/lib/fermi';
import { LATI } from '@/lib/flussi';
import { capacitaPezziOra, produzioneDi } from '@/lib/produzione';
import { formattaDurata } from '@/lib/tempi';
import { inserisciMedio } from '@/lib/poligoni';
import { useConflitti } from '@/lib/useConflitti';
import { useLayoutStore } from '@/store/useLayoutStore';
import type { Lato, Macchina } from '@/types/layout';
import AvvisiElemento from './AvvisiElemento';

export default function PannelloMacchine() {
  const macchine = useLayoutStore((s) => s.macchine);
  const selezione = useLayoutStore((s) => s.selezione);
  const aggiungiMacchina = useLayoutStore((s) => s.aggiungiMacchina);
  const aggiornaMacchina = useLayoutStore((s) => s.aggiornaMacchina);
  const seleziona = useLayoutStore((s) => s.seleziona);
  const ruota = useLayoutStore((s) => s.ruotaSelezione);
  const duplica = useLayoutStore((s) => s.duplicaSelezione);
  const elimina = useLayoutStore((s) => s.eliminaSelezione);
  const conflitti = useConflitti();

  const m = selezione?.tipo === 'macchina' ? macchine.find((x) => x.id === selezione.id) : undefined;

  return (
    <section className="sezione">
      <h2>3. Macchinari</h2>
      <div className="gruppo-pulsanti">
        <Pulsante variante="primario" onClick={aggiungiMacchina}>
          + Aggiungi macchinario
        </Pulsante>
      </div>

      {/* Elenco: tocca per selezionare */}
      {macchine.length > 0 && (
        <ul className="elenco">
          {macchine.map((x) => (
            <li key={x.id}>
              <button
                type="button"
                className={`voce-elenco ${selezione?.id === x.id ? 'voce-attiva' : ''}`}
                onClick={() => seleziona({ tipo: 'macchina', id: x.id })}
              >
                <span className="pallino" style={{ background: x.colore }} />
                {x.nome}
                {conflitti.has(x.id) && <span className="testo-rosso"> ⚠</span>}
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Macchinario selezionato */}
      {m && (
        <div className="scheda-elemento">
          <h3>{m.nome}</h3>
          <div className="griglia-campi">
            <CampoTesto etichetta="Nome" valore={m.nome} onCambia={(nome) => aggiornaMacchina(m.id, { nome })} />
            <CampoTesto etichetta="Colore" tipo="color" valore={m.colore} onCambia={(colore) => aggiornaMacchina(m.id, { colore })} />
          </div>

          <div className="gruppo-pulsanti spazio-sopra">
            <Pulsante attivo={m.forma === 'rettangolo'} onClick={() => aggiornaMacchina(m.id, { forma: 'rettangolo' })}>
              Rettangolo
            </Pulsante>
            <Pulsante
              attivo={m.forma === 'poligono'}
              onClick={() =>
                // Il poligono parte dalla forma attuale, così non si perde nulla
                aggiornaMacchina(m.id, { forma: 'poligono', vertici: m.vertici.length >= 3 ? m.vertici : verticiLocaliMacchina(m) })
              }
            >
              Poligono
            </Pulsante>
          </div>

          {m.forma === 'rettangolo' ? (
            <div className="griglia-campi">
              <CampoNumero etichetta="Larghezza" unita="cm" min={1} valore={m.larghezza} onCambia={(larghezza) => aggiornaMacchina(m.id, { larghezza })} />
              <CampoNumero etichetta="Profondità" unita="cm" min={1} valore={m.profondita} onCambia={(profondita) => aggiornaMacchina(m.id, { profondita })} />
            </div>
          ) : (
            <>
              <p className="nota">Vertici del perimetro della macchina (coordinate proprie, in cm).</p>
              <TabellaVertici
                vertici={m.vertici}
                onCambia={(i, p) => aggiornaMacchina(m.id, { vertici: m.vertici.map((v, j) => (j === i ? p : v)) })}
                onInserisci={(i) => aggiornaMacchina(m.id, { vertici: inserisciMedio(m.vertici, i) })}
                onRimuovi={(i) => m.vertici.length > 3 && aggiornaMacchina(m.id, { vertici: m.vertici.filter((_, j) => j !== i) })}
              />
            </>
          )}

          <div className="griglia-campi spazio-sopra">
            <CampoNumero
              etichetta="Zona di rispetto (0 = nessuna)"
              unita="cm"
              min={0}
              valore={m.zonaRispetto}
              onCambia={(zonaRispetto) => aggiornaMacchina(m.id, { zonaRispetto })}
            />
          </div>

          {/* Flusso della merce e quantità da produrre */}
          <h3 className="spazio-sopra">Merce in/out</h3>
          <div className="griglia-campi">
            <SceltaLato etichetta="Ingresso merce (IN)" valore={m.ingresso} onCambia={(ingresso) => aggiornaMacchina(m.id, { ingresso })} />
            <SceltaLato etichetta="Uscita merce (OUT)" valore={m.uscita} onCambia={(uscita) => aggiornaMacchina(m.id, { uscita })} />
            <CampoNumero
              etichetta="Totale pezzi da fare"
              unita="pz"
              min={0}
              valore={m.totalePezzi ?? 0}
              onCambia={(totalePezzi) => aggiornaMacchina(m.id, { totalePezzi: Math.round(totalePezzi) })}
            />
          </div>
          <p className="nota">
            Sul disegno: freccia verde = ingresso, arancione = uscita (i lati ruotano con la macchina).
          </p>
          <StimaTotale macchina={m} />

          <div className="gruppo-pulsanti spazio-sopra">
            <Pulsante onClick={ruota}>⟳ Ruota 90°</Pulsante>
            <Pulsante onClick={duplica}>⧉ Duplica</Pulsante>
            <Pulsante variante="pericolo" onClick={elimina}>
              Elimina
            </Pulsante>
          </div>
          <AvvisiElemento motivi={conflitti.get(m.id)} />
        </div>
      )}
    </section>
  );
}

/** Scelta del lato di ingresso o uscita della merce. */
function SceltaLato({ etichetta, valore, onCambia }: { etichetta: string; valore?: Lato; onCambia: (lato: Lato | undefined) => void }) {
  return (
    <label className="campo">
      <span className="campo-etichetta">{etichetta}</span>
      <select value={valore ?? ''} onChange={(e) => onCambia((e.target.value || undefined) as Lato | undefined)}>
        <option value="">— non impostato —</option>
        {LATI.map((l) => (
          <option key={l.valore} value={l.valore}>
            {l.etichetta}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Tempo previsto per fare il totale dei pezzi, con la capacità effettiva (fermi compresi). */
function StimaTotale({ macchina: m }: { macchina: Macchina }) {
  if (!m.totalePezzi || m.totalePezzi <= 0) return null;
  const pezziOra = capacitaPezziOra(produzioneDi(m), efficienzaMacchina(m));
  if (pezziOra <= 0) {
    return <p className="nota">Imposta la capacità nella scheda Produzione per stimare il tempo necessario.</p>;
  }
  const ore = m.totalePezzi / pezziOra;
  const perPallet = produzioneDi(m).pezziPerPallet;
  return (
    <p className="nota">
      {m.totalePezzi.toLocaleString('it-IT')} pz → circa {formattaDurata(ore)} di lavoro ({(ore / 8).toLocaleString('it-IT', { maximumFractionDigits: 1 })}{' '}
      turni da 8 h, fermi compresi)
      {perPallet > 0 && ` · ${Math.ceil(m.totalePezzi / perPallet)} pallet in uscita`}
    </p>
  );
}
