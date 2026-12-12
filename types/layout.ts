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

/** Parametri della forma a L (braccio verticale a sinistra, braccio orizzontale in basso). */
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
  spazioManovra?: number; // cm liberi attorno a pallet e macchine per l'operatore (consigli di layout)
}

/** Formato di pallet (es. EUR 80×120). */
export interface FormatoPallet {
  id: string;
  nome: string;
  larghezza: number; // cm, lato orizzontale a rotazione 0
  profondita: number; // cm, lato verticale a rotazione 0
  predefinito?: boolean; // i formati predefiniti non si possono eliminare
}

/** Unità con cui si esprime il consumo. */
export type UnitaConsumo = 'pzOra' | 'secPezzo';

/** Pallet posato nell'area. La posizione (x, y) è il centro del pallet. */
export interface Pallet {
  id: string;
  numero: number; // numero progressivo mostrato come "P1", "P2"...
  formatoId: string;
  x: number;
  y: number;
  rotazione: number; // 0 o 90 gradi
  livelli: number; // pallet impilati
  // Dati di consumo (punto 4)
  pezziPerPallet: number;
  consumo: number; // valore nell'unità scelta
  unitaConsumo: UnitaConsumo;
  macchinaId: string | null;
  avvio: number | null; // istante (ms) in cui il pallet in uso è stato avviato; null = calcolo dall'ora attuale
}

/** Produzione di un macchinario: capacità e pallet su cui viene messa la merce prodotta. */
export interface ProduzioneMacchina {
  capacita: number; // valore nell'unità scelta
  unita: UnitaConsumo; // pezzi/ora oppure secondi/pezzo
  formatoId: string | null; // formato del pallet in uscita
  pezziPerPallet: number; // pezzi prodotti che stanno su un pallet
}

/** Tempi di fermo di un macchinario, riferiti a un turno di 8 ore. */
export interface FermiMacchina {
  pauseMinuti: number; // pause dell'operatore, minuti per turno
  erroriTurno: number; // errori per turno che richiedono il risettaggio
  minutiErrore: number; // minuti di fermo per ogni risettaggio
}

/** Lato del macchinario (riferito alla macchina non ruotata): da qui entra o esce la merce. */
export type Lato = 'sopra' | 'sotto' | 'sinistra' | 'destra';

/** Costi di un macchinario. */
export interface CostiMacchina {
  costoPezzoGrezzo: number; // € per ogni pezzo da lavorare (materiale in ingresso)
  costoLavorazione: number; // € di lavorazione per ogni pezzo lavorato
  costoFermoOra: number; // € persi per ogni ora di fermo (pause e risettaggi)
  scartiPercento: number; // previsione di scarti, % dei pezzi lavorati
}

/** Forma del macchinario. */
export type FormaMacchina = 'rettangolo' | 'poligono';

/** Macchinario. La posizione (x, y) è il centro del suo ingombro. */
export interface Macchina {
  id: string;
  nome: string;
  colore: string; // #rrggbb
  forma: FormaMacchina;
  larghezza: number; // per il rettangolo
  profondita: number;
  vertici: Punto[]; // per il poligono, coordinate locali in cm
  x: number;
  y: number;
  rotazione: number; // 0, 90, 180, 270 gradi
  zonaRispetto: number; // cm attorno alla macchina, 0 = nessuna
  produzione?: ProduzioneMacchina; // facoltativa: i progetti salvati prima non ce l'hanno
  fermi?: FermiMacchina; // facoltativo, come sopra
  ingresso?: Lato; // lato da cui entra la merce da lavorare
  uscita?: Lato; // lato da cui esce la merce prodotta
  totalePezzi?: number; // pezzi che la macchina dovrà fare in totale
  costi?: CostiMacchina;
}

/** Zona vietata: rettangolo dove non si possono posare pallet né macchinari. (x, y) = angolo in alto a sinistra. */
export interface ZonaVietata {
  id: string;
  nome: string;
  x: number;
  y: number;
  larghezza: number;
  altezza: number;
}

/** Elemento selezionato nel disegno. */
export type Selezione = { tipo: 'pallet' | 'macchina'; id: string } | null;

/** Stato della vista: traslazione in pixel e scala (pixel per cm). */
export interface Vista {
  x: number;
  y: number;
  scala: number;
}

/** Modalità di interazione con il canvas. */
export type Modalita = 'seleziona' | 'disegnaArea' | 'spostaArea';

/** Progetto completo, salvato in localStorage ed esportato in JSON. */
export interface Progetto {
  versione: 2;
  area: Area;
  dimRett: DimensioniRettangolo;
  dimL: DimensioniL;
  impostazioni: Impostazioni;
  formati: FormatoPallet[];
  pallets: Pallet[];
  macchine: Macchina[];
  zoneVietate: ZonaVietata[];
}
