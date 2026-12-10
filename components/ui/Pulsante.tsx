'use client';
// Pulsante riutilizzabile con varianti di stile.
import type { ButtonHTMLAttributes } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: 'primario' | 'secondario' | 'pericolo';
  attivo?: boolean; // per i pulsanti a selezione (es. scelta della forma)
}

export default function Pulsante({ variante = 'secondario', attivo, className = '', ...resto }: Props) {
  const classi = ['pulsante', `pulsante-${variante}`, attivo ? 'pulsante-attivo' : '', className].join(' ');
  return <button type="button" className={classi} {...resto} />;
}
