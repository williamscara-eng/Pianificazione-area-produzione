'use client';
// Poligono in fase di disegno: linea tratteggiata che segue il cursore.
import { Circle, Group, Line } from 'react-konva';
import type { Punto } from '@/types/layout';

interface Props {
  punti: Punto[];
  cursore: Punto | null;
  scala: number;
  chiudibile: boolean; // il cursore è vicino al primo vertice
}

export default function BozzaPoligono({ punti, cursore, scala, chiudibile }: Props) {
  const tutti = cursore ? [...punti, cursore] : punti;

  return (
    <Group listening={false}>
      <Line
        points={tutti.flatMap((p) => [p.x, p.y])}
        stroke="#ea580c"
        strokeWidth={2}
        dash={[8, 6]}
        strokeScaleEnabled={false}
      />
      {punti.map((p, i) => (
        <Circle
          key={i}
          x={p.x}
          y={p.y}
          radius={(i === 0 ? 8 : 5) / scala}
          fill={i === 0 && chiudibile ? '#16a34a' : '#ea580c'}
        />
      ))}
    </Group>
  );
}
