// Esportazione e importazione del progetto in formato JSON.
import type { Progetto } from '@/types/layout';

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

/** Controlla che un oggetto abbia la forma minima di un progetto valido. */
export function validaProgetto(dati: unknown): dati is Progetto {
  if (!dati || typeof dati !== 'object') return false;
  const p = dati as Partial<Progetto>;
  const verticiOk =
    Array.isArray(p.area?.vertici) &&
    p.area.vertici.length >= 3 &&
    p.area.vertici.every((v) => Number.isFinite(v?.x) && Number.isFinite(v?.y));
  return (
    p.versione === 1 &&
    verticiOk &&
    ['rettangolo', 'L', 'poligono'].includes(p.area?.forma as string) &&
    !!p.dimRett &&
    !!p.dimL &&
    !!p.impostazioni
  );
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
  if (!validaProgetto(dati)) throw new Error('Il file non contiene un progetto valido.');
  return dati;
}
