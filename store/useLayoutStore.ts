'use client';
// Stato globale dell'app (Zustand), salvato automaticamente in localStorage.
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { centroVista } from '@/lib/centroVista';
import { formatoDi, mezzoIngombro, verticiLocaliMacchina } from '@/lib/elementi';
import { boundingBox, trasla, verticiL, verticiRettangolo } from '@/lib/geometria';
import { nuovoId } from '@/lib/id';
import { FORMATI_PREDEFINITI, normalizzaProgetto } from '@/lib/importExport';
import { inserisciMedio } from '@/lib/poligoni';
import { snapCentro } from '@/lib/snap';
import type {
  DimensioniL,
  DimensioniRettangolo,
  FormaArea,
  Macchina,
  Modalita,
  Pallet,
  Progetto,
  Punto,
  Selezione,
  ZonaVietata,
} from '@/types/layout';

/** Progetto iniziale: area rettangolare 20 × 15 m, nessun pallet né macchinario. */
export function progettoIniziale(): Progetto {
  const dimRett = { larghezza: 2000, altezza: 1500 };
  return {
    versione: 2,
    area: { forma: 'rettangolo', vertici: verticiRettangolo(dimRett) },
    dimRett,
    dimL: { larghezza: 2000, altezza: 1500, larghezzaBraccio: 800, altezzaBraccio: 600 },
    impostazioni: { grigliaCm: 10, snap: true },
    formati: FORMATI_PREDEFINITI,
    pallets: [],
    macchine: [],
    zoneVietate: [],
  };
}

/** Colori proposti per i nuovi macchinari. */
const COLORI_MACCHINE = ['#2563eb', '#16a34a', '#9333ea', '#ea580c', '#0891b2', '#db2777'];

interface StatoLayout extends Progetto {
  // Stato di lavoro (non salvato)
  modalita: Modalita;
  bozza: Punto[];
  richiestaAdatta: number;
  selezione: Selezione;
  spostaConElementi: boolean; // spostando l'area si spostano anche pallet e macchinari

  // Area (punto 1)
  impostaForma: (forma: FormaArea) => void;
  impostaDimRett: (dim: Partial<DimensioniRettangolo>) => void;
  impostaDimL: (dim: Partial<DimensioniL>) => void;
  spostaVertice: (indice: number, punto: Punto) => void;
  inserisciVertice: (dopoIndice: number) => void;
  rimuoviVertice: (indice: number) => void;
  iniziaDisegno: () => void;
  aggiungiPuntoBozza: (punto: Punto) => void;
  chiudiBozza: () => void;
  annullaDisegno: () => void;
  avviaSpostamentoArea: () => void;
  terminaSpostamentoArea: () => void;
  impostaSpostaConElementi: (attivo: boolean) => void;
  spostaArea: (dx: number, dy: number) => void;

  // Zone vietate
  aggiungiZona: () => void;
  aggiornaZona: (id: string, modifiche: Partial<ZonaVietata>) => void;
  eliminaZona: (id: string) => void;

  // Pallet (punto 2)
  aggiungiPallet: (formatoId: string) => void;
  aggiornaPallet: (id: string, modifiche: Partial<Pallet>) => void;
  aggiungiFormato: (nome: string, larghezza: number, profondita: number) => void;
  eliminaFormato: (id: string) => void;

  // Macchinari (punto 3)
  aggiungiMacchina: () => void;
  aggiornaMacchina: (id: string, modifiche: Partial<Macchina>) => void;

  // Azioni comuni sugli elementi
  seleziona: (selezione: Selezione) => void;
  spostaElemento: (tipo: 'pallet' | 'macchina', id: string, posizione: Punto) => void;
  ruotaSelezione: () => void;
  duplicaSelezione: () => void;
  eliminaSelezione: () => void;

  // Impostazioni e progetto
  impostaGriglia: (cm: number) => void;
  impostaSnap: (attivo: boolean) => void;
  impostaSpazioManovra: (cm: number) => void;
  adattaVista: () => void;
  caricaProgetto: (p: Progetto) => void;
  nuovoProgetto: () => void;
}

const statoDiLavoro = { modalita: 'seleziona' as Modalita, bozza: [] as Punto[], selezione: null as Selezione };

