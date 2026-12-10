'use client';
// Stato globale dell'app (Zustand), salvato automaticamente in localStorage.
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { verticiL, verticiRettangolo } from '@/lib/geometria';
import type {
  DimensioniL,
  DimensioniRettangolo,
  FormaArea,
  Impostazioni,
  Modalita,
  Progetto,
  Punto,
} from '@/types/layout';

/** Progetto iniziale: area rettangolare 20 × 15 m. */
function progettoIniziale(): Progetto {
  const dimRett = { larghezza: 2000, altezza: 1500 };
  return {
    versione: 1,
    area: { forma: 'rettangolo', vertici: verticiRettangolo(dimRett) },
    dimRett,
    dimL: { larghezza: 2000, altezza: 1500, larghezzaBraccio: 800, altezzaBraccio: 600 },
    impostazioni: { grigliaCm: 10, snap: true },
  };
}

interface StatoLayout extends Progetto {
  // Stato di lavoro (non salvato)
  modalita: Modalita;
  bozza: Punto[]; // vertici del poligono in fase di disegno
  richiestaAdatta: number; // incrementato per chiedere al canvas di adattare la vista

  // Area
  impostaForma: (forma: FormaArea) => void;
  impostaDimRett: (dim: Partial<DimensioniRettangolo>) => void;
  impostaDimL: (dim: Partial<DimensioniL>) => void;
  spostaVertice: (indice: number, punto: Punto) => void;
  inserisciVertice: (dopoIndice: number) => void;
  rimuoviVertice: (indice: number) => void;

  // Disegno del poligono libero
  iniziaDisegno: () => void;
  aggiungiPuntoBozza: (punto: Punto) => void;
  chiudiBozza: () => void;
  annullaDisegno: () => void;

  // Impostazioni e progetto
  impostaGriglia: (cm: number) => void;
  impostaSnap: (attivo: boolean) => void;
  adattaVista: () => void;
  caricaProgetto: (p: Progetto) => void;
  nuovoProgetto: () => void;
}

export const useLayoutStore = create<StatoLayout>()(
  persist(
    (set, get) => ({
      ...progettoIniziale(),
      modalita: 'seleziona',
      bozza: [],
      richiestaAdatta: 0,

      impostaForma: (forma) => {
        const { dimRett, dimL, area } = get();
        if (forma === 'rettangolo') set({ area: { forma, vertici: verticiRettangolo(dimRett) } });
        else if (forma === 'L') set({ area: { forma, vertici: verticiL(dimL) } });
        // Il poligono libero parte dai vertici attuali, che si possono poi modificare
        else set({ area: { forma, vertici: area.vertici } });
      },

      impostaDimRett: (dim) => {
        const dimRett = { ...get().dimRett, ...dim };
        set({ dimRett, area: { forma: 'rettangolo', vertici: verticiRettangolo(dimRett) } });
      },

      impostaDimL: (dim) => {
        const dimL = { ...get().dimL, ...dim };
        set({ dimL, area: { forma: 'L', vertici: verticiL(dimL) } });
      },

      // Spostare un vertice trasforma l'area in poligono libero
      spostaVertice: (indice, punto) =>
        set((s) => ({
          area: {
            forma: 'poligono',
            vertici: s.area.vertici.map((v, i) => (i === indice ? punto : v)),
          },
        })),

      // Inserisce un nuovo vertice a metà del lato che segue "dopoIndice"
      inserisciVertice: (dopoIndice) =>
        set((s) => {
          const v = s.area.vertici;
          const a = v[dopoIndice];
          const b = v[(dopoIndice + 1) % v.length];
          const medio = { x: Math.round((a.x + b.x) / 2), y: Math.round((a.y + b.y) / 2) };
          const nuovi = [...v.slice(0, dopoIndice + 1), medio, ...v.slice(dopoIndice + 1)];
          return { area: { forma: 'poligono', vertici: nuovi } };
        }),

      rimuoviVertice: (indice) =>
        set((s) => {
          if (s.area.vertici.length <= 3) return {};
          return {
            area: { forma: 'poligono', vertici: s.area.vertici.filter((_, i) => i !== indice) },
          };
        }),

      iniziaDisegno: () => set({ modalita: 'disegnaArea', bozza: [] }),

      aggiungiPuntoBozza: (punto) => set((s) => ({ bozza: [...s.bozza, punto] })),

      chiudiBozza: () => {
        const { bozza } = get();
        if (bozza.length < 3) return;
        set({ area: { forma: 'poligono', vertici: bozza }, bozza: [], modalita: 'seleziona' });
      },

      annullaDisegno: () => set({ bozza: [], modalita: 'seleziona' }),

      impostaGriglia: (cm) =>
        set((s) => ({ impostazioni: { ...s.impostazioni, grigliaCm: Math.max(1, cm) } })),

      impostaSnap: (attivo) => set((s) => ({ impostazioni: { ...s.impostazioni, snap: attivo } })),

      adattaVista: () => set((s) => ({ richiestaAdatta: s.richiestaAdatta + 1 })),

      caricaProgetto: (p) =>
        set((s) => ({ ...p, modalita: 'seleziona', bozza: [], richiestaAdatta: s.richiestaAdatta + 1 })),

      nuovoProgetto: () =>
        set((s) => ({
          ...progettoIniziale(),
          modalita: 'seleziona',
          bozza: [],
          richiestaAdatta: s.richiestaAdatta + 1,
        })),
    }),
    {
      name: 'pianificazione-area-v1',
      storage: createJSONStorage(() => localStorage),
      // Salva solo i dati del progetto, non lo stato di lavoro
      partialize: (s): Progetto => ({
        versione: s.versione,
        area: s.area,
        dimRett: s.dimRett,
        dimL: s.dimL,
        impostazioni: s.impostazioni,
      }),
    },
  ),
);

/** Estrae il progetto (solo dati) dallo stato, per l'esportazione. */
export function progettoCorrente(): Progetto {
  const s = useLayoutStore.getState();
  return {
    versione: 1,
    area: s.area,
    dimRett: s.dimRett,
    dimL: s.dimL,
    impostazioni: s.impostazioni as Impostazioni,
  };
}
