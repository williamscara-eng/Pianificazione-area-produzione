// Costi di produzione per macchinario: materiale, lavorazione, scarti e fermi.
import { efficienzaMacchina, fermiDi, MINUTI_TURNO, minutiFermo } from '@/lib/fermi';
import { capacitaPezziOra, produzioneDi } from '@/lib/produzione';
import type { CostiMacchina, Macchina } from '@/types/layout';

/** Costi della macchina, a zero se non ancora impostati. */
export function costiDi(m: Macchina): CostiMacchina {
  return m.costi ?? { costoPezzoGrezzo: 0, costoLavorazione: 0, costoFermoOra: 0, scartiPercento: 0 };
}

export type BaseCosti = 'turno' | 'totale';

export interface RiepilogoCosti {
  pezzi: number; // pezzi lavorati nella base (turno o totale)
  ore: number | null; // tempo complessivo, fermi compresi (null se manca la capacità)
  oreFermo: number | null; // ore di fermo comprese nel tempo complessivo
  materiale: number;
  lavorazione: number;
  scarti: number; // costo dei pezzi scartati (il totale dei pezzi non cambia)
  pezziScartati: number;
  fermo: number | null; // null se non si conosce il tempo (manca la capacità)
  totale: number;
  costoPerPezzo: number;
}

/**
 * Costi di una macchina.
 * - turno: pezzi prodotti in 8 ore con la capacità effettiva (fermi esclusi);
 * - totale: i pezzi che la macchina deve fare (scheda Macchine).
 * Gli scarti aggiungono solo il loro costo: pezzi × % scarti × (grezzo + lavorazione).
 * Il fermo costa € all'ora per le ore di fermo comprese nel tempo di lavoro.
 */
export function calcolaCosti(m: Macchina, base: BaseCosti): RiepilogoCosti | null {
  const c = costiDi(m);
  const quotaFermo = Math.min(1, minutiFermo(fermiDi(m)) / MINUTI_TURNO);
  const pezziOraEffettivi = capacitaPezziOra(produzioneDi(m), efficienzaMacchina(m));

  let pezzi: number;
  let ore: number | null;
  if (base === 'turno') {
    if (pezziOraEffettivi <= 0) return null; // serve la capacità per sapere quanto produce in un turno
    ore = MINUTI_TURNO / 60;
    pezzi = pezziOraEffettivi * ore;
  } else {
    if (!(m.totalePezzi && m.totalePezzi > 0)) return null;
    pezzi = m.totalePezzi;
    ore = pezziOraEffettivi > 0 ? pezzi / pezziOraEffettivi : null;
  }

  const oreFermo = ore === null ? null : ore * quotaFermo;
  const costoPezzo = Math.max(0, c.costoPezzoGrezzo) + Math.max(0, c.costoLavorazione);
  const pezziScartati = (pezzi * Math.max(0, c.scartiPercento)) / 100;
  const materiale = pezzi * Math.max(0, c.costoPezzoGrezzo);
  const lavorazione = pezzi * Math.max(0, c.costoLavorazione);
  const scarti = pezziScartati * costoPezzo;
  const fermo = oreFermo === null ? null : oreFermo * Math.max(0, c.costoFermoOra);
  const totale = materiale + lavorazione + scarti + (fermo ?? 0);

  return { pezzi, ore, oreFermo, materiale, lavorazione, scarti, pezziScartati, fermo, totale, costoPerPezzo: pezzi > 0 ? totale / pezzi : 0 };
}

const euro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });

/** Importo in euro, es. "1.234,50 €". */
export function formattaEuro(n: number | null): string {
  return n === null ? '—' : euro.format(n);
}
