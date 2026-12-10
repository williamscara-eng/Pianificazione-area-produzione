'use client';
// Elenco dei motivi per cui un elemento ha il bordo rosso.
import { DESCRIZIONE_MOTIVO, type MotivoConflitto } from '@/lib/elementi';

export default function AvvisiElemento({ motivi }: { motivi?: MotivoConflitto[] }) {
  if (!motivi?.length) return null;
  return (
    <ul className="avvisi">
      {motivi.map((m) => (
        <li key={m}>⚠ L&apos;elemento {DESCRIZIONE_MOTIVO[m]}</li>
      ))}
    </ul>
  );
}