export const useLayoutStore = create<StatoLayout>()(
  persist(
    (set, get) => {
      /** Posizione libera vicino al centro della vista, agganciata alla griglia. */
      const posizioneNuova = (mezzaL: number, mezzaA: number): Punto => {
        const { grigliaCm, snap } = get().impostazioni;
        return snapCentro(centroVista(), mezzaL, mezzaA, grigliaCm, snap);
      };

      /** Ingombro di un elemento (metà larghezza/altezza) per lo snap e la duplicazione. */
      const ingombro = (tipo: 'pallet' | 'macchina', id: string) => {
        const s = get();
        if (tipo === 'pallet') {
          const p = s.pallets.find((x) => x.id === id);
          if (!p) return null;
          const f = formatoDi(p, s.formati);
          return mezzoIngombro(f.larghezza, f.profondita, p.rotazione);
        }
        const m = s.macchine.find((x) => x.id === id);
        if (!m) return null;
        const b = boundingBox(verticiLocaliMacchina(m));
        return mezzoIngombro(b.larghezza, b.altezza, m.rotazione);
      };

      return {
        ...progettoIniziale(),
        ...statoDiLavoro,
        richiestaAdatta: 0,
        spostaConElementi: true,

        // ---------- Area ----------
        // Rettangolo e forma a L mantengono la posizione attuale dell'area (angolo in alto a sinistra)
        impostaForma: (forma) => {
          const { dimRett, dimL, area } = get();
          const b = boundingBox(area.vertici);
          if (forma === 'rettangolo') set({ area: { forma, vertici: trasla(verticiRettangolo(dimRett), b.minX, b.minY) } });
          else if (forma === 'L') set({ area: { forma, vertici: trasla(verticiL(dimL), b.minX, b.minY) } });
          else set({ area: { forma, vertici: area.vertici } });
        },

        impostaDimRett: (dim) => {
          const { area } = get();
          const b = boundingBox(area.vertici);
          const dimRett = { ...get().dimRett, ...dim };
          set({ dimRett, area: { forma: 'rettangolo', vertici: trasla(verticiRettangolo(dimRett), b.minX, b.minY) } });
        },

        impostaDimL: (dim) => {
          const { area } = get();
          const b = boundingBox(area.vertici);
          const dimL = { ...get().dimL, ...dim };
          set({ dimL, area: { forma: 'L', vertici: trasla(verticiL(dimL), b.minX, b.minY) } });
        },

        spostaVertice: (indice, punto) =>
          set((s) => ({
            area: { forma: 'poligono', vertici: s.area.vertici.map((v, i) => (i === indice ? punto : v)) },
          })),

        inserisciVertice: (dopoIndice) =>
          set((s) => ({ area: { forma: 'poligono', vertici: inserisciMedio(s.area.vertici, dopoIndice) } })),

        rimuoviVertice: (indice) =>
          set((s) => {
            if (s.area.vertici.length <= 3) return {};
            return { area: { forma: 'poligono', vertici: s.area.vertici.filter((_, i) => i !== indice) } };
          }),

        iniziaDisegno: () => set({ modalita: 'disegnaArea', bozza: [], selezione: null }),
        aggiungiPuntoBozza: (punto) => set((s) => ({ bozza: [...s.bozza, punto] })),
        chiudiBozza: () => {
          const { bozza } = get();
          if (bozza.length < 3) return;
          set({ area: { forma: 'poligono', vertici: bozza }, bozza: [], modalita: 'seleziona' });
        },
        annullaDisegno: () => set({ bozza: [], modalita: 'seleziona' }),

        // Spostamento dell'intera area (con o senza pallet e macchinari)
        avviaSpostamentoArea: () => set({ modalita: 'spostaArea', bozza: [], selezione: null }),
        terminaSpostamentoArea: () => set({ modalita: 'seleziona' }),
        impostaSpostaConElementi: (attivo) => set({ spostaConElementi: attivo }),
        spostaArea: (dx, dy) => {
          if (dx === 0 && dy === 0) return;
          const s = get();
          set({
            area: { forma: s.area.forma, vertici: trasla(s.area.vertici, dx, dy) },
            // Le zone vietate fanno parte dell'area: si spostano sempre con lei
            zoneVietate: s.zoneVietate.map((z) => ({ ...z, x: z.x + dx, y: z.y + dy })),
            ...(s.spostaConElementi && {
              pallets: s.pallets.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy })),
              macchine: s.macchine.map((m) => ({ ...m, x: m.x + dx, y: m.y + dy })),
            }),
          });
        },

        // ---------- Zone vietate ----------
        aggiungiZona: () => {
          const s = get();
          const pos = posizioneNuova(100, 100); // centro della vista, angolo agganciato alla griglia
          const zona: ZonaVietata = {
            id: nuovoId('zon'),
            nome: `Zona vietata ${s.zoneVietate.length + 1}`,
            x: pos.x - 100,
            y: pos.y - 100,
            larghezza: 200,
            altezza: 200,
          };
          set({ zoneVietate: [...s.zoneVietate, zona] });
        },

        aggiornaZona: (id, modifiche) =>
          set((s) => ({ zoneVietate: s.zoneVietate.map((z) => (z.id === id ? { ...z, ...modifiche } : z)) })),

        eliminaZona: (id) => set((s) => ({ zoneVietate: s.zoneVietate.filter((z) => z.id !== id) })),

        // ---------- Pallet ----------
        aggiungiPallet: (formatoId) => {
          const s = get();
          const formato = s.formati.find((f) => f.id === formatoId);
          if (!formato) return;
          const numero = s.pallets.reduce((max, p) => Math.max(max, p.numero), 0) + 1;
          const pos = posizioneNuova(formato.larghezza / 2, formato.profondita / 2);
          const pallet: Pallet = {
            id: nuovoId('pal'),
            numero,
            formatoId,
            x: pos.x,
            y: pos.y,
            rotazione: 0,
            livelli: 1,
            pezziPerPallet: 0,
            consumo: 0,
            unitaConsumo: 'pzOra',
            macchinaId: null,
            avvio: null,
          };
          set({ pallets: [...s.pallets, pallet], selezione: { tipo: 'pallet', id: pallet.id } });
        },

        aggiornaPallet: (id, modifiche) =>
          set((s) => ({ pallets: s.pallets.map((p) => (p.id === id ? { ...p, ...modifiche } : p)) })),

        aggiungiFormato: (nome, larghezza, profondita) =>
          set((s) => ({
            formati: [...s.formati, { id: nuovoId('fmt'), nome: nome.trim() || `${larghezza}×${profondita}`, larghezza, profondita }],
          })),

        // Un formato si elimina solo se non è predefinito e nessun pallet lo usa
        eliminaFormato: (id) =>
          set((s) => {
            const formato = s.formati.find((f) => f.id === id);
            if (!formato || formato.predefinito || s.pallets.some((p) => p.formatoId === id)) return {};
            return { formati: s.formati.filter((f) => f.id !== id) };
          }),

        // ---------- Macchinari ----------
        aggiungiMacchina: () => {
          const s = get();
          const indice = s.macchine.length;
          const pos = posizioneNuova(100, 75);
          const macchina: Macchina = {
            id: nuovoId('mac'),
            nome: `Macchina ${indice + 1}`,
            colore: COLORI_MACCHINE[indice % COLORI_MACCHINE.length],
            forma: 'rettangolo',
            larghezza: 200,
            profondita: 150,
            vertici: [],
            x: pos.x,
            y: pos.y,
            rotazione: 0,
            zonaRispetto: 0,
          };
          set({ macchine: [...s.macchine, macchina], selezione: { tipo: 'macchina', id: macchina.id } });
        },

        aggiornaMacchina: (id, modifiche) =>
          set((s) => ({ macchine: s.macchine.map((m) => (m.id === id ? { ...m, ...modifiche } : m)) })),

        // ---------- Azioni comuni ----------
        // Durante lo spostamento dell'area non si selezionano i singoli elementi
        seleziona: (selezione) => set({ selezione: get().modalita === 'spostaArea' ? null : selezione }),

        spostaElemento: (tipo, id, posizione) => {
          if (tipo === 'pallet') get().aggiornaPallet(id, posizione);
          else get().aggiornaMacchina(id, posizione);
        },

        // Pallet: alterna 0°/90°. Macchinari: +90° (la forma può non essere simmetrica)
        ruotaSelezione: () => {
          const { selezione, pallets, macchine, impostazioni } = get();
          if (!selezione) return;
          if (selezione.tipo === 'pallet') {
            const p = pallets.find((x) => x.id === selezione.id);
            if (!p) return;
            const rotazione = (p.rotazione + 90) % 180;
            const i = ingombro('pallet', p.id)!;
            // Dopo la rotazione l'ingombro si scambia: riaggancia alla griglia
            const pos = snapCentro({ x: p.x, y: p.y }, i.mezzaA, i.mezzaL, impostazioni.grigliaCm, impostazioni.snap);
            get().aggiornaPallet(p.id, { rotazione, ...pos });
          } else {
            const m = macchine.find((x) => x.id === selezione.id);
            if (!m) return;
            const i = ingombro('macchina', m.id)!;
            const pos = snapCentro({ x: m.x, y: m.y }, i.mezzaA, i.mezzaL, impostazioni.grigliaCm, impostazioni.snap);
            get().aggiornaMacchina(m.id, { rotazione: (m.rotazione + 90) % 360, ...pos });
          }
        },

        // Il duplicato viene affiancato a destra: comodo per posare file di pallet
        duplicaSelezione: () => {
          const s = get();
          const sel = s.selezione;
          if (!sel) return;
          const i = ingombro(sel.tipo, sel.id);
          if (!i) return;
          if (sel.tipo === 'pallet') {
            const p = s.pallets.find((x) => x.id === sel.id)!;
            const numero = s.pallets.reduce((max, x) => Math.max(max, x.numero), 0) + 1;
            const copia: Pallet = { ...p, id: nuovoId('pal'), numero, x: p.x + i.mezzaL * 2, avvio: null };
            set({ pallets: [...s.pallets, copia], selezione: { tipo: 'pallet', id: copia.id } });
          } else {
            const m = s.macchine.find((x) => x.id === sel.id)!;
            const distanza = i.mezzaL * 2 + Math.max(m.zonaRispetto * 2, 50);
            const copia: Macchina = { ...m, id: nuovoId('mac'), nome: `${m.nome} (copia)`, x: m.x + distanza };
            set({ macchine: [...s.macchine, copia], selezione: { tipo: 'macchina', id: copia.id } });
          }
        },

        // Eliminando un macchinario, i pallet collegati restano senza macchinario
        eliminaSelezione: () => {
          const { selezione } = get();
          if (!selezione) return;
          if (selezione.tipo === 'pallet') {
            set((s) => ({ pallets: s.pallets.filter((p) => p.id !== selezione.id), selezione: null }));
          } else {
            set((s) => ({
              macchine: s.macchine.filter((m) => m.id !== selezione.id),
              pallets: s.pallets.map((p) => (p.macchinaId === selezione.id ? { ...p, macchinaId: null } : p)),
              selezione: null,
            }));
          }
        },

        // ---------- Impostazioni e progetto ----------
        impostaGriglia: (cm) => set((s) => ({ impostazioni: { ...s.impostazioni, grigliaCm: Math.max(1, cm) } })),
        impostaSnap: (attivo) => set((s) => ({ impostazioni: { ...s.impostazioni, snap: attivo } })),
        impostaSpazioManovra: (cm) => set((s) => ({ impostazioni: { ...s.impostazioni, spazioManovra: Math.max(0, cm) } })),
        adattaVista: () => set((s) => ({ richiestaAdatta: s.richiestaAdatta + 1 })),
        caricaProgetto: (p) => set((s) => ({ ...p, ...statoDiLavoro, richiestaAdatta: s.richiestaAdatta + 1 })),
        nuovoProgetto: () =>
          set((s) => ({ ...progettoIniziale(), ...statoDiLavoro, richiestaAdatta: s.richiestaAdatta + 1 })),
      };
    },
    {
      name: 'pianificazione-area-v1',
      version: 2,
      storage: createJSONStorage(() => localStorage),
      // Aggiorna i salvataggi della versione precedente (senza pallet e macchinari)
      migrate: (salvato): Progetto => normalizzaProgetto(salvato) ?? progettoIniziale(),
      // Salva solo i dati del progetto, non lo stato di lavoro
      partialize: (s): Progetto => progettoDa(s),
    },
  ),
);

/** Estrae i soli dati del progetto dallo stato. */
function progettoDa(s: Progetto): Progetto {
  return {
    versione: 2,
    area: s.area,
    dimRett: s.dimRett,
    dimL: s.dimL,
    impostazioni: s.impostazioni,
    formati: s.formati,
    pallets: s.pallets,
    macchine: s.macchine,
    zoneVietate: s.zoneVietate ?? [],
  };
}

/** Progetto corrente, per l'esportazione. */
export function progettoCorrente(): Progetto {
  return progettoDa(useLayoutStore.getState());
}
