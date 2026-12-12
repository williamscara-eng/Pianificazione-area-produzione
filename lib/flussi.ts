// Flussi della merce: lati di ingresso/uscita, movimentazioni dei pallet e layout consigliato.
import {
  formatoDi,
  mezzoIngombro,
  poligonoMacchina,
  poligonoPallet,
  poligonoZona,
  verticiLocaliMacchina,
} from '@/lib/elementi';
import { efficienzaMacchina } from '@/lib/fermi';
import { areaPoligono, boundingBox, distanza } from '@/lib/geometria';
import { allarga, areaIntersezioneTriangoli, rettangoloCentrato, ruota, triangola } from '@/lib/poligoni';
import { produzioneDi } from '@/lib/produzione';
import { snapCentro } from '@/lib/snap';
import { pezziOra } from '@/lib/tempi';
import type { Lato, Macchina, Pallet, Progetto, Punto } from '@/types/layout';

export const LATI: { valore: Lato; etichetta: string }[] = [
  { valore: 'sopra', etichetta: 'Sopra' },
  { valore: 'sotto', etichetta: 'Sotto' },
  { valore: 'sinistra', etichetta: 'Sinistra' },
  { valore: 'destra', etichetta: 'Destra' },
];

const NORMALI: Record<Lato, Punto> = {
  sopra: { x: 0, y: -1 },
  sotto: { x: 0, y: 1 },
  sinistra: { x: -1, y: 0 },
  destra: { x: 1, y: 0 },
};

/** Punto medio del lato (coordinate locali, centrate sulla macchina) e direzione verso l'esterno. */
export function latoLocale(m: Macchina, lato: Lato): { punto: Punto; normale: Punto } {
  const b = boundingBox(verticiLocaliMacchina(m));
  const n = NORMALI[lato];
  return { punto: { x: (n.x * b.larghezza) / 2, y: (n.y * b.altezza) / 2 }, normale: n };
}

/** Punto medio del lato nel mondo (tiene conto della rotazione) e direzione verso l'esterno. */
export function latoMondo(m: Macchina, lato: Lato): { punto: Punto; normale: Punto } {
  const { punto, normale } = latoLocale(m, lato);
  const p = ruota(punto, m.rotazione);
  const n = ruota(normale, m.rotazione);
  return { punto: { x: p.x + m.x, y: p.y + m.y }, normale: n };
}

/**
 * Pezzi lavorati su cui contare le movimentazioni: il totale della macchina se impostato,
 * altrimenti quanto consuma il pallet in un turno di 8 ore.
 */
function pezziBase(m: Macchina, p: Pallet): { pezzi: number; base: 'totale' | 'turno' } {
  if (m.totalePezzi && m.totalePezzi > 0) return { pezzi: m.totalePezzi, base: 'totale' };
  return { pezzi: pezziOra(p, efficienzaMacchina(m)) * 8, base: 'turno' };
}

export interface MovimentoPallet {
  pallet: Pallet;
  distanzaM: number; // dal centro del pallet al lato di ingresso, in linea d'aria
  movimenti: number; // pallet da portare alla macchina
  percorsoM: number; // distanza × movimenti
}

export interface AnalisiMacchina {
  macchina: Macchina;
  base: 'totale' | 'turno';
  righe: MovimentoPallet[];
  percorsoM: number;
  palletUscita: number | null; // pallet prodotti da portare via
  uscitaLibera: boolean | null; // c'è spazio per un pallet davanti al lato di uscita?
}

/** Spazio davanti al lato di uscita per appoggiare un pallet prodotto. */
export function spazioUscita(pr: Progetto, m: Macchina): Punto[] | null {
  if (!m.uscita) return null;
  const formato = pr.formati.find((f) => f.id === produzioneDi(m).formatoId) ?? pr.formati[0];
  if (!formato) return null;
  const { punto, normale } = latoMondo(m, m.uscita);
  const verticale = normale.x === 0;
  const rot = verticale ? 0 : 90; // lato corto del pallet verso la macchina
  const profondita = formato.profondita;
  const scostamento = m.zonaRispetto + profondita / 2 + 5;
  return rettangoloCentrato(punto.x + normale.x * scostamento, punto.y + normale.y * scostamento, formato.larghezza, formato.profondita, rot);
}

