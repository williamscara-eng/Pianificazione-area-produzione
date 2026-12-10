// Formattazione dei numeri in italiano.

const formatoCm = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 1 });
const formatoM2 = new Intl.NumberFormat('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Lunghezza in cm, es. "1.250 cm". */
export function formattaCm(cm: number): string {
  return `${formatoCm.format(cm)} cm`;
}

/** Superficie da cm² a m², es. "300,00 m²". */
export function formattaM2(cm2: number): string {
  return `${formatoM2.format(cm2 / 10000)} m²`;
}

/** Lunghezza da cm a metri, es. "70,00 m". */
export function formattaM(cm: number): string {
  return `${formatoM2.format(cm / 100)} m`;
}
