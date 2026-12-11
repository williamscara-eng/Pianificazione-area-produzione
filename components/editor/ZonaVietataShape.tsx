'use client';
// Zona vietata sul disegno: rettangolo rosso tratteggiato, trascinabile, con maniglia per ridimensionarlo.
import { Circle, Group, Line, Rect, Text } from 'react-konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import { snapPunto } from '@/lib/snap';
import { useLayoutStore } from '@/store/useLayoutStore';
import type { ZonaVietata } from '@/types/layout';

interface Props {
  zona: ZonaVietata;
  scala: number;
  modificabile: boolean; // false durante disegno o spostamento dell'area
}

const ROSSO = '#dc2626';
const PASSO_RIGHE = 25; // cm tra le righe oblique

/** Cambia il cursore del mouse sul contenitore del canvas. */
function impostaCursore(e: KonvaEventObject<MouseEvent>, cursore: string) {
  const stage = e.target.getStage();
  if (stage) stage.container().style.cursor = cursore;
}

export default function ZonaVietataShape({ zona: z, scala, modificabile }: Props) {
  const { grigliaCm, snap } = useLayoutStore((s) => s.impostazioni);
  const aggiornaZona = useLayoutStore((s) => s.aggiornaZona);

  // Righe oblique di riempimento, ritagliate dal gruppo sul rettangolo
  const righe: number[][] = [];
  for (let d = PASSO_RIGHE; d < z.larghezza + z.altezza; d += PASSO_RIGHE) {
    righe.push([d, 0, d - z.altezza, z.altezza]);
  }
  const fontNome = Math.max(Math.min(z.larghezza, z.altezza) * 0.14, 10 / scala);

  return (
    <Group>
      <Group
        x={z.x}
        y={z.y}
        draggable={modificabile}
        onDragMove={(e) => {
          if (e.target !== e.currentTarget) return;
          // Aggancia l'angolo in alto a sinistra alla griglia
          const pos = snapPunto(e.target.position(), grigliaCm, snap);
          e.target.position(pos);
          aggiornaZona(z.id, pos);
        }}
        onMouseEnter={(e) => modificabile && impostaCursore(e, 'move')}
        onMouseLeave={(e) => modificabile && impostaCursore(e, '')}
      >
        <Rect width={z.larghezza} height={z.altezza} fill="rgba(220, 38, 38, 0.14)" />
        <Group clipX={0} clipY={0} clipWidth={z.larghezza} clipHeight={z.altezza} listening={false}>
          {righe.map((r, i) => (
            <Line key={i} points={r} stroke={ROSSO} strokeWidth={1} opacity={0.45} strokeScaleEnabled={false} />
          ))}
        </Group>
        <Rect
          width={z.larghezza}
          height={z.altezza}
          stroke={ROSSO}
          strokeWidth={2}
          dash={[8, 5]}
          strokeScaleEnabled={false}
          listening={false}
        />
        <Text
          text={`⛔ ${z.nome}`}
          width={z.larghezza}
          y={z.altezza / 2 - fontNome / 2}
          align="center"
          fontSize={fontNome}
          fontStyle="bold"
          fill={ROSSO}
          listening={false}
        />
      </Group>

      {/* Maniglia in basso a destra per ridimensionare */}
      {modificabile && (
        <Circle
          x={z.x + z.larghezza}
          y={z.y + z.altezza}
          radius={7 / scala}
          fill="#ffffff"
          stroke={ROSSO}
          strokeWidth={2}
          strokeScaleEnabled={false}
          hitStrokeWidth={16}
          draggable
          onDragMove={(e) => {
            const pos = snapPunto(e.target.position(), grigliaCm, snap);
            const larghezza = Math.max(10, pos.x - z.x);
            const altezza = Math.max(10, pos.y - z.y);
            e.target.position({ x: z.x + larghezza, y: z.y + altezza });
            aggiornaZona(z.id, { larghezza, altezza });
          }}
          onMouseEnter={(e) => impostaCursore(e, 'nwse-resize')}
          onMouseLeave={(e) => impostaCursore(e, '')}
        />
      )}
    </Group>
  );
}
