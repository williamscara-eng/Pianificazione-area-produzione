'use client';
// Pannello macchinari: elenco, aggiunta e modifica di nome, colore, forma e zona di rispetto.
import CampoNumero from '@/components/ui/CampoNumero';
import CampoTesto from '@/components/ui/CampoTesto';
import Pulsante from '@/components/ui/Pulsante';
import TabellaVertici from '@/components/ui/TabellaVertici';
import { verticiLocaliMacchina } from '@/lib/elementi';
import { inserisciMedio } from '@/lib/poligoni';
import { useConflitti } from '@/lib/useConflitti';
import { useLayoutStore } from '@/store/useLayoutStore';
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
