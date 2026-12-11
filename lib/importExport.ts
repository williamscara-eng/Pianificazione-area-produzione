// Esportazione e importazione del progetto in formato JSON, con aggiornamento dei file vecchi.
import type { FormatoPallet, Progetto } from '@/types/layout';

/** Formati di pallet sempre disponibili. */
export const FORMATI_PREDEFINITI: FormatoPallet[] = [
  { id: 'eur', nome: 'EUR 80×120', larghezza: 80, profondita: 120, predefinito: true },
  { id: 'ind', nome: 'Industriale 100×120', larghezza: 100, profondita: 120, predefinito: true },
];

/** Scarica il progetto come file JSON. */
export function esportaProgetto(progetto: Progetto, nomeFile = 'layout-area.json') {
  const blob = new Blob([JSON.stringify(progetto, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nomeFile;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Controlla i dati e li porta alla versione attuale (la versione 1 non aveva pallet né macchine).
 * Restituisce null se i dati non sono un progetto valido.
 */
export function normalizzaProgetto(dati: unknown): Progetto | null {
  if (!dati || typeof dati !== 'object') return null;
  const p = dati as Record<string, unknown> & Partial<Progetto>;
  const verticiOk =
    Array.isArray(p.area?.vertici) &&
    p.area.vertici.length >= 3 &&
    p.area.vertici.every((v) => Number.isFinite(v?.x) && Number.isFinite(v?.y));
  if (!verticiOk || !p.dimRett || !p.dimL || !p.impostazioni) return null;
  if (!['rettangolo', 'L', 'poligono'].includes(p.area?.forma as string)) return null;

  // Mantiene i formati predefiniti e aggiunge quelli personalizzati del file
  const personalizzati = Array.isArray(p.formati) ? p.formati.filter((f) => !f.predefinito) : [];
  return {
    versione: 2,
    area: p.area!,
    dimRett: p.dimRett,
    dimL: p.dimL,
    impostazioni: p.impostazioni,
    formati: [...FORMATI_PREDEFINITI, ...personalizzati],
    pallets: Array.isArray(p.pallets) ? p.pallets : [],
    macchine: Array.isArray(p.macchine) ? p.macchine : [],
    zoneVietate: Array.isArray(p.zoneVietate) ? p.zoneVietate : [],
  };
}

/** Legge un file JSON scelto dall'utente e restituisce il progetto. */
export async function leggiProgetto(file: File): Promise<Progetto> {
  const testo = await file.text();
  let dati: unknown;
  try {
    dati = JSON.parse(testo);
  } catch {
    throw new Error('Il file non è un JSON valido.');
  }
  const progetto = normalizzaProgetto(dati);
  if (!progetto) throw new Error('Il file non contiene un progetto valido.');
  return progetto;
}
