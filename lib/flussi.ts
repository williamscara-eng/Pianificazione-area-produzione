// Flussi della merce: lati di ingresso/uscita, movimentazioni dei pallet e layout consigliato.
import {
  formatoDi,
  mezzoIngombro,
  poligonoMacchina,
  poligonoPallet,
  poligonoZona,
  verticiLocaliMacchina,
  zonaMacchina,
} from '@/lib/elementi';
import { efficienzaMacchina } from '@/lib/fermi';
import { areaPoligono, boundingBox, distanza } from '@/lib/geometria';
import { areaIntersezioneTriangoli, rettangoloCentrato, ruota, triangola } from '@/lib/poligoni';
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

/**
 * Layout consigliato: avvicina i pallet al lato di ingresso della loro macchina,
 * partendo da quelli con più movimentazioni. Ogni posizione deve stare dentro l'area e non
 * toccare macchine, zone di rispetto, zone vietate, altri pallet né lo spazio di uscita.
 * Le macchine non vengono spostate. Restituisce un nuovo progetto: l'originale non cambia.
 */
export function layoutConsigliato(pr: Progetto): { progetto: Progetto; spostati: number } {
  const passo = Math.max(10, pr.impostazioni.grigliaCm);
  const area = pr.area.vertici.length >= 3 ? ostacolo('area', pr.area.vertici) : null;

  // Pallet da riposizionare: assegnati a una macchina con lato di ingresso e con movimentazioni
  const analisi = analizzaFlussi(pr);
  const daSpostare = analisi
    .flatMap((a) => a.righe.filter((r) => r.movimenti > 0 && a.macchina.ingresso).map((r) => ({ ...r, macchina: a.macchina })))
    .sort((a, b) => b.movimenti - a.movimenti);
  const idDaSpostare = new Set(daSpostare.map((r) => r.pallet.id));

  // Ostacoli fissi
  const ostacoli: Ostacolo[] = [
    ...pr.macchine.map((m) => ostacolo(m.id, zonaMacchina(m) ?? poligonoMacchina(m))),
    ...pr.zoneVietate.map((z) => ostacolo(z.id, poligonoZona(z))),
    ...pr.pallets.filter((p) => !idDaSpostare.has(p.id)).map((p) => ostacolo(p.id, poligonoPallet(p, formatoDi(p, pr.formati)))),
    ...pr.macchine.flatMap((m) => {
      const s = spazioUscita(pr, m);
      return s ? [ostacolo(`uscita-${m.id}`, s)] : [];
    }),
  ];

  const valido = (poligono: Punto[]) =>
    (!area || areaPoligono(poligono) - areaIntersezioneTriangoli(poligono, area.triangoli) <= 1) &&
    !ostacoli.some((o) => sovrappone(poligono, o));

  const nuovePosizioni = new Map<string, { x: number; y: number; rotazione: number }>();

  for (const r of daSpostare) {
    const m = r.macchina;
    const formato = formatoDi(r.pallet, pr.formati);
    const { punto, normale } = latoMondo(m, m.ingresso!);
    // Bersaglio: appena fuori dalla zona di rispetto, davanti al lato di ingresso
    const bersaglio = { x: punto.x + normale.x * (m.zonaRispetto + 5), y: punto.y + normale.y * (m.zonaRispetto + 5) };

    type Posizione = { x: number; y: number; rotazione: number; d: number };
    let migliore = null as Posizione | null;
    const passiMax = Math.ceil(2000 / passo); // cerca fino a circa 20 m dal lato di ingresso

    for (let k = 0; k <= passiMax; k++) {
      // Anello quadrato di raggio k passi attorno al bersaglio
      for (let i = -k; i <= k; i++) {
        for (let j = -k; j <= k; j++) {
          if (Math.max(Math.abs(i), Math.abs(j)) !== k) continue;
          for (const rotazione of [0, 90]) {
            const { mezzaL, mezzaA } = mezzoIngombro(formato.larghezza, formato.profondita, rotazione);
            // Il pallet sta dal lato esterno: il centro si allontana di mezzo ingombro dal lato
            const spinta = normale.x !== 0 ? mezzaL : mezzaA;
            const grezzo = { x: bersaglio.x + normale.x * spinta + i * passo, y: bersaglio.y + normale.y * spinta + j * passo };
            const c = snapCentro(grezzo, mezzaL, mezzaA, pr.impostazioni.grigliaCm, pr.impostazioni.snap);
            const d = distanza(c, punto);
            if (migliore && d >= migliore.d) continue;
            if (valido(rettangoloCentrato(c.x, c.y, formato.larghezza, formato.profondita, rotazione))) {
              migliore = { ...c, rotazione, d };
            }
          }
        }
      }
      // Gli anelli successivi sono tutti più lontani del migliore trovato: si può smettere
      if (migliore && (k - 1) * passo > migliore.d) break;
    }

    const attuale = rettangoloCentrato(r.pallet.x, r.pallet.y, formato.larghezza, formato.profondita, r.pallet.rotazione);
    const distanzaAttuale = r.distanzaM * 100;
    if (migliore && migliore.d < distanzaAttuale - 1) {
      nuovePosizioni.set(r.pallet.id, { x: migliore.x, y: migliore.y, rotazione: migliore.rotazione });
      ostacoli.push(ostacolo(r.pallet.id, rettangoloCentrato(migliore.x, migliore.y, formato.larghezza, formato.profondita, migliore.rotazione)));
    } else {
      // Resta dov'è: diventa un ostacolo per i pallet successivi
      ostacoli.push(ostacolo(r.pallet.id, attuale));
    }
  }

  return {
    progetto: { ...pr, pallets: pr.pallets.map((p) => (nuovePosizioni.has(p.id) ? { ...p, ...nuovePosizioni.get(p.id)!, avvio: p.avvio } : p)) },
    spostati: nuovePosizioni.size,
  };
}
