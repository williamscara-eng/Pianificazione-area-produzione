'use client';
// Canvas principale: zoom (rotella / pizzico), spostamento vista, disegno e modifica dell'area.
import { useEffect, useRef, useState } from 'react';
import Konva from 'konva';
import { Group, Layer, Stage } from 'react-konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import { impostaCentroVista } from '@/lib/centroVista';
import { formatoDi } from '@/lib/elementi';
import { boundingBox, distanza } from '@/lib/geometria';
import { snapPunto } from '@/lib/snap';
import { useConflitti } from '@/lib/useConflitti';
import { useDimensioni } from '@/lib/useDimensioni';
import { useLayoutStore } from '@/store/useLayoutStore';
import type { Punto, Vista } from '@/types/layout';
import AzioniSelezione from './AzioniSelezione';
import BarraSpostaArea from './BarraSpostaArea';
import BozzaPoligono from './BozzaPoligono';
import Griglia from './Griglia';
import MacchinaShape from './MacchinaShape';
import PalletShape from './PalletShape';
import Perimetro from './Perimetro';
import QuoteLati from './QuoteLati';
import ZonaVietataShape from './ZonaVietataShape';

// Necessario per gestire il pizzico a due dita durante il trascinamento
Konva.hitOnDragEnabled = true;
// Un clic con piccolo movimento non avvia il trascinamento della vista
Konva.dragDistance = 4;

const SCALA_MIN = 0.02; // px per cm
const SCALA_MAX = 10;
const FATTORE_ZOOM = 1.1;
const RAGGIO_CHIUSURA = 12; // px: distanza dal primo vertice per chiudere il poligono

const limita = (s: number) => Math.min(SCALA_MAX, Math.max(SCALA_MIN, s));

