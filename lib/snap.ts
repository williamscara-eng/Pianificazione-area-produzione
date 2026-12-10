// Aggancio (snap) delle coordinate alla griglia.
import type { Punto } from '@/types/layout';

/** Arrotonda un valore al multiplo più vicino del passo. */
export function snapValore(valore: number, passo: number): number {
  if (passo <= 0) return valore;
  return Math.round(valore / passo) * passo;
}

/** Aggancia un punto alla griglia se lo snap è attivo, altrimenti arrotonda al mm. */
export function snapPunto(p: Punto, passo: number, attivo: boolean): Punto {
  if (attivo) return { x: snapValore(p.x, passo), y: snapValore(p.y, passo) };
  return { x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10 };
}

/**
 * Aggancia un elemento posizionato per il centro in modo che sia il suo angolo
 * in alto a sinistra a cadere sulla griglia (così i pallet si affiancano perfettamente).
 */
export function snapCentro(centro: Punto, mezzaL: number, mezzaA: number, passo: number, attivo: boolean): Punto {
  const angolo = snapPunto({ x: centro.x - mezzaL, y: centro.y - mezzaA }, passo, attivo);
  return { x: angolo.x + mezzaL, y: angolo.y + mezzaA };
}
