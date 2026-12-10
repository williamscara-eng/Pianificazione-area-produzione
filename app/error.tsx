'use client';
// Schermata mostrata se l'editor va in errore: riporta il messaggio per poterlo segnalare.
import { useEffect } from 'react';

export default function Errore({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // Cancella i dati salvati, nel caso un salvataggio danneggiato blocchi l'avvio
  const azzera = () => {
    try {
      localStorage.removeItem('pianificazione-area-v1');
    } catch {
      /* localStorage non disponibile */
    }
    location.reload();
  };

  return (
    <div style={{ padding: 24, maxWidth: 720, fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontSize: 20 }}>Si è verificato un errore</h1>
      <p>Copia o fotografa questo messaggio e invialo:</p>
      <pre
        style={{
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          fontSize: 12,
          background: '#fef2f2',
          color: '#7f1d1d',
          padding: 12,
          borderRadius: 6,
        }}
      >
        {error.name}: {error.message}
        {'\n\n'}
        {(error.stack ?? '').split('\n').slice(0, 6).join('\n')}
        {'\n\n'}
        {typeof navigator !== 'undefined' ? navigator.userAgent : ''}
      </pre>
      <div className="gruppo-pulsanti">
        <button type="button" className="pulsante pulsante-primario" onClick={reset}>
          Riprova
        </button>
        <button type="button" className="pulsante" onClick={azzera}>
          Cancella i dati salvati e ricarica
        </button>
      </div>
    </div>
  );
}
