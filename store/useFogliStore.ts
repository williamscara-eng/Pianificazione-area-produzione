'use client';
// Fogli di lavoro (come i fogli di Excel): ogni foglio è un progetto separato, salvato in localStorage.
// Il foglio attivo vive nell'editor (useLayoutStore); gli altri sono conservati qui come copie complete.
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { nuovoId } from '@/lib/id';
import { normalizzaProgetto } from '@/lib/importExport';
import { progettoCorrente, progettoIniziale, useLayoutStore } from '@/store/useLayoutStore';
import type { Progetto } from '@/types/layout';

export interface Foglio {
  id: string;
  nome: string;
  progetto: Progetto | null; // null = foglio attivo: i suoi dati sono nell'editor
}

interface StatoFogli {
  fogli: Foglio[];
  attivoId: string;
  apriFoglio: (id: string) => void;
  nuovoFoglio: () => void; // progetto vuoto
  copiaFoglio: (id: string) => void; // copia indipendente, da modificare senza toccare l'originale
  importaFoglio: (progetto: Progetto, nome: string) => void;
  rinominaFoglio: (id: string, nome: string) => void;
  eliminaFoglio: (id: string) => void;
}

/** Copia profonda: le modifiche alla copia non toccano mai l'originale. */
const clona = (p: Progetto): Progetto => JSON.parse(JSON.stringify(p));

/** Nome libero, es. "Progetto 3" o "Layout (copia 2)". */
function nomeLibero(base: string, fogli: Foglio[]): string {
  const nomi = new Set(fogli.map((f) => f.nome));
  if (!nomi.has(base)) return base;
  let n = 2;
  while (nomi.has(`${base} ${n}`)) n++;
  return `${base} ${n}`;
}

export const useFogliStore = create<StatoFogli>()(
  persist(
    (set, get) => {
      /** Aggiunge un foglio con il progetto dato e lo apre. */
      const aggiungiEApri = (nome: string, progetto: Progetto) => {
        const foglio: Foglio = { id: nuovoId('fgl'), nome: nomeLibero(nome, get().fogli), progetto };
        set((s) => ({ fogli: [...s.fogli, foglio] }));
        get().apriFoglio(foglio.id);
      };

      return {
        fogli: [{ id: 'fgl_iniziale', nome: 'Progetto 1', progetto: null }],
        attivoId: 'fgl_iniziale',

        // Salva il foglio attivo, poi carica nell'editor quello scelto
        apriFoglio: (id) => {
          const { fogli, attivoId } = get();
          const destinazione = fogli.find((f) => f.id === id);
          if (!destinazione || id === attivoId) return;
          // normalizzaProgetto aggiunge i campi nati dopo il salvataggio del foglio
          const daCaricare = normalizzaProgetto(destinazione.progetto) ?? progettoIniziale();
          const salvato = clona(progettoCorrente());
          set({
            fogli: fogli.map((f) =>
              f.id === attivoId ? { ...f, progetto: salvato } : f.id === id ? { ...f, progetto: null } : f,
            ),
            attivoId: id,
          });
          useLayoutStore.getState().caricaProgetto(daCaricare);
        },

        nuovoFoglio: () => aggiungiEApri(`Progetto ${get().fogli.length + 1}`, progettoIniziale()),

        copiaFoglio: (id) => {
          const { fogli, attivoId } = get();
          const origine = fogli.find((f) => f.id === id);
          if (!origine) return;
          const progetto = id === attivoId ? progettoCorrente() : origine.progetto ?? progettoIniziale();
          aggiungiEApri(`${origine.nome} (copia)`, clona(progetto));
        },

        importaFoglio: (progetto, nome) => aggiungiEApri(nome || 'Importato', clona(progetto)),

        rinominaFoglio: (id, nome) => {
          const pulito = nome.trim();
          if (!pulito) return;
          set((s) => ({ fogli: s.fogli.map((f) => (f.id === id ? { ...f, nome: pulito } : f)) }));
        },

        // Non si elimina l'ultimo foglio; eliminando quello attivo si apre il vicino
        eliminaFoglio: (id) => {
          const { fogli, attivoId } = get();
          if (fogli.length <= 1) return;
          if (id === attivoId) {
            const indice = fogli.findIndex((f) => f.id === id);
            const vicino = fogli[indice + 1] ?? fogli[indice - 1];
            get().apriFoglio(vicino.id);
          }
          set((s) => ({ fogli: s.fogli.filter((f) => f.id !== id) }));
        },
      };
    },
    {
      name: 'pianificazione-fogli-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ fogli: s.fogli, attivoId: s.attivoId }),
    },
  ),
);
