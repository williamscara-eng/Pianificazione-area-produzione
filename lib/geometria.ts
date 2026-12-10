// Funzioni geometriche di base sui poligoni (misure in cm).
import type { DimensioniL, DimensioniRettangolo, Punto } from '@/types/layout';

/** Distanza tra due punti. */
export function distanza(a: Punto, b: Punto): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/** Area con segno (formula di Gauss / shoelace). Il segno indica il verso dei vertici. */
export function areaConSegno(vertici: Punto[]): number {
  let somma = 0;
  for (let i = 0; i < vertici.length; i++) {
    const a = vertici[i];
    const b = vertici[(i + 1) % vertici.length];
    somma += a.x * b.y - b.x * a.y;
  }
  return somma / 2;
}

/** Superficie del poligono in cm². */
export function areaPoligono(vertici: Punto[]): number {
  return Math.abs(areaConSegno(vertici));
}

/** Perimetro del poligono in cm. */
export function perimetro(vertici: Punto[]): number {
  let totale = 0;
  for (let i = 0; i < vertici.length; i++) {
    totale += distanza(vertici[i], vertici[(i + 1) % vertici.length]);
  }
  return totale;
}

/** Baricentro del poligono (se degenere, media dei vertici). */
export function baricentro(vertici: Punto[]): Punto {
  const a = areaConSegno(vertici);
  if (Math.abs(a) < 1e-9) {
    const n = vertici.length || 1;
    return {
      x: vertici.reduce((s, p) => s + p.x, 0) / n,
      y: vertici.reduce((s, p) => s + p.y, 0) / n,
    };
  }
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < vertici.length; i++) {
    const p = vertici[i];
    const q = vertici[(i + 1) % vertici.length];
    const f = p.x * q.y - q.x * p.y;
    cx += (p.x + q.x) * f;
    cy += (p.y + q.y) * f;
  }
  return { x: cx / (6 * a), y: cy / (6 * a) };
}

/** Rettangolo di ingombro dei punti. */
export function boundingBox(punti: Punto[]) {
  const xs = punti.map((p) => p.x);
  const ys = punti.map((p) => p.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const maxX = Math.max(...xs);
  const maxY = Math.max(...ys);
  return { minX, minY, maxX, maxY, larghezza: maxX - minX, altezza: maxY - minY };
}

/** Trasla tutti i vertici di (dx, dy). */
export function trasla(vertici: Punto[], dx: number, dy: number): Punto[] {
  return vertici.map((v) => ({ x: v.x + dx, y: v.y + dy }));
}

/** Verifica se un punto è dentro il poligono (ray casting). Servirà per pallet e macchinari. */
export function puntoNelPoligono(p: Punto, vertici: Punto[]): boolean {
  let dentro = false;
  for (let i = 0, j = vertici.length - 1; i < vertici.length; j = i++) {
    const a = vertici[i];
    const b = vertici[j];
    const interseca =
      a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x;
    if (interseca) dentro = !dentro;
  }
  return dentro;
}

/** Vertici di un rettangolo con l'angolo in alto a sinistra nell'origine. */
export function verticiRettangolo({ larghezza, altezza }: DimensioniRettangolo): Punto[] {
  return [
    { x: 0, y: 0 },
    { x: larghezza, y: 0 },
    { x: larghezza, y: altezza },
    { x: 0, y: altezza },
  ];
}

/** Vertici della forma a L. I bracci vengono limitati per non superare le misure totali. */
export function verticiL({ larghezza, altezza, larghezzaBraccio, altezzaBraccio }: DimensioniL): Punto[] {
  const lb = Math.min(Math.max(larghezzaBraccio, 1), larghezza);
  const ab = Math.min(Math.max(altezzaBraccio, 1), altezza);
  return [
    { x: 0, y: 0 },
    { x: lb, y: 0 },
    { x: lb, y: altezza - ab },
    { x: larghezza, y: altezza - ab },
    { x: larghezza, y: altezza },
    { x: 0, y: altezza },
  ];
}

/**
 * Normale esterna (unitaria) del lato che va da a a b, dato il verso del poligono.
 * Usata per posizionare le quote all'esterno dell'area.
 */
export function normaleEsterna(a: Punto, b: Punto, segnoArea: number): Punto {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l = Math.hypot(dx, dy) || 1;
  const verso = segnoArea >= 0 ? 1 : -1;
  return { x: (dy / l) * verso, y: (-dx / l) * verso };
}
