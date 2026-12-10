'use client';
// Pallet sul disegno: trascinabile, con numero di livelli al centro e bordo rosso se in conflitto.
import { Group, Line, Rect, Text } from 'react-konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import { mezzoIngombro } from '@/lib/elementi';
import { snapCentro } from '@/lib/snap';
import { useLayoutStore } from '@/store/useLayoutStore';
import type { FormatoPallet, Pallet } from '@/types/layout';

interface Props {
  pallet: Pallet;
  formato: FormatoPallet;
  selezionato: boolean;
  inConflitto: boolean;
  trascinabile: boolean;
}

export default function PalletShape({ pallet, formato, selezionato, inConflitto, trascinabile }: Props) {
  const { grigliaCm, snap } = useLayoutStore((s) => s.impostazioni);
  const spostaElemento = useLayoutStore((s) => s.spostaElemento);
  const seleziona = useLayoutStore((s) => s.seleziona);

  const l = formato.larghezza;
  const p = formato.profondita;
  const { mezzaL, mezzaA } = mezzoIngombro(l, p, pallet.rotazione);
  const lato = Math.min(l, p);
  const fontLivelli = lato * 0.5;
  const fontNome = lato * 0.17;

  const selezionaQuesto = (e: KonvaEventObject<Event>) => {
    e.cancelBubble = true; // evita che lo sfondo annulli la selezione
    seleziona({ tipo: 'pallet', id: pallet.id });
  };

  return (
    <Group
      x={pallet.x}
      y={pallet.y}
      draggable={trascinabile}
      onClick={selezionaQuesto}
      onTap={selezionaQuesto}
      onDragStart={selezionaQuesto}
      onDragMove={(e) => {
        // Aggancia l'angolo del pallet alla griglia durante il trascinamento
        const pos = snapCentro(e.target.position(), mezzaL, mezzaA, grigliaCm, snap);
        e.target.position(pos);
        spostaElemento('pallet', pallet.id, pos);
      }}
    >
      <Group rotation={pallet.rotazione}>
        <Rect
          x={-l / 2}
          y={-p / 2}
          width={l}
          height={p}
          fill="#e7d3b0"
          stroke={inConflitto ? '#dc2626' : '#8b6b3e'}
          strokeWidth={inConflitto ? 3 : 1.5}
          strokeScaleEnabled={false}
        />
        {/* Tavole del pallet, solo decorative */}
        {[-0.3, 0, 0.3].map((f) => (
          <Line
            key={f}
            points={[-l / 2, f * p, l / 2, f * p]}
            stroke="#c4a574"
            strokeWidth={1}
            strokeScaleEnabled={false}
            listening={false}
          />
        ))}
        {selezionato && (
          <Rect
            x={-l / 2 - 4}
            y={-p / 2 - 4}
            width={l + 8}
            height={p + 8}
            stroke="#2563eb"
            strokeWidth={2}
            dash={[6, 4]}
            strokeScaleEnabled={false}
            listening={false}
          />
        )}
      </Group>
      {/* Testi sempre dritti, anche se il pallet è ruotato */}
      <Text
        text={String(pallet.livelli)}
        fontSize={fontLivelli}
        fontStyle="bold"
        fill={inConflitto ? '#dc2626' : '#5b4325'}
        width={lato * 2}
        align="center"
        offsetX={lato}
        offsetY={fontLivelli * 0.62}
        listening={false}
      />
      <Text
        text={`P${pallet.numero}`}
        fontSize={fontNome}
        fill="#5b4325"
        width={lato * 2}
        align="center"
        offsetX={lato}
        y={fontLivelli * 0.42}
        listening={false}
      />
    </Group>
  );
}
