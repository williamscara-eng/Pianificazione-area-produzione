'use client';
// Perimetro dell'area: poligono riempito e vertici trascinabili (con snap).
import { Circle, Group, Line } from 'react-konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import { snapPunto } from '@/lib/snap';
import { useLayoutStore } from '@/store/useLayoutStore';

interface Props {
  scala: number;
  modificabile: boolean; // false durante il disegno di un nuovo poligono
}

const COLORE = '#2563eb';

/** Cambia il cursore del mouse sul contenitore del canvas. */
function impostaCursore(e: KonvaEventObject<MouseEvent>, cursore: string) {
  const stage = e.target.getStage();
  if (stage) stage.container().style.cursor = cursore;
}

export default function Perimetro({ scala, modificabile }: Props) {
  const vertici = useLayoutStore((s) => s.area.vertici);
  const { grigliaCm, snap } = useLayoutStore((s) => s.impostazioni);
  const spostaVertice = useLayoutStore((s) => s.spostaVertice);

  const punti = vertici.flatMap((v) => [v.x, v.y]);

  return (
    <Group opacity={modificabile ? 1 : 0.35}>
      <Line
        points={punti}
        closed
        fill="rgba(37, 99, 235, 0.06)"
        stroke={COLORE}
        strokeWidth={2}
        strokeScaleEnabled={false}
        listening={false}
      />
      {modificabile &&
        vertici.map((v, i) => (
          <Circle
            key={i}
            x={v.x}
            y={v.y}
            radius={7 / scala}
            fill="#ffffff"
            stroke={COLORE}
            strokeWidth={2}
            strokeScaleEnabled={false}
            hitStrokeWidth={16}
            draggable
            onDragMove={(e) => {
              // Aggancia il vertice alla griglia mentre viene trascinato
              const pos = snapPunto(e.target.position(), grigliaCm, snap);
              e.target.position(pos);
              spostaVertice(i, pos);
            }}
            onMouseEnter={(e) => impostaCursore(e, 'move')}
            onMouseLeave={(e) => impostaCursore(e, '')}
          />
        ))}
    </Group>
  );
}
