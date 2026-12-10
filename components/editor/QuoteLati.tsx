'use client';
// Quote: lunghezza di ogni lato (all'esterno dell'area) e superficie al centro.
import { Group, Text } from 'react-konva';
import { areaConSegno, areaPoligono, baricentro, distanza, normaleEsterna } from '@/lib/geometria';
import { formattaCm, formattaM2 } from '@/lib/formato';
import type { Punto } from '@/types/layout';

interface Props {
  vertici: Punto[];
  scala: number;
}

const LARGHEZZA_ETICHETTA = 120; // px
const DISTANZA_QUOTA = 14; // px dal lato

/** Etichetta di testo a dimensione costante (non scala con lo zoom), centrata sul punto. */
function Etichetta({ punto, testo, scala, grassetto = false }: { punto: Punto; testo: string; scala: number; grassetto?: boolean }) {
  return (
    <Text
      x={punto.x}
      y={punto.y}
      text={testo}
      fontSize={grassetto ? 14 : 12}
      fontStyle={grassetto ? 'bold' : 'normal'}
      fill={grassetto ? '#1e3a8a' : '#334155'}
      width={LARGHEZZA_ETICHETTA}
      align="center"
      offsetX={LARGHEZZA_ETICHETTA / 2}
      offsetY={grassetto ? 7 : 6}
      scaleX={1 / scala}
      scaleY={1 / scala}
      listening={false}
    />
  );
}

export default function QuoteLati({ vertici, scala }: Props) {
  if (vertici.length < 3) return null;
  const segno = areaConSegno(vertici);

  return (
    <Group listening={false}>
      {vertici.map((a, i) => {
        const b = vertici[(i + 1) % vertici.length];
        const n = normaleEsterna(a, b, segno);
        const scostamento = DISTANZA_QUOTA / scala;
        const medio = {
          x: (a.x + b.x) / 2 + n.x * scostamento,
          y: (a.y + b.y) / 2 + n.y * scostamento,
        };
        return <Etichetta key={i} punto={medio} testo={formattaCm(distanza(a, b))} scala={scala} />;
      })}
      <Etichetta punto={baricentro(vertici)} testo={formattaM2(areaPoligono(vertici))} scala={scala} grassetto />
    </Group>
  );
}
