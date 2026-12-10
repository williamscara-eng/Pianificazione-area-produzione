// Tipi condivisi dell'applicazione. Tutte le misure sono in centimetri.

/** Punto nel piano, in cm. L'asse Y punta verso il basso (come lo schermo). */
export interface Punto {
  x: number;
  y: number;
}

/** Forme disponibili per il perimetro dell'area. */
export type FormaArea = 'rettangolo' | 'L' | 'poligono';

/** Perimetro dell'area produttiva. */
export interface Area {
  forma: FormaArea;
  vertici: Punto[];
}

/** Parametri del rettangolo. */
export interface DimensioniRettangolo {
  larghezza: number;
  altezza: number;
}

/**
 * Parametri della forma a L (braccio verticale a sinistra, braccio orizzontale in basso).
 *  ┌──┐
 *  │  │
 *  │  └─────┐
 *  └────────┘
 */
export interface DimensioniL {
  larghezza: number; // larghezza totale
  altezza: number; // altezza totale
  larghezzaBraccio: number; // larghezza del braccio verticale
  altezzaBraccio: number; // altezza del braccio orizzontale
}

/** Impostazioni di disegno. */
export interface Impostazioni {
  grigliaCm: number;
  snap: boolean;
}

/** Stato della vista: traslazione in pixel e scala (pixel per cm). */
export interface Vista {
  x: number;
  y: number;
  scala: number;
}

/** Modalità di interazione con il canvas. */
export type Modalita = 'seleziona' | 'disegnaArea';

/** Progetto completo, salvato in localStorage ed esportato in JSON. */
export interface Progetto {
  versione: 1;
  area: Area;
  dimRett: DimensioniRettangolo;
  dimL: DimensioniL;
  impostazioni: Impostazioni;
}