/** Ostacoli del layout con i triangoli già calcolati e l'ingombro per scartare in fretta. */
interface Ostacolo {
  id: string;
  triangoli: Punto[][];
  bbox: ReturnType<typeof boundingBox>;
}

const ostacolo = (id: string, poligono: Punto[]): Ostacolo => ({ id, triangoli: triangola(poligono), bbox: boundingBox(poligono) });

function sovrappone(poligono: Punto[], o: Ostacolo): boolean {
  const b = boundingBox(poligono);
  if (b.maxX <= o.bbox.minX || o.bbox.maxX <= b.minX || b.maxY <= o.bbox.minY || o.bbox.maxY <= b.minY) return false;
  return areaIntersezioneTriangoli(poligono, o.triangoli) > 1;
}

/** Analisi dei flussi di ogni macchina: distanze e movimentazioni dei pallet in ingresso. */
export function analizzaFlussi(pr: Progetto): AnalisiMacchina[] {
  const area = pr.area.vertici.length >= 3 ? ostacolo('area', pr.area.vertici) : null;
  const occupati: Ostacolo[] = [
    ...pr.macchine.map((m) => ostacolo(m.id, poligonoMacchina(m))),
    ...pr.pallets.map((p) => ostacolo(p.id, poligonoPallet(p, formatoDi(p, pr.formati)))),
    ...pr.zoneVietate.map((z) => ostacolo(z.id, poligonoZona(z))),
  ];

  return pr.macchine.map((m) => {
    const assegnati = pr.pallets.filter((p) => p.macchinaId === m.id);
    const righe = assegnati.map((p): MovimentoPallet => {
      const { pezzi } = pezziBase(m, p);
      const movimenti = p.pezziPerPallet > 0 ? Math.ceil(pezzi / p.pezziPerPallet) : 0;
      const arrivo = m.ingresso ? latoMondo(m, m.ingresso).punto : { x: m.x, y: m.y };
      const distanzaM = distanza({ x: p.x, y: p.y }, arrivo) / 100;
      return { pallet: p, distanzaM, movimenti, percorsoM: distanzaM * movimenti };
    });

    const prod = produzioneDi(m);
    const pezziProdotti = m.totalePezzi && m.totalePezzi > 0 ? m.totalePezzi : null;
    const palletUscita = pezziProdotti && prod.pezziPerPallet > 0 ? Math.ceil(pezziProdotti / prod.pezziPerPallet) : null;

    const spazio = spazioUscita(pr, m);
    const uscitaLibera =
      spazio === null
        ? null
        : (!area || areaPoligono(spazio) - areaIntersezioneTriangoli(spazio, area.triangoli) <= 1) &&
          !occupati.some((o) => o.id !== m.id && sovrappone(spazio, o));

    return {
      macchina: m,
      base: assegnati[0] ? pezziBase(m, assegnati[0]).base : m.totalePezzi ? 'totale' : 'turno',
      righe,
      percorsoM: righe.reduce((s, r) => s + r.percorsoM, 0),
      palletUscita,
      uscitaLibera,
    };
  });
}

/** Percorso totale (m) di tutte le movimentazioni in ingresso. */
export function percorsoTotale(analisi: AnalisiMacchina[]): number {
  return analisi.reduce((s, a) => s + a.percorsoM, 0);
}

export const MANOVRA_PREDEFINITA = 120; // cm, transpallet manuale

/** Spazio di manovra impostato nel progetto (cm). */
export function spazioManovra(pr: Progetto): number {
  return pr.impostazioni.spazioManovra ?? MANOVRA_PREDEFINITA;
}

