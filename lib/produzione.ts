// Calcoli della capacità di produzione dei macchinari e dei pallet prodotti.
import type { FormatoPallet, Macchina, ProduzioneMacchina } from '@/types/layout';

/** Dati di produzione della macchina, con valori vuoti se non ancora impostati. */
export function produzioneDi(m: Macchina): ProduzioneMacchina {
  return m.produzione ?? { capacita: 0, unita: 'pzOra', formatoId: null, pezziPerPallet: 0 };
}

/** Capacità in pezzi all'ora (0 se non impostata). */
export function capacitaPezziOra(p: ProduzioneMacchina): number {
  if (!(p.capacita > 0)) return 0;
  return p.unita === 'pzOra' ? p.capacita : 3600 / p.capacita;
}

/** Ore per riempire un pallet in uscita (null se mancano i dati). */
export function orePerPallet(p: ProduzioneMacchina): number | null {
  const velocita = capacitaPezziOra(p);
  if (velocita <= 0 || !(p.pezziPerPallet > 0)) return null;
  return p.pezziPerPallet / velocita;
}

/** Pallet prodotti in un'ora (null se mancano i dati). */
export function palletOra(p: ProduzioneMacchina): number | null {
  const ore = orePerPallet(p);
  return ore === null ? null : 1 / ore;
}

export interface TotaleFormato {
  formato: FormatoPallet;
  macchine: number;
  pezziOra: number;
  palletOra: number;
}

/** Pallet prodotti all'ora sommati per formato, per sapere quanto spazio serve in uscita. */
export function totaliPerFormato(macchine: Macchina[], formati: FormatoPallet[]): TotaleFormato[] {
  return formati
    .map((formato) => {
      const diFormato = macchine.map(produzioneDi).filter((p) => p.formatoId === formato.id);
      return {
        formato,
        macchine: diFormato.length,
        pezziOra: diFormato.reduce((s, p) => s + capacitaPezziOra(p), 0),
        palletOra: diFormato.reduce((s, p) => s + (palletOra(p) ?? 0), 0),
      };
    })
    .filter((t) => t.macchine > 0);
}
