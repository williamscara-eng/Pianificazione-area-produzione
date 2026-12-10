// Centro della vista corrente (cm), aggiornato dal canvas: i nuovi elementi compaiono lì.
import type { Punto } from '@/types/layout';

let centro: Punto = { x: 1000, y: 750 };

export function impostaCentroVista(p: Punto) {
  centro = p;
}

export function centroVista(): Punto {
  return centro;
}