/**
 * Ordine FIFO dei pallet di una macchina: prima quelli già avviati (dal più vecchio),
 * poi gli altri nell'ordine di arrivo (numero progressivo).
 */
export function ordineFifo(pallets: Pallet[]): Pallet[] {
  return [...pallets].sort((a, b) => {
    if (a.avvio !== null && b.avvio !== null) return a.avvio - b.avvio;
    if (a.avvio !== null) return -1;
    if (b.avvio !== null) return 1;
    return a.numero - b.numero;
  });
}

/** Posto calcolato per un pallet nel layout consigliato. */
interface Posto {
  x: number;
  y: number;
  rotazione: number;
}

export interface PianoMacchina {
  macchina: Macchina;
  inUso: Pallet | null; // primo pallet FIFO, davanti all'ingresso
  scorta: Pallet[]; // gli altri, in ordine FIFO (il più vecchio è il più vicino all'ingresso)
  scortaDistanzaM: number | null; // distanza tra zona scorta e lato di ingresso
  nonSistemati: number; // pallet per cui non c'è un posto libero
}

export interface LayoutConsigliato {
  progetto: Progetto;
  spostati: number;
  piani: PianoMacchina[];
}

/**
 * Cerca, ad anelli sempre più larghi attorno al bersaglio, la posizione valida più vicina
 * a "riferimento" per un blocco di pallet. Restituisce il centro del blocco e la variante scelta.
 */
function cercaBlocco<V>(
  varianti: { dati: V; larghezza: number; altezza: number }[],
  bersaglio: Punto,
  riferimento: Punto,
  passo: number,
  raggioMax: number,
  valido: (v: V, centro: Punto) => boolean,
  aggancia: (centro: Punto, mezzaL: number, mezzaA: number) => Punto,
): { dati: V; centro: Punto; d: number } | null {
  let migliore = null as { dati: V; centro: Punto; d: number } | null;
  const anelli = Math.ceil(raggioMax / passo);
  for (let k = 0; k <= anelli; k++) {
    for (let i = -k; i <= k; i++) {
      for (let j = -k; j <= k; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== k) continue;
        for (const v of varianti) {
          const c = aggancia({ x: bersaglio.x + i * passo, y: bersaglio.y + j * passo }, v.larghezza / 2, v.altezza / 2);
          const d = distanza(c, riferimento);
          if (migliore && d >= migliore.d) continue;
          if (valido(v.dati, c)) migliore = { dati: v.dati, centro: c, d };
        }
      }
    }
    // Gli anelli successivi sono più lontani del migliore trovato
    if (migliore && (k - 1) * passo > migliore.d + passo) break;
  }
  return migliore;
}

/**
 * Layout consigliato secondo il metodo FIFO:
 * - il pallet in uso (il primo arrivato) va davanti al lato di ingresso della sua macchina;
 * - gli altri formano una zona scorta separata, nel punto libero più vicino all'ingresso,
 *   con i pallet in fila (al massimo due file, così ognuno resta raggiungibile) e il più vecchio
 *   nel posto più vicino all'ingresso;
 * - attorno a pallet, zone scorta e macchine resta libero lo spazio di manovra dell'operatore;
 * - niente sovrapposizioni con macchine, zone di rispetto, zone vietate, spazio di uscita e altri pallet.
 * Le macchine non vengono spostate. Restituisce un nuovo progetto: l'originale non cambia.
 */
