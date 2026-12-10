'use client';
// Pannello dell'area: forma, misure, disegno libero, spostamento, coordinate e superficie.
import { useState } from 'react';
import CampoNumero from '@/components/ui/CampoNumero';
import Pulsante from '@/components/ui/Pulsante';
import { areaPoligono, perimetro } from '@/lib/geometria';
import { formattaM, formattaM2 } from '@/lib/formato';
import { useLayoutStore } from '@/store/useLayoutStore';
import type { FormaArea } from '@/types/layout';
import TabellaCoordinate from './TabellaCoordinate';

const FORME: { valore: FormaArea; etichetta: string }[] = [
  { valore: 'rettangolo', etichetta: 'Rettangolo' },
  { valore: 'L', etichetta: 'Forma a L' },
  { valore: 'poligono', etichetta: 'Poligono libero' },
];

export default function PannelloArea() {
  const area = useLayoutStore((s) => s.area);
  const dimRett = useLayoutStore((s) => s.dimRett);
  const dimL = useLayoutStore((s) => s.dimL);
  const modalita = useLayoutStore((s) => s.modalita);
  const bozza = useLayoutStore((s) => s.bozza);
  const impostaForma = useLayoutStore((s) => s.impostaForma);
  const impostaDimRett = useLayoutStore((s) => s.impostaDimRett);
  const impostaDimL = useLayoutStore((s) => s.impostaDimL);
  const iniziaDisegno = useLayoutStore((s) => s.iniziaDisegno);
  const chiudiBozza = useLayoutStore((s) => s.chiudiBozza);
  const annullaDisegno = useLayoutStore((s) => s.annullaDisegno);
  const avviaSpostamentoArea = useLayoutStore((s) => s.avviaSpostamentoArea);
  const terminaSpostamentoArea = useLayoutStore((s) => s.terminaSpostamentoArea);
  const spostaConElementi = useLayoutStore((s) => s.spostaConElementi);
  const impostaSpostaConElementi = useLayoutStore((s) => s.impostaSpostaConElementi);
  const spostaArea = useLayoutStore((s) => s.spostaArea);

  // Spostamento preciso in cm
  const [spostamento, setSpostamento] = useState({ dx: 0, dy: 0 });
  const inSpostamento = modalita === 'spostaArea';

  const inDisegno = modalita === 'disegnaArea';

  return (
    <section className="sezione">
      <h2>1. Perimetro dell&apos;area</h2>

      {/* Scelta della forma */}
      <div className="gruppo-pulsanti">
        {FORME.map((f) => (
          <Pulsante
            key={f.valore}
            attivo={area.forma === f.valore}
            disabled={inDisegno}
            onClick={() => impostaForma(f.valore)}
          >
            {f.etichetta}
          </Pulsante>
        ))}
      </div>

      {/* Misure in base alla forma */}
      {area.forma === 'rettangolo' && (
        <div className="griglia-campi">
          <CampoNumero etichetta="Larghezza" unita="cm" min={1} valore={dimRett.larghezza} onCambia={(larghezza) => impostaDimRett({ larghezza })} />
          <CampoNumero etichetta="Altezza" unita="cm" min={1} valore={dimRett.altezza} onCambia={(altezza) => impostaDimRett({ altezza })} />
        </div>
      )}

      {area.forma === 'L' && (
        <div className="griglia-campi">
          <CampoNumero etichetta="Larghezza totale" unita="cm" min={1} valore={dimL.larghezza} onCambia={(larghezza) => impostaDimL({ larghezza })} />
          <CampoNumero etichetta="Altezza totale" unita="cm" min={1} valore={dimL.altezza} onCambia={(altezza) => impostaDimL({ altezza })} />
          <CampoNumero etichetta="Larghezza braccio verticale" unita="cm" min={1} valore={dimL.larghezzaBraccio} onCambia={(larghezzaBraccio) => impostaDimL({ larghezzaBraccio })} />
          <CampoNumero etichetta="Altezza braccio orizzontale" unita="cm" min={1} valore={dimL.altezzaBraccio} onCambia={(altezzaBraccio) => impostaDimL({ altezzaBraccio })} />
        </div>
      )}

      {area.forma === 'poligono' && (
        <div className="gruppo-pulsanti">
          {!inDisegno ? (
            <Pulsante variante="primario" onClick={iniziaDisegno}>
              Disegna nuovo poligono
            </Pulsante>
          ) : (
            <>
              <Pulsante variante="primario" disabled={bozza.length < 3} onClick={chiudiBozza}>
                Chiudi poligono ({bozza.length} vertici)
              </Pulsante>
              <Pulsante onClick={annullaDisegno}>Annulla</Pulsante>
            </>
          )}
        </div>
      )}

      <p className="nota">
        Trascina i vertici sul disegno per modificarli: l&apos;area diventa un poligono libero.
      </p>

      {/* Spostamento dell'intera area */}
      <h3>Sposta area</h3>
      <label className="barra-campo">
        <input type="checkbox" checked={spostaConElementi} onChange={(e) => impostaSpostaConElementi(e.target.checked)} />
        Sposta insieme pallet e macchinari
      </label>
      <div className="gruppo-pulsanti spazio-sopra">
        {!inSpostamento ? (
          <Pulsante variante="primario" disabled={inDisegno} onClick={avviaSpostamentoArea}>
            ✥ Sposta sul disegno
          </Pulsante>
        ) : (
          <Pulsante variante="primario" onClick={terminaSpostamentoArea}>
            Fine spostamento
          </Pulsante>
        )}
      </div>
      <div className="griglia-campi">
        <CampoNumero etichetta="Sposta in orizzontale (→ +)" unita="cm" valore={spostamento.dx} onCambia={(dx) => setSpostamento({ ...spostamento, dx })} />
        <CampoNumero etichetta="Sposta in verticale (↓ +)" unita="cm" valore={spostamento.dy} onCambia={(dy) => setSpostamento({ ...spostamento, dy })} />
      </div>
      <div className="gruppo-pulsanti spazio-sopra">
        <Pulsante
          disabled={inDisegno || (spostamento.dx === 0 && spostamento.dy === 0)}
          onClick={() => {
            spostaArea(spostamento.dx, spostamento.dy);
            setSpostamento({ dx: 0, dy: 0 });
          }}
        >
          Applica spostamento
        </Pulsante>
      </div>

      {/* Riepilogo misure */}
      <dl className="riepilogo">
        <div>
          <dt>Superficie</dt>
          <dd>{formattaM2(areaPoligono(area.vertici))}</dd>
        </div>
        <div>
          <dt>Perimetro</dt>
          <dd>{formattaM(perimetro(area.vertici))}</dd>
        </div>
        <div>
          <dt>Lati</dt>
          <dd>{area.vertici.length}</dd>
        </div>
      </dl>

      <h3>Coordinate dei vertici</h3>
      <TabellaCoordinate />
    </section>
  );
}
