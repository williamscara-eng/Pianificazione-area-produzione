// Previsione della produzione su turni da 8 ore (6-14, 14-22, 22-6).
import { pezziOra } from '@/lib/tempi';
import type { Macchina, Pallet } from '@/types/layout';

export const INIZI_TURNO = [6, 14, 22]; // ore di inizio dei tre turni
export const DURATA_TURNO_ORE = 8;
const ORA_MS = 3600 * 1000;

export interface Turno {
  inizio: number; // ms
  fine: number; // ms
}

/** Turno in corso e successivi (3 turni = 24 ore). */
export function turniPrevisione(adesso: number, quanti = 3): Turno[] {
  const d = new Date(adesso);
  const ora = d.getHours();
  // Ora di inizio del turno in corso; prima delle 6 si è ancora nel turno iniziato alle 22 del giorno prima
  const oraInizio = [...INIZI_TURNO].reverse().find((h) => ora >= h) ?? 22;
  const base = new Date(d);
  base.setHours(oraInizio, 0, 0, 0);
  if (ora < INIZI_TURNO[0]) base.setDate(base.getDate() - 1);

  return Array.from({ length: quanti }, (_, i) => {
    const inizio = new Date(base);
    inizio.setHours(base.getHours() + DURATA_TURNO_ORE * i);
    const fine = new Date(inizio);
    fine.setHours(inizio.getHours() + DURATA_TURNO_ORE);
    return { inizio: inizio.getTime(), fine: fine.getTime() };
  });
}

/** Previsione di un pallet in un turno. */
export interface PrevisionePallet {
  pezzi: number; // pezzi consumati nel turno
  palletNecessari: number; // pezzi / pezzi per pallet
  mancanti: number; // pallet che mancano oltre le scorte posate
  fineScorte: number; // ms in cui finiscono pallet in uso + livelli di scorta
}

/**
 * Consumo di un pallet nel turno. Il consumo parte dall'avvio registrato (o da adesso)
 * ed è continuo; le scorte sono il pallet in uso più i livelli impilati.
 */
export function previsionePallet(p: Pallet, turno: Turno, adesso: number): PrevisionePallet | null {
  const velocita = pezziOra(p);
  if (velocita <= 0 || !(p.pezziPerPallet > 0)) return null;

  const partenza = p.avvio ?? adesso;
  const da = Math.max(turno.inizio, partenza);
  const a = turno.fine;
  const pezzi = (velocita * Math.max(0, a - da)) / ORA_MS;

  const scortePezzi = Math.max(1, p.livelli) * p.pezziPerPallet;
  const fineScorte = partenza + (scortePezzi / velocita) * ORA_MS;
  const coperti = (velocita * Math.max(0, Math.min(a, fineScorte) - da)) / ORA_MS;

  return {
    pezzi,
    palletNecessari: pezzi / p.pezziPerPallet,
    mancanti: Math.max(0, pezzi - coperti) / p.pezziPerPallet,
    fineScorte,
  };
}

/** Previsione di un macchinario (somma dei suoi pallet) in un turno. */
export interface PrevisioneMacchina {
  id: string | null;
  nome: string;
  colore: string;
  pezzi: number;
  palletNecessari: number;
  mancanti: number;
  fineScorte: number | null; // prima scorta che si esaurisce
  palletFineScorte: number | null;
  senzaDati: number; // pallet assegnati senza pezzi o consumo
}

export function previsioneTurno(pallets: Pallet[], macchine: Macchina[], turno: Turno, adesso: number): PrevisioneMacchina[] {
  const gruppi: PrevisioneMacchina[] = [
    ...macchine.map((m) => ({ id: m.id as string | null, nome: m.nome, colore: m.colore })),
    { id: null, nome: 'Non assegnati', colore: '#94a3b8' },
  ].map((g) => ({ ...g, pezzi: 0, palletNecessari: 0, mancanti: 0, fineScorte: null, palletFineScorte: null, senzaDati: 0 }));

  for (const p of pallets) {
    const idGruppo = macchine.some((m) => m.id === p.macchinaId) ? p.macchinaId : null;
    const g = gruppi.find((x) => x.id === idGruppo)!;
    const prev = previsionePallet(p, turno, adesso);
    if (!prev) {
      g.senzaDati += 1;
      continue;
    }
    g.pezzi += prev.pezzi;
    g.palletNecessari += prev.palletNecessari;
    g.mancanti += prev.mancanti;
    if (g.fineScorte === null || prev.fineScorte < g.fineScorte) {
      g.fineScorte = prev.fineScorte;
      g.palletFineScorte = p.numero;
    }
  }
  // Mostra i macchinari con pallet assegnati e il gruppo "Non assegnati" solo se serve
  return gruppi.filter((g) => g.pezzi > 0 || g.senzaDati > 0 || g.mancanti > 0);
}

/** Numero con una cifra decimale in italiano. */
export function formattaDecimale(n: number): string {
  return n.toLocaleString('it-IT', { maximumFractionDigits: 1, minimumFractionDigits: n % 1 === 0 ? 0 : 1 });
}
