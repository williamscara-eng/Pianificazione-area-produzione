'use client';
// Campo numerico riutilizzabile: permette di cancellare e riscrivere il valore senza scatti.
import { useEffect, useId, useState } from 'react';

interface Props {
  etichetta?: string;
  valore: number;
  onCambia: (valore: number) => void;
  min?: number;
  passo?: number;
  unita?: string;
  compatto?: boolean; // senza etichetta, per le tabelle
}

export default function CampoNumero({ etichetta, valore, onCambia, min, passo = 1, unita, compatto }: Props) {
  const id = useId();
  const [testo, setTesto] = useState(String(valore));

  // Allinea il testo quando il valore cambia dall'esterno (es. trascinamento di un vertice)
  useEffect(() => {
    if (Number(testo.replace(',', '.')) !== valore) setTesto(String(valore));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valore]);

  const conferma = (t: string) => {
    setTesto(t);
    const n = Number(t.replace(',', '.'));
    if (t.trim() === '' || !Number.isFinite(n)) return;
    if (min !== undefined && n < min) return;
    onCambia(n);
  };

  return (
    <label className={compatto ? 'campo campo-compatto' : 'campo'} htmlFor={id}>
      {etichetta && <span className="campo-etichetta">{etichetta}</span>}
      <span className="campo-input">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          value={testo}
          step={passo}
          onChange={(e) => conferma(e.target.value)}
          onBlur={() => setTesto(String(valore))}
        />
        {unita && <span className="campo-unita">{unita}</span>}
      </span>
    </label>
  );
}
