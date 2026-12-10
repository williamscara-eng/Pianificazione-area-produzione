'use client';
// Campo di testo riutilizzabile con etichetta.
import { useId } from 'react';

interface Props {
  etichetta: string;
  valore: string;
  onCambia: (valore: string) => void;
  tipo?: 'text' | 'color';
}

export default function CampoTesto({ etichetta, valore, onCambia, tipo = 'text' }: Props) {
  const id = useId();
  return (
    <label className="campo" htmlFor={id}>
      <span className="campo-etichetta">{etichetta}</span>
      <span className="campo-input">
        <input
          id={id}
          type={tipo}
          value={valore}
          className={tipo === 'color' ? 'campo-colore' : undefined}
          onChange={(e) => onCambia(e.target.value)}
        />
      </span>
    </label>
  );
}
