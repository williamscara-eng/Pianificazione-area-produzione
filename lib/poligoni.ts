// Operazioni avanzate sui poligoni: trasformazioni, intersezioni, triangolazione, zona di rispetto.
import { areaConSegno, areaPoligono, boundingBox } from '@/lib/geometria';
import type { Punto } from '@/types/layout';

/** Prodotto vettoriale (b - a) × (c - a): positivo se c è a sinistra di a→b. */
function prodotto(a: Punto, b: Punto, c: Punto): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

/** Restituisce il poligono con area con segno positiva. */
export function orientaPositivo(poligono: Punto[]): Punto[] {
  return areaConSegno(poligono) < 0 ? [...poligono].reverse() : poligono;
}

/** Ruota un punto attorno all'origine (gradi, verso orario sullo schermo). */
export function ruota(p: Punto, gradi: number): Punto {
  const r = (gradi * Math.PI) / 180;
  const c = Math.round(Math.cos(r) * 1e9) / 1e9;
  const s = Math.round(Math.sin(r) * 1e9) / 1e9;
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c };
}

/** Porta dei vertici locali nel mondo: centrati sul loro ingombro, ruotati e traslati in "posizione". */
export function trasforma(locali: Punto[], posizione: Punto, gradi: number): Punto[] {
  const b = boundingBox(locali);
  const cx = b.minX + b.larghezza / 2;
  const cy = b.minY + b.altezza / 2;
  return locali.map((v) => {
    const r = ruota({ x: v.x - cx, y: v.y - cy }, gradi);
    return { x: r.x + posizione.x, y: r.y + posizione.y };
  });
}

/** Vertici relativi al centro dell'ingombro (per disegnarli in un gruppo Konva centrato). */
export function centraVertici(locali: Punto[]): Punto[] {
  const b = boundingBox(locali);
  const cx = b.minX + b.larghezza / 2;
  const cy = b.minY + b.altezza / 2;
  return locali.map((v) => ({ x: v.x - cx, y: v.y - cy }));
}

/** Rettangolo centrato in (cx, cy), ruotato di "gradi". */
export function rettangoloCentrato(cx: number, cy: number, l: number, p: number, gradi: number): Punto[] {
  return [
    { x: -l / 2, y: -p / 2 },
    { x: l / 2, y: -p / 2 },
    { x: l / 2, y: p / 2 },
    { x: -l / 2, y: p / 2 },
  ].map((v) => {
    const r = ruota(v, gradi);
    return { x: r.x + cx, y: r.y + cy };
  });
}

/** Punto strettamente interno al triangolo abc (orientato positivamente). */
function nelTriangolo(p: Punto, a: Punto, b: Punto, c: Punto): boolean {
  return prodotto(a, b, p) > 0 && prodotto(b, c, p) > 0 && prodotto(c, a, p) > 0;
}

/** Scompone un poligono semplice (anche concavo) in triangoli, con il metodo delle "orecchie". */
export function triangola(poligono: Punto[]): Punto[][] {
  const punti = orientaPositivo(poligono);
  const indici = punti.map((_, i) => i);
  const triangoli: Punto[][] = [];
  let tentativi = 0;

  while (indici.length > 3 && tentativi++ < 10000) {
    let trovato = false;
    for (let i = 0; i < indici.length; i++) {
      const ia = indici[(i + indici.length - 1) % indici.length];
      const ib = indici[i];
      const ic = indici[(i + 1) % indici.length];
      const [a, b, c] = [punti[ia], punti[ib], punti[ic]];
      if (prodotto(a, b, c) <= 0) continue; // vertice concavo o allineato
      const contiene = indici.some((j) => j !== ia && j !== ib && j !== ic && nelTriangolo(punti[j], a, b, c));
      if (contiene) continue;
      triangoli.push([a, b, c]);
      indici.splice(i, 1);
      trovato = true;
      break;
    }
    if (!trovato) {
      // Vertici allineati o poligono degenere: rimuove un vertice e prosegue
      indici.splice(0, 1);
    }
  }
  if (indici.length === 3) {
    const t = indici.map((i) => punti[i]);
    if (Math.abs(areaConSegno(t)) > 0) triangoli.push(orientaPositivo(t));
  }
  return triangoli;
}

/** Ritaglia un poligono con un poligono convesso orientato positivamente (Sutherland–Hodgman). */
function ritaglia(soggetto: Punto[], convesso: Punto[]): Punto[] {
  let uscita = soggetto;
  for (let i = 0; i < convesso.length && uscita.length > 0; i++) {
    const a = convesso[i];
    const b = convesso[(i + 1) % convesso.length];
    const ingresso = uscita;
    uscita = [];
    for (let j = 0; j < ingresso.length; j++) {
      const p = ingresso[j];
      const q = ingresso[(j + 1) % ingresso.length];
      const dp = prodotto(a, b, p);
      const dq = prodotto(a, b, q);
      if (dp >= 0) uscita.push(p);
      if ((dp >= 0) !== (dq >= 0)) {
        const t = dp / (dp - dq);
        uscita.push({ x: p.x + t * (q.x - p.x), y: p.y + t * (q.y - p.y) });
      }
    }
  }
  return uscita;
}

/** Superficie comune tra due poligoni semplici (cm²). */
export function areaIntersezione(a: Punto[], b: Punto[]): number {
  // Esclusione veloce tramite ingombri
  const ba = boundingBox(a);
  const bb = boundingBox(b);
  if (ba.maxX <= bb.minX || bb.maxX <= ba.minX || ba.maxY <= bb.minY || bb.maxY <= ba.minY) return 0;
  return triangola(b).reduce((somma, t) => somma + areaPoligono(ritaglia(a, t)), 0);
}

/** Come areaIntersezione, ma con i triangoli di b già calcolati (più veloce nei calcoli ripetuti). */
export function areaIntersezioneTriangoli(a: Punto[], triangoliB: Punto[][]): number {
  return triangoliB.reduce((somma, t) => somma + areaPoligono(ritaglia(a, t)), 0);
}

/** Allarga il poligono di "distanza" cm verso l'esterno (angoli vivi, come una zona di rispetto). */
export function allarga(poligono: Punto[], distanza: number): Punto[] {
  if (distanza <= 0) return poligono;
  const p = orientaPositivo(poligono);
  const n = p.length;
  const normale = (a: Punto, b: Punto) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const l = Math.hypot(dx, dy) || 1;
    return { x: dy / l, y: -dx / l }; // esterna per poligoni orientati positivamente
  };
  return p.map((v, i) => {
    const n1 = normale(p[(i + n - 1) % n], v);
    const n2 = normale(v, p[(i + 1) % n]);
    const somma = { x: n1.x + n2.x, y: n1.y + n2.y };
    const l = Math.hypot(somma.x, somma.y) || 1;
    const dir = { x: somma.x / l, y: somma.y / l };
    // Lunghezza dello spigolo vivo, limitata per angoli molto acuti
    const coseno = Math.max(dir.x * n1.x + dir.y * n1.y, 0.35);
    return { x: v.x + (dir.x * distanza) / coseno, y: v.y + (dir.y * distanza) / coseno };
  });
}

/** Inserisce un vertice a metà del lato che segue l'indice dato. */
export function inserisciMedio(vertici: Punto[], dopoIndice: number): Punto[] {
  const a = vertici[dopoIndice];
  const b = vertici[(dopoIndice + 1) % vertici.length];
  const medio = { x: Math.round((a.x + b.x) / 2), y: Math.round((a.y + b.y) / 2) };
  return [...vertici.slice(0, dopoIndice + 1), medio, ...vertici.slice(dopoIndice + 1)];
}
