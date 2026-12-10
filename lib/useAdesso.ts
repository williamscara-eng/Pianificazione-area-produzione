'use client';
// Hook con l'ora attuale, aggiornata periodicamente (per i tempi di cambio pallet).
import { useEffect, useState } from 'react';

export function useAdesso(intervalloMs = 30000) {
  const [adesso, setAdesso] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setAdesso(Date.now()), intervalloMs);
    return () => clearInterval(timer);
  }, [intervalloMs]);
  return adesso;
}
