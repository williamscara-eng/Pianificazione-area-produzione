'use client';
// Griglia di sfondo: disegna solo le linee visibili, con linee principali ogni 10 passi.
import { Shape } from 'react-konva';
import type { Vista } from '@/types/layout';

interface Props {
  vista: Vista;
  larghezza: number; // px del canvas
  altezza: number;
  passo: number; // cm
}

const PIXEL_MINIMI = 6; // sotto questa distanza in pixel le linee non vengono disegnate

export default function Griglia({ vista, larghezza, altezza, passo }: Props) {
  // Area visibile in coordinate del mondo (cm)
  const xMin = -vista.x / vista.scala;
  const yMin = -vista.y / vista.scala;
  const xMax = xMin + larghezza / vista.scala;
  const yMax = yMin + altezza / vista.scala;

  return (
    <Shape
      listening={false}
      sceneFunc={(ctx) => {
        // Disegna un insieme di linee con un dato passo e colore
        const disegnaLinee = (p: number, colore: string) => {
          if (p * vista.scala < PIXEL_MINIMI) return;
          ctx.beginPath();
          for (let x = Math.floor(xMin / p) * p; x <= xMax; x += p) {
            ctx.moveTo(x, yMin);
            ctx.lineTo(x, yMax);
          }
          for (let y = Math.floor(yMin / p) * p; y <= yMax; y += p) {
            ctx.moveTo(xMin, y);
            ctx.lineTo(xMax, y);
          }
          ctx.setAttr('strokeStyle', colore);
          ctx.setAttr('lineWidth', 1 / vista.scala);
          ctx.stroke();
        };

        disegnaLinee(passo, '#e5e7eb');
        disegnaLinee(passo * 10, '#cbd5e1');

        // Assi dell'origine
        ctx.beginPath();
        ctx.moveTo(0, yMin);
        ctx.lineTo(0, yMax);
        ctx.moveTo(xMin, 0);
        ctx.lineTo(xMax, 0);
        ctx.setAttr('strokeStyle', '#94a3b8');
        ctx.setAttr('lineWidth', 1.5 / vista.scala);
        ctx.stroke();
      }}
    />
  );
}
