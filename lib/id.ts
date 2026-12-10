// Generazione di identificativi univoci per pallet, macchinari e formati.
export function nuovoId(prefisso: string): string {
  const casuale =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefisso}_${Date.now().toString(36)}${casuale}`;
}
