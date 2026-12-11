// Tempi di fermo dei macchinari (pause operatore e risettaggi dopo errore) su turni di 8 ore.
import type { FermiMacchina, Macchina } from '@/types/layout';

export const MINUTI_TURNO = 8 * 60;

/** Fermi della macchina, a zero se non ancora impostati. */
export function fermiDi(m: Macchina): FermiMacchina {
  return m.fermi ?? { pauseMinuti: 0, erroriTurno: 0, minutiErrore: 0 };
}

/** Minuti di risettaggio per turno (errori × minuti per errore). */
export function minutiRisettaggio(f: FermiMacchina): number {
  return Math.max(0, f.erroriTurno) * Math.max(0, f.minutiErrore);
}

/** Minuti totali di fermo per turno. */
export function minutiFermo(f: FermiMacchina): number {
  return Math.max(0, f.pauseMinuti) + minutiRisettaggio(f);
}

/** Quota del turno in cui la macchina lavora (0–1). */
export function efficienza(f: FermiMacchina): number {
  return Math.max(0, MINUTI_TURNO - minutiFermo(f)) / MINUTI_TURNO;
}

/** Efficienza di una macchina; 1 se la macchina non c'è (pallet non assegnato). */
export function efficienzaMacchina(m: Macchina | undefined): number {
  return m ? efficienza(fermiDi(m)) : 1;
}
