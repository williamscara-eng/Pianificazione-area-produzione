// Geometria di pallet e macchinari nel mondo e controllo dei conflitti (bordo rosso).
import { allarga, areaIntersezione, rettangoloCentrato, trasforma } from '@/lib/poligoni';
import { areaPoligono, trasla, verticiRettangolo } from '@/lib/geometria';
import type { FormatoPallet, Macchina, Pallet, Punto, ZonaVietata } from '@/types/layout';

const TOLLERANZA = 1; // cm²: sotto questa superficie non si considera sovrapposizione

/** Formato di un pallet (con ripiego se il formato è stato eliminato). */
export function formatoDi(p: Pallet, formati: FormatoPallet[]): FormatoPallet {
  return formati.find((f) => f.id === p.formatoId) ?? { id: '?', nome: 'Sconosciuto', larghezza: 80, profondita: 120 };
}

/** Metà dell'ingombro orizzontale/verticale di un rettangolo ruotato di multipli di 90°. */
export function mezzoIngombro(l: number, p: number, gradi: number) {
  const dritto = Math.round(gradi / 90) % 2 === 0;
  return dritto ? { mezzaL: l / 2, mezzaA: p / 2 } : { mezzaL: p / 2, mezzaA: l / 2 };
}

/** Pianta del pallet nel mondo. */
export function poligonoPallet(p: Pallet, formato: FormatoPallet): Punto[] {
  return rettangoloCentrato(p.x, p.y, formato.larghezza, formato.profondita, p.rotazione);
}

/** Vertici locali della macchina (rettangolo o poligono personalizzato). */
export function verticiLocaliMacchina(m: Macchina): Punto[] {
  if (m.forma === 'poligono' && m.vertici.length >= 3) return m.vertici;
  return verticiRettangolo({ larghezza: m.larghezza, altezza: m.profondita });
}

/** Pianta della macchina nel mondo. */
export function poligonoMacchina(m: Macchina): Punto[] {
  return trasforma(verticiLocaliMacchina(m), { x: m.x, y: m.y }, m.rotazione);
}

/** Zona di rispetto della macchina nel mondo (null se non impostata). */
export function zonaMacchina(m: Macchina): Punto[] | null {
  return m.zonaRispetto > 0 ? allarga(poligonoMacchina(m), m.zonaRispetto) : null;
}

/** Pianta di una zona vietata nel mondo. */
export function poligonoZona(z: ZonaVietata): Punto[] {
  return trasla(verticiRettangolo({ larghezza: z.larghezza, altezza: z.altezza }), z.x, z.y);
}

/** Motivi di un avviso su un elemento. */
export type MotivoConflitto = 'fuori' | 'sovrapposto' | 'zona' | 'vietata';

export const DESCRIZIONE_MOTIVO: Record<MotivoConflitto, string> = {
  fuori: "esce dal perimetro dell'area",
  sovrapposto: 'si sovrappone a un altro elemento',
  zona: 'è dentro la zona di rispetto di una macchina',
  vietata: 'è in una zona vietata',
};

/**
 * Calcola gli elementi in conflitto: fuori dall'area, sovrapposti tra loro,
 * oppure (per i pallet) dentro la zona di rispetto di una macchina.
 */
export function calcolaConflitti(
  area: Punto[],
  pallets: Pallet[],
  macchine: Macchina[],
  formati: FormatoPallet[],
  zoneVietate: ZonaVietata[] = [],
): Map<string, MotivoConflitto[]> {
  const risultato = new Map<string, MotivoConflitto[]>();
  const aggiungi = (id: string, motivo: MotivoConflitto) => {
    const elenco = risultato.get(id) ?? [];
    if (!elenco.includes(motivo)) elenco.push(motivo);
    risultato.set(id, elenco);
  };

  const elementi = [
    ...pallets.map((p) => ({ id: p.id, tipo: 'pallet' as const, poligono: poligonoPallet(p, formatoDi(p, formati)), zona: null })),
    ...macchine.map((m) => ({ id: m.id, tipo: 'macchina' as const, poligono: poligonoMacchina(m), zona: zonaMacchina(m) })),
  ];

  const zone = zoneVietate.map(poligonoZona);

  for (let i = 0; i < elementi.length; i++) {
    const a = elementi[i];
    // Pallet o macchinario anche solo in parte dentro una zona vietata
    if (zone.some((z) => areaIntersezione(a.poligono, z) > TOLLERANZA)) aggiungi(a.id, 'vietata');
    // Fuori dal perimetro: parte della pianta non è coperta dall'area
    if (area.length >= 3 && areaPoligono(a.poligono) - areaIntersezione(a.poligono, area) > TOLLERANZA) {
      aggiungi(a.id, 'fuori');
    }
    for (let j = i + 1; j < elementi.length; j++) {
      const b = elementi[j];
      if (areaIntersezione(a.poligono, b.poligono) > TOLLERANZA) {
        aggiungi(a.id, 'sovrapposto');
        aggiungi(b.id, 'sovrapposto');
      }
      // Pallet dentro la zona di rispetto di una macchina
      if (a.tipo === 'pallet' && b.zona && areaIntersezione(a.poligono, b.zona) > TOLLERANZA) aggiungi(a.id, 'zona');
      if (b.tipo === 'pallet' && a.zona && areaIntersezione(b.poligono, a.zona) > TOLLERANZA) aggiungi(b.id, 'zona');
    }
  }
  return risultato;
}