export default function Canvas() {
  const contenitoreRef = useRef<HTMLDivElement>(null);
  const { larghezza, altezza } = useDimensioni(contenitoreRef);
  const [vista, setVista] = useState<Vista>({ x: 40, y: 40, scala: 0.4 });
  const [cursore, setCursore] = useState<Punto | null>(null);
  const pizzicoRef = useRef<{ distanza: number; centro: Punto } | null>(null);

  const vertici = useLayoutStore((s) => s.area.vertici);
  const { grigliaCm, snap } = useLayoutStore((s) => s.impostazioni);
  const modalita = useLayoutStore((s) => s.modalita);
  const bozza = useLayoutStore((s) => s.bozza);
  const richiestaAdatta = useLayoutStore((s) => s.richiestaAdatta);
  const aggiungiPuntoBozza = useLayoutStore((s) => s.aggiungiPuntoBozza);
  const chiudiBozza = useLayoutStore((s) => s.chiudiBozza);
  const annullaDisegno = useLayoutStore((s) => s.annullaDisegno);
  const pallets = useLayoutStore((s) => s.pallets);
  const macchine = useLayoutStore((s) => s.macchine);
  const formati = useLayoutStore((s) => s.formati);
  const selezione = useLayoutStore((s) => s.selezione);
  const seleziona = useLayoutStore((s) => s.seleziona);
  const spostaConElementi = useLayoutStore((s) => s.spostaConElementi);
  const spostaArea = useLayoutStore((s) => s.spostaArea);
  const zoneVietate = useLayoutStore((s) => s.zoneVietate);
  const conflitti = useConflitti();

  const inDisegno = modalita === 'disegnaArea';
  const inSpostamento = modalita === 'spostaArea';
  const pronto = larghezza > 0 && altezza > 0;

  // Adatta la vista all'area: all'avvio e quando richiesto (pulsante, import, nuovo progetto)
  useEffect(() => {
    if (!pronto || vertici.length === 0) return;
    const b = boundingBox(vertici);
    const margine = 60;
    const scala = limita(
      Math.min(
        (larghezza - 2 * margine) / Math.max(b.larghezza, 1),
        (altezza - 2 * margine) / Math.max(b.altezza, 1),
      ),
    );
    setVista({
      scala,
      x: (larghezza - b.larghezza * scala) / 2 - b.minX * scala,
      y: (altezza - b.altezza * scala) / 2 - b.minY * scala,
    });
    // Volutamente non dipende da "vertici": la vista non deve cambiare mentre si trascina
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [richiestaAdatta, pronto]);

  // Memorizza il centro della vista: i nuovi pallet e macchinari compaiono lì
  useEffect(() => {
    if (!pronto) return;
    impostaCentroVista({ x: (larghezza / 2 - vista.x) / vista.scala, y: (altezza / 2 - vista.y) / vista.scala });
  }, [vista, larghezza, altezza, pronto]);

  // Tastiera: Invio o Esc chiudono lo spostamento dell'area
  const terminaSpostamentoArea = useLayoutStore((s) => s.terminaSpostamentoArea);
  useEffect(() => {
    if (!inSpostamento) return;
    const gestisci = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === 'Escape') terminaSpostamentoArea();
    };
    window.addEventListener('keydown', gestisci);
    return () => window.removeEventListener('keydown', gestisci);
  }, [inSpostamento, terminaSpostamentoArea]);

  // Tastiera: Invio chiude il poligono, Esc annulla il disegno
  useEffect(() => {
    if (!inDisegno) return;
    const gestisci = (e: KeyboardEvent) => {
      if (e.key === 'Enter') chiudiBozza();
      if (e.key === 'Escape') annullaDisegno();
    };
    window.addEventListener('keydown', gestisci);
    return () => window.removeEventListener('keydown', gestisci);
  }, [inDisegno, chiudiBozza, annullaDisegno]);

  /** Zoom con la rotella, centrato sul puntatore. */
  const gestisciRotella = (e: KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const stage = e.target.getStage();
    const puntatore = stage?.getPointerPosition();
    if (!puntatore) return;
    setVista((v) => {
      const mondo = { x: (puntatore.x - v.x) / v.scala, y: (puntatore.y - v.y) / v.scala };
      const scala = limita(e.evt.deltaY > 0 ? v.scala / FATTORE_ZOOM : v.scala * FATTORE_ZOOM);
      return { scala, x: puntatore.x - mondo.x * scala, y: puntatore.y - mondo.y * scala };
    });
  };

  /** Zoom e spostamento con due dita (pizzico). */
  const gestisciTouchMove = (e: KonvaEventObject<TouchEvent>) => {
    const tocchi = e.evt.touches;
    if (tocchi.length !== 2) return;
    e.evt.preventDefault();
    const stage = e.target.getStage();
    if (!stage) return;
    if (stage.isDragging()) stage.stopDrag();

    const rect = stage.container().getBoundingClientRect();
    const p1 = { x: tocchi[0].clientX - rect.left, y: tocchi[0].clientY - rect.top };
    const p2 = { x: tocchi[1].clientX - rect.left, y: tocchi[1].clientY - rect.top };
    const centro = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
    const dist = distanza(p1, p2);

    const precedente = pizzicoRef.current;
    pizzicoRef.current = { distanza: dist, centro };
    if (!precedente) return;

    setVista((v) => {
      const mondo = { x: (precedente.centro.x - v.x) / v.scala, y: (precedente.centro.y - v.y) / v.scala };
      const scala = limita(v.scala * (dist / precedente.distanza));
      return { scala, x: centro.x - mondo.x * scala, y: centro.y - mondo.y * scala };
    });
  };

  /** Posizione del puntatore in cm, agganciata alla griglia se lo snap è attivo. */
  const puntoMondo = (e: KonvaEventObject<Event>): Punto | null => {
    const p = e.target.getStage()?.getRelativePointerPosition();
    return p ? snapPunto(p, grigliaCm, snap) : null;
  };

  const vicinoAlPrimo = (p: Punto | null) =>
    !!p && bozza.length >= 3 && distanza(p, bozza[0]) * vista.scala < RAGGIO_CHIUSURA;

  /** Clic/tap: in modalità disegno aggiunge un vertice; altrimenti un clic sullo sfondo toglie la selezione. */
  const gestisciClic = (e: KonvaEventObject<Event>) => {
    if (!inDisegno) {
      if (e.target === e.target.getStage()) seleziona(null);
      return;
    }
    const p = puntoMondo(e);
    if (!p) return;
    if (vicinoAlPrimo(p)) chiudiBozza();
    else aggiungiPuntoBozza(p);
  };

  const cursoreCss = inDisegno ? 'crosshair' : 'grab';

  /** Macchinari e pallet; "trascinabili" = si possono spostare singolarmente. */
  const elementi = (trascinabili: boolean) => (
    <>
      {macchine.map((m) => (
        <MacchinaShape
          key={m.id}
          macchina={m}
          selezionata={selezione?.id === m.id}
          inConflitto={conflitti.has(m.id)}
          trascinabile={trascinabili}
        />
      ))}
      {pallets.map((p) => (
        <PalletShape
          key={p.id}
          pallet={p}
          formato={formatoDi(p, formati)}
          selezionato={selezione?.id === p.id}
          inConflitto={conflitti.has(p.id)}
          trascinabile={trascinabili}
        />
      ))}
    </>
  );

  return (
    <div ref={contenitoreRef} className="canvas-contenitore" style={{ cursor: cursoreCss }}>
      {pronto && (
        <Stage
          width={larghezza}
          height={altezza}
          x={vista.x}
          y={vista.y}
          scaleX={vista.scala}
          scaleY={vista.scala}
          draggable
          onWheel={gestisciRotella}
          onDragMove={(e) => {
            // Aggiorna la vista solo quando si trascina lo sfondo (non un vertice)
            const stage = e.target.getStage();
            if (stage && e.target === stage) setVista((v) => ({ ...v, x: stage.x(), y: stage.y() }));
          }}
          onTouchMove={gestisciTouchMove}
          onTouchEnd={() => (pizzicoRef.current = null)}
          onClick={gestisciClic}
          onTap={gestisciClic}
          onMouseMove={(e) => setCursore(puntoMondo(e))}
          onMouseLeave={() => setCursore(null)}
        >
          <Layer listening={false}>
            <Griglia vista={vista} larghezza={larghezza} altezza={altezza} passo={grigliaCm} />
          </Layer>
          <Layer>
            {/* In modalità "sposta area" questo gruppo si trascina tutto insieme */}
            <Group
              draggable={inSpostamento}
              onDragMove={(e) => {
                if (e.target !== e.currentTarget) return;
                e.target.position(snapPunto(e.target.position(), grigliaCm, snap));
              }}
              onDragEnd={(e) => {
                if (e.target !== e.currentTarget) return;
                // Applica lo spostamento ai dati e riporta il gruppo all'origine
                const { x, y } = e.target.position();
                e.target.position({ x: 0, y: 0 });
                spostaArea(x, y);
              }}
            >
              <Perimetro
                scala={vista.scala}
                modificabile={modalita === 'seleziona'}
                attenuato={inDisegno}
                afferrabile={inSpostamento}
              />
              {/* Zone vietate: fanno parte dell'area e si spostano con lei */}
              {zoneVietate.map((z) => (
                <ZonaVietataShape key={z.id} zona={z} scala={vista.scala} modificabile={modalita === 'seleziona'} />
              ))}
              {inSpostamento && spostaConElementi && elementi(false)}
              {!inDisegno && <QuoteLati vertici={vertici} scala={vista.scala} />}
            </Group>
            {!(inSpostamento && spostaConElementi) && elementi(!inDisegno && !inSpostamento)}
            {inDisegno && (
              <BozzaPoligono
                punti={bozza}
                cursore={cursore}
                scala={vista.scala}
                chiudibile={vicinoAlPrimo(cursore)}
              />
            )}
          </Layer>
        </Stage>
      )}

      <AzioniSelezione />
      <BarraSpostaArea />

      {/* Barra di stato: coordinate del cursore e scala */}
      <div className="canvas-info">
        {cursore ? `X ${Math.round(cursore.x)} · Y ${Math.round(cursore.y)} cm` : '—'}
        {' · '}1 m = {Math.round(vista.scala * 100)} px
        {inDisegno && ' · Clic per aggiungere vertici, clic sul primo o Invio per chiudere, Esc per annullare'}
      </div>
    </div>
  );
}