export function layoutConsigliato(pr: Progetto): LayoutConsigliato {
  const manovra = spazioManovra(pr);
  const mezzo = manovra / 2;
  const passo = Math.max(10, pr.impostazioni.grigliaCm);
  const passoRicerca = Math.max(20, passo);
  const aggancia = (c: Punto, mezzaL: number, mezzaA: number) =>
    snapCentro(c, mezzaL, mezzaA, pr.impostazioni.grigliaCm, pr.impostazioni.snap);
  const area = pr.area.vertici.length >= 3 ? ostacolo('area', pr.area.vertici) : null;

  // Macchine con lato di ingresso, a partire da quella con più movimentazioni
  const analisi = analizzaFlussi(pr)
    .filter((a) => a.macchina.ingresso && a.righe.length > 0)
    .sort((a, b) => b.righe.reduce((s, r) => s + r.movimenti, 0) - a.righe.reduce((s, r) => s + r.movimenti, 0));
  const idDaSpostare = new Set(analisi.flatMap((a) => a.righe.map((r) => r.pallet.id)));

  // Ostacoli "rigidi" (il pallet non li deve toccare) e "con manovra" (serve lo spazio dell'operatore)
  const rigidi: Ostacolo[] = pr.zoneVietate.map((z) => ostacolo(z.id, poligonoZona(z)));
  const conManovra: Ostacolo[] = [
    // Tra pallet e macchina restano almeno lo spazio di manovra e la zona di rispetto
    ...pr.macchine.map((m) => ostacolo(m.id, allargaPoligono(poligonoMacchina(m), Math.max(m.zonaRispetto, manovra) - mezzo))),
    ...pr.pallets
      .filter((p) => !idDaSpostare.has(p.id))
      .map((p) => ostacolo(p.id, allargaPoligono(poligonoPallet(p, formatoDi(p, pr.formati)), mezzo))),
    ...pr.macchine.flatMap((m) => {
      const s = spazioUscita(pr, m);
      return s ? [ostacolo(`uscita-${m.id}`, allargaPoligono(s, mezzo))] : [];
    }),
  ];

  /** Il rettangolo sta nell'area, non tocca ostacoli rigidi e, allargato di metà manovra, nemmeno gli altri. */
  const libero = (poligono: Punto[]) => {
    if (area && areaPoligono(poligono) - areaIntersezioneTriangoli(poligono, area.triangoli) > 1) return false;
    if (rigidi.some((o) => sovrappone(poligono, o))) return false;
    const allargato = allargaPoligono(poligono, mezzo);
    return !conManovra.some((o) => sovrappone(allargato, o));
  };

  const posti = new Map<string, Posto>();
  const piani: PianoMacchina[] = [];

  for (const a of analisi) {
    const m = a.macchina;
    const fifo = ordineFifo(a.righe.map((r) => r.pallet));
    const { punto, normale } = latoMondo(m, m.ingresso!);
    let nonSistemati = 0;

    // 1) Pallet in uso davanti all'ingresso, oltre lo spazio per l'operatore
    const primo = fifo[0];
    const f1 = formatoDi(primo, pr.formati);
    const distanzaMacchina = Math.max(m.zonaRispetto, manovra);
    const bersaglio = { x: punto.x + normale.x * distanzaMacchina, y: punto.y + normale.y * distanzaMacchina };
    const varianti1 = [0, 90].map((rot) => {
      const { mezzaL, mezzaA } = mezzoIngombro(f1.larghezza, f1.profondita, rot);
      return { dati: rot, larghezza: mezzaL * 2, altezza: mezzaA * 2 };
    });
    const trovato = cercaBlocco(
      varianti1,
      bersaglio,
      punto,
      passo,
      2000,
      (rot, c) => libero(rettangoloCentrato(c.x, c.y, f1.larghezza, f1.profondita, rot)),
      aggancia,
    );
    const postoPrimo: Posto = trovato
      ? { x: trovato.centro.x, y: trovato.centro.y, rotazione: trovato.dati }
      : { x: primo.x, y: primo.y, rotazione: primo.rotazione };
    if (!trovato) nonSistemati++;
    posti.set(primo.id, postoPrimo);
    conManovra.push(ostacolo(primo.id, allargaPoligono(rettangoloCentrato(postoPrimo.x, postoPrimo.y, f1.larghezza, f1.profondita, postoPrimo.rotazione), mezzo)));

    // 2) Zona scorta: blocco di pallet affiancati (1 o 2 file), nel punto libero più vicino all'ingresso
    const scorta = fifo.slice(1);
    let scortaDistanzaM: number | null = null;
    if (scorta.length > 0) {
      // Per semplicità il blocco usa il formato più grande tra quelli in scorta
      const fs = scorta.map((p) => formatoDi(p, pr.formati));
      const lato1 = Math.max(...fs.map((f) => f.larghezza));
      const lato2 = Math.max(...fs.map((f) => f.profondita));
      type Variante = { colonne: number; righe: number; rot: number; pl: number; pa: number };
      const varianti: { dati: Variante; larghezza: number; altezza: number }[] = [];
      for (const rot of [0, 90]) {
        const pl = rot === 0 ? lato1 : lato2;
        const pa = rot === 0 ? lato2 : lato1;
        for (const file of scorta.length > 1 ? [1, 2] : [1]) {
          const perFila = Math.ceil(scorta.length / file);
          // Fila orizzontale o verticale
          varianti.push({ dati: { colonne: perFila, righe: file, rot, pl, pa }, larghezza: perFila * pl, altezza: file * pa });
          varianti.push({ dati: { colonne: file, righe: perFila, rot, pl, pa }, larghezza: file * pl, altezza: perFila * pa });
        }
      }
      const zona = cercaBlocco(
        varianti,
        { x: postoPrimo.x, y: postoPrimo.y },
        punto,
        passoRicerca,
        2500,
        (v, c) => libero(rettangoloCentrato(c.x, c.y, v.colonne * v.pl, v.righe * v.pa, 0)),
        aggancia,
      );

      if (zona) {
        const v = zona.dati;
        // Posti del blocco, dal più vicino all'ingresso: il pallet più vecchio prende il più vicino
        const celle: Punto[] = [];
        for (let r = 0; r < v.righe; r++) {
          for (let c = 0; c < v.colonne; c++) {
            celle.push({
              x: zona.centro.x - (v.colonne * v.pl) / 2 + v.pl * (c + 0.5),
              y: zona.centro.y - (v.righe * v.pa) / 2 + v.pa * (r + 0.5),
            });
          }
        }
        celle.sort((p, q) => distanza(p, punto) - distanza(q, punto));
        scorta.forEach((p, indice) => {
          const cella = celle[indice];
          posti.set(p.id, { x: cella.x, y: cella.y, rotazione: v.rot });
        });
        scortaDistanzaM = zona.d / 100;
        conManovra.push(ostacolo(`scorta-${m.id}`, allargaPoligono(rettangoloCentrato(zona.centro.x, zona.centro.y, v.colonne * v.pl, v.righe * v.pa, 0), mezzo)));
      } else {
        nonSistemati += scorta.length;
        for (const p of scorta) {
          posti.set(p.id, { x: p.x, y: p.y, rotazione: p.rotazione });
          conManovra.push(ostacolo(p.id, allargaPoligono(poligonoPallet(p, formatoDi(p, pr.formati)), mezzo)));
        }
      }
    }

    piani.push({ macchina: m, inUso: primo, scorta, scortaDistanzaM, nonSistemati });
  }

  let spostati = 0;
  const pallets = pr.pallets.map((p) => {
    const posto = posti.get(p.id);
    if (!posto) return p;
    if (posto.x !== p.x || posto.y !== p.y || posto.rotazione !== p.rotazione) spostati++;
    return { ...p, ...posto };
  });

  return { progetto: { ...pr, pallets }, spostati, piani };
}

/** Allarga un poligono di "distanza" cm (0 = invariato). */
function allargaPoligono(poligono: Punto[], distanzaCm: number): Punto[] {
  return distanzaCm > 0 ? allarga(poligono, distanzaCm) : poligono;
}
