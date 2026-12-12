'use client';
// Macchinario sul disegno: forma personalizzata, colore, nome e zona di rispetto tratteggiata.
import { Arrow, Group, Line, Text } from 'react-konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import { boundingBox } from '@/lib/geometria';
import { mezzoIngombro, verticiLocaliMacchina, zonaMacchina } from '@/lib/elementi';
import { latoLocale } from '@/lib/flussi';
import { centraVertici } from '@/lib/poligoni';
import { snapCentro } from '@/lib/snap';
import { useLayoutStore } from '@/store/useLayoutStore';
import type { Macchina } from '@/types/layout';

interface Props {
  macchina: Macchina;
  selezionata: boolean;
  inConflitto: boolean;
  trascinabile: boolean;
}

/** Aggiunge la trasparenza a un colore #rrggbb. */
const trasparente = (colore: string, alfa: string) => (/^#[0-9a-f]{6}$/i.test(colore) ? colore + alfa : colore);

export default function MacchinaShape({ macchina: m, selezionata, inConflitto, trascinabile }: Props) {
  const { grigliaCm, snap } = useLayoutStore((s) => s.impostazioni);
  const spostaElemento = useLayoutStore((s) => s.spostaElemento);
  const seleziona = useLayoutStore((s) => s.seleziona);

  const locali = verticiLocaliMacchina(m);
  const b = boundingBox(locali);
  const { mezzaL, mezzaA } = mezzoIngombro(b.larghezza, b.altezza, m.rotazione);
  const punti = centraVertici(locali).flatMap((v) => [v.x, v.y]);
  // La zona è calcolata nel mondo: la riporto relativa al centro della macchina
  const zona = zonaMacchina(m)?.flatMap((v) => [v.x - m.x, v.y - m.y]);
  const fontNome = Math.max(Math.min(b.larghezza, b.altezza) * 0.16, 8);

  const selezionaQuesta = (e: KonvaEventObject<Event>) => {
    e.cancelBubble = true;
    seleziona({ tipo: 'macchina', id: m.id });
  };

  return (
    <Group
      x={m.x}
      y={m.y}
      draggable={trascinabile}
      onClick={selezionaQuesta}
      onTap={selezionaQuesta}
      onDragStart={selezionaQuesta}
      onDragMove={(e) => {
        const pos = snapCentro(e.target.position(), mezzaL, mezzaA, grigliaCm, snap);
        e.target.position(pos);
        spostaElemento('macchina', m.id, pos);
      }}
    >
      {zona && (
        <Line
          points={zona}
          closed
          fill={trasparente(m.colore, '14')}
          stroke={m.colore}
          strokeWidth={1}
          dash={[6, 5]}
          strokeScaleEnabled={false}
          listening={false}
        />
      )}
      <Group rotation={m.rotazione}>
        <Line
          points={punti}
          closed
          fill={trasparente(m.colore, '59')}
          stroke={inConflitto ? '#dc2626' : m.colore}
          strokeWidth={inConflitto ? 3 : 2}
          strokeScaleEnabled={false}
        />
        {selezionata && (
          <Line
            points={punti}
            closed
            stroke="#0f172a"
            strokeWidth={1.5}
            dash={[6, 4]}
            strokeScaleEnabled={false}
            listening={false}
          />
        )}
        {/* Ingresso (verde, entra nella macchina) e uscita (arancione, esce dalla macchina) */}
        {m.ingresso && <FrecciaLato macchina={m} lato={m.ingresso} entrata />}
        {m.uscita && <FrecciaLato macchina={m} lato={m.uscita} entrata={false} />}
      </Group>
      <Text
        text={m.nome}
        fontSize={fontNome}
        fontStyle="bold"
        fill="#0f172a"
        width={b.larghezza * 2}
        align="center"
        offsetX={b.larghezza}
        offsetY={fontNome / 2}
        listening={false}
      />
    </Group>
  );
}

/** Freccia sul lato di ingresso o di uscita (coordinate locali, ruota con la macchina). */
function FrecciaLato({ macchina, lato, entrata }: { macchina: Macchina; lato: NonNullable<Macchina['ingresso']>; entrata: boolean }) {
  const { punto, normale } = latoLocale(macchina, lato);
  const lunghezza = 60; // cm
  const esterno = { x: punto.x + normale.x * lunghezza, y: punto.y + normale.y * lunghezza };
  const colore = entrata ? '#16a34a' : '#ea580c';
  const punti = entrata ? [esterno.x, esterno.y, punto.x, punto.y] : [punto.x, punto.y, esterno.x, esterno.y];
  return (
    <Arrow
      points={punti}
      stroke={colore}
      fill={colore}
      strokeWidth={4}
      pointerLength={18}
      pointerWidth={18}
      strokeScaleEnabled={false}
      listening={false}
    />
  );
}
