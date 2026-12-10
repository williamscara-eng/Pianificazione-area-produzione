'use client';
// Pannello pallet: aggiunta per formato, modifica del selezionato, contatori e formati personalizzati.
import { useState } from 'react';
import CampoNumero from '@/components/ui/CampoNumero';
import CampoTesto from '@/components/ui/CampoTesto';
import Pulsante from '@/components/ui/Pulsante';
import { formattaM2 } from '@/lib/formato';
import { areaPoligono } from '@/lib/geometria';
import { useConflitti } from '@/lib/useConflitti';
import { useLayoutStore } from '@/store/useLayoutStore';
import AvvisiElemento from './AvvisiElemento';

export default function PannelloPallet() {
  const formati = useLayoutStore((s) => s.formati);
  const pallets = useLayoutStore((s) => s.pallets);
  const area = useLayoutStore((s) => s.area.vertici);
  const selezione = useLayoutStore((s) => s.selezione);
  const aggiungiPallet = useLayoutStore((s) => s.aggiungiPallet);
  const aggiornaPallet = useLayoutStore((s) => s.aggiornaPallet);
  const aggiungiFormato = useLayoutStore((s) => s.aggiungiFormato);
  const eliminaFormato = useLayoutStore((s) => s.eliminaFormato);
  const ruota = useLayoutStore((s) => s.ruotaSelezione);
  const duplica = useLayoutStore((s) => s.duplicaSelezione);
  const elimina = useLayoutStore((s) => s.eliminaSelezione);
  const conflitti = useConflitti();

  // Dati del nuovo formato personalizzato
  const [nuovo, setNuovo] = useState({ nome: '', larghezza: 120, profondita: 120 });

  const selezionato = selezione?.tipo === 'pallet' ? pallets.find((p) => p.id === selezione.id) : undefined;

  // Contatori per formato: posizioni a terra, pallet totali (con i livelli), superficie occupata
  const righe = formati.map((f) => {
    const diFormato = pallets.filter((p) => p.formatoId === f.id);
    return {
      formato: f,
      posizioni: diFormato.length,
      totali: diFormato.reduce((s, p) => s + p.livelli, 0),
      superficie: diFormato.length * f.larghezza * f.profondita,
    };
  });
  const totale = righe.reduce(
    (t, r) => ({ posizioni: t.posizioni + r.posizioni, totali: t.totali + r.totali, superficie: t.superficie + r.superficie }),
    { posizioni: 0, totali: 0, superficie: 0 },
  );
  const superficieArea = areaPoligono(area);
  const inConflitto = pallets.filter((p) => conflitti.has(p.id)).length;

  return (
    <section className="sezione">
      <h2>2. Pallet</h2>

      <div className="gruppo-pulsanti">
        {formati.map((f) => (
          <Pulsante key={f.id} variante="primario" onClick={() => aggiungiPallet(f.id)}>
            + {f.nome}
          </Pulsante>
        ))}
      </div>
      <p className="nota">Il nuovo pallet compare al centro della vista. Trascinalo per posarlo; tocca un pallet per selezionarlo.</p>

      {/* Pallet selezionato */}
      {selezionato && (
        <div className="scheda-elemento">
          <h3>Pallet P{selezionato.numero}</h3>
          <div className="griglia-campi">
            <label className="campo">
              <span className="campo-etichetta">Formato</span>
              <select value={selezionato.formatoId} onChange={(e) => aggiornaPallet(selezionato.id, { formatoId: e.target.value })}>
                {formati.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.nome}
                  </option>
                ))}
              </select>
            </label>
            <CampoNumero
              etichetta="Livelli impilati"
              min={1}
              valore={selezionato.livelli}
              onCambia={(n) => aggiornaPallet(selezionato.id, { livelli: Math.max(1, Math.round(n)) })}
            />
          </div>
          <div className="gruppo-pulsanti">
            <Pulsante onClick={ruota}>⟳ Ruota 90°</Pulsante>
            <Pulsante onClick={duplica}>⧉ Duplica</Pulsante>
            <Pulsante variante="pericolo" onClick={elimina}>
              Elimina
            </Pulsante>
          </div>
          <AvvisiElemento motivi={conflitti.get(selezionato.id)} />
        </div>
      )}

      {/* Contatori */}
      <h3>Riepilogo</h3>
      <table className="tabella tabella-dati">
        <thead>
          <tr>
            <th>Formato</th>
            <th>Posizioni</th>
            <th>Pallet</th>
            <th>Superficie</th>
          </tr>
        </thead>
        <tbody>
          {righe.map((r) => (
            <tr key={r.formato.id}>
              <td>{r.formato.nome}</td>
              <td>{r.posizioni}</td>
              <td>{r.totali}</td>
              <td>{formattaM2(r.superficie)}</td>
            </tr>
          ))}
          <tr className="riga-totale">
            <td>Totale</td>
            <td>{totale.posizioni}</td>
            <td>{totale.totali}</td>
            <td>{formattaM2(totale.superficie)}</td>
          </tr>
        </tbody>
      </table>
      <p className="nota">
        Posizioni = pallet a terra; Pallet = contando i livelli impilati. Superficie occupata:{' '}
        {superficieArea > 0 ? `${((totale.superficie / superficieArea) * 100).toFixed(1).replace('.', ',')}%` : '—'} dell&apos;area.
        {inConflitto > 0 && <strong className="testo-rosso"> {inConflitto} pallet con bordo rosso.</strong>}
      </p>

      {/* Formati */}
      <h3>Formati</h3>
      <ul className="elenco">
        {formati.map((f) => (
          <li key={f.id}>
            <span>
              {f.nome} <span className="testo-tenue">({f.larghezza}×{f.profondita} cm)</span>
            </span>
            {!f.predefinito && (
              <Pulsante
                variante="pericolo"
                disabled={pallets.some((p) => p.formatoId === f.id)}
                title="Si può eliminare solo se nessun pallet lo usa"
                onClick={() => eliminaFormato(f.id)}
              >
                ✕
              </Pulsante>
            )}
          </li>
        ))}
      </ul>
      <div className="griglia-campi">
        <CampoTesto etichetta="Nome nuovo formato" valore={nuovo.nome} onCambia={(nome) => setNuovo({ ...nuovo, nome })} />
        <span />
        <CampoNumero etichetta="Larghezza" unita="cm" min={1} valore={nuovo.larghezza} onCambia={(larghezza) => setNuovo({ ...nuovo, larghezza })} />
        <CampoNumero etichetta="Profondità" unita="cm" min={1} valore={nuovo.profondita} onCambia={(profondita) => setNuovo({ ...nuovo, profondita })} />
      </div>
      <div className="gruppo-pulsanti spazio-sopra">
        <Pulsante
          onClick={() => {
            aggiungiFormato(nuovo.nome, nuovo.larghezza, nuovo.profondita);
            setNuovo({ ...nuovo, nome: '' });
          }}
        >
          Aggiungi formato
        </Pulsante>
      </div>
    </section>
  );
}
