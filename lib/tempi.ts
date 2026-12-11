// Calcoli dei tempi di consumo: autonomia del pallet in uso, prossimo cambio, riepilogo per macchinario.
import { efficienzaMacchina } from '@/lib/fermi';
import type { Macchina, Pallet } from '@/types/layout';

/**
 * Consumo medio in pezzi all'ora (0 se non impostato).
 * "efficienza" (0–1) toglie i fermi della macchina: durante pause e risettaggi non si consuma.
 */
export function pezziOra(p: Pallet, efficienza = 1): number {
  if (!(p.consumo > 0)) return 0;
  const nominale = p.unitaConsumo === 'pzOra' ? p.consumo : 3600 / p.consumo;
  return nominale * efficienza;
}

/** Autonomia del pallet in uso, in ore (conta un solo livello). Null se mancano i dati. */
export function autonomiaOre(p: Pallet, efficienza = 1): number | null {
  const velocita = pezziOra(p, efficienza);
  if (!(p.pezziPerPallet > 0) || velocita <= 0) return null;
  return p.pezziPerPallet / velocita;
}

/** Istante (ms) del prossimo cambio: dall'avvio registrato, altrimenti dall'ora attuale. */
export function cambioPrevisto(p: Pallet, adesso: number, efficienza = 1): number | null {
  const ore = autonomiaOre(p, efficienza);
  if (ore === null) return null;
  return (p.avvio ?? adesso) + ore * 3600 * 1000;
}

/** Durata leggibile, es. "3 h 25 min". */
export function formattaDurata(ore: number): string {
  const minutiTotali = Math.round(Math.abs(ore) * 60);
  const h = Math.floor(minutiTotali / 60);
  const m = minutiTotali % 60;
  if (h === 0) return `${m} min`;
  if (h >= 48) return `${Math.floor(h / 24)} g ${h % 24} h`;
  return `${h} h ${m.toString().padStart(2, '0')} min`;
}

/** Orario leggibile, con la data se non è oggi. */
export function formattaOrario(ms: number, adesso: number): string {
  const d = new Date(ms);
  const ora = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === new Date(adesso).toDateString()) return ora;
  return `${d.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit' })} ${ora}`;
}

export interface RiepilogoMacchina {
  id: string | null; // null = pallet non assegnati
  nome: string;
  colore: string;
  pallets: number;
  pezziOra: number;
  primoCambio: number | null;
  palletPrimoCambio: number | null; // numero del pallet da cambiare per primo
}

/** Riepilogo per macchinario: pallet assegnati, consumo totale e primo cambio previsto. */
export function riepilogoMacchine(pallets: Pallet[], macchine: Macchina[], adesso: number): RiepilogoMacchina[] {
  const gruppi: RiepilogoMacchina[] = [
    ...macchine.map((m) => ({ id: m.id, nome: m.nome, colore: m.colore })),
    { id: null, nome: 'Non assegnati', colore: '#94a3b8' },
  ].map((g) => ({ ...g, pallets: 0, pezziOra: 0, primoCambio: null, palletPrimoCambio: null }));

  for (const p of pallets) {
    const gruppo = gruppi.find((g) => g.id === (macchine.some((m) => m.id === p.macchinaId) ? p.macchinaId : null))!;
    const efficienza = efficienzaMacchina(macchine.find((m) => m.id === p.macchinaId));
    gruppo.pallets += 1;
    gruppo.pezziOra += pezziOra(p, efficienza);
    const cambio = cambioPrevisto(p, adesso, efficienza);
    if (cambio !== null && (gruppo.primoCambio === null || cambio < gruppo.primoCambio)) {
      gruppo.primoCambio = cambio;
      gruppo.palletPrimoCambio = p.numero;
    }
  }
  return gruppi.filter((g) => g.id !== null || g.pallets > 0);
}

/** Tempo di un pallet nella finestra di somma per macchinario. */
export interface RigaTempoPallet {
  id: string;
  numero: number;
  livelli: number;
  ore: number | null; // autonomia del pallet in uso (un livello)
  oreConLivelli: number | null; // autonomia contando anche i livelli impilati
}

export interface SommaTempiMacchina {
  id: string | null; // null = pallet non assegnati
  nome: string;
  colore: string;
  righe: RigaTempoPallet[];
  totaleOre: number; // somma delle autonomie dei pallet in uso
  totaleOreConLivelli: number; // somma contando anche i livelli
  senzaDati: number; // pallet senza pezzi o consumo
}

/** Somma dei tempi di tutti i pallet associati a ciascun macchinario. */
export function sommaTempiMacchine(pallets: Pallet[], macchine: Macchina[]): SommaTempiMacchina[] {
  const gruppi: SommaTempiMacchina[] = [
    ...macchine.map((m) => ({ id: m.id as string | null, nome: m.nome, colore: m.colore })),
    { id: null, nome: 'Non assegnati', colore: '#94a3b8' },
  ].map((g) => ({ ...g, righe: [], totaleOre: 0, totaleOreConLivelli: 0, senzaDati: 0 }));

  for (const p of [...pallets].sort((a, b) => a.numero - b.numero)) {
    const idGruppo = macchine.some((m) => m.id === p.macchinaId) ? p.macchinaId : null;
    const g = gruppi.find((x) => x.id === idGruppo)!;
    const ore = autonomiaOre(p, efficienzaMacchina(macchine.find((m) => m.id === p.macchinaId)));
    const oreConLivelli = ore === null ? null : ore * Math.max(1, p.livelli);
    g.righe.push({ id: p.id, numero: p.numero, livelli: p.livelli, ore, oreConLivelli });
    if (ore === null) g.senzaDati += 1;
    else {
      g.totaleOre += ore;
      g.totaleOreConLivelli += oreConLivelli!;
    }
  }
  // I macchinari compaiono sempre; "Non assegnati" solo se ci sono pallet senza macchinario
  return gruppi.filter((g) => g.id !== null || g.righe.length > 0);
}
