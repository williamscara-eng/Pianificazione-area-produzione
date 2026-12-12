'use client';
// Layout dell'editor: barra in alto, canvas al centro, pannelli a schede a destra (sotto su mobile).
import { useEffect, useState } from 'react';
import BarraStrumenti from '@/components/pannelli/BarraStrumenti';
import PannelloArea from '@/components/pannelli/PannelloArea';
import PannelloConsigli from '@/components/pannelli/PannelloConsigli';
import PannelloMacchine from '@/components/pannelli/PannelloMacchine';
import PannelloPallet from '@/components/pannelli/PannelloPallet';
import PannelloProduzione from '@/components/pannelli/PannelloProduzione';
import PannelloTempi from '@/components/pannelli/PannelloTempi';
import { useLayoutStore } from '@/store/useLayoutStore';
import BarraFogli from './BarraFogli';
import Canvas from './Canvas';

const SCHEDE = [
  { id: 'area', etichetta: '1 · Area' },
  { id: 'pallet', etichetta: '2 · Pallet' },
  { id: 'macchine', etichetta: '3 · Macchine' },
  { id: 'tempi', etichetta: '4 · Tempi' },
  { id: 'produzione', etichetta: '5 · Produzione' },
  { id: 'consigli', etichetta: '6 · Consigli' },
] as const;

type IdScheda = (typeof SCHEDE)[number]['id'];

/** Scorciatoie da tastiera: R ruota, Ctrl/Cmd+D duplica, Canc elimina, Esc deseleziona. */
function useScorciatoie() {
  useEffect(() => {
    const gestisci = (e: KeyboardEvent) => {
      const bersaglio = e.target as HTMLElement;
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(bersaglio.tagName)) return;
      const s = useLayoutStore.getState();
      if (!s.selezione) return;
      if (e.key === 'r' || e.key === 'R') s.ruotaSelezione();
      else if ((e.ctrlKey || e.metaKey) && (e.key === 'd' || e.key === 'D')) {
        e.preventDefault();
        s.duplicaSelezione();
      } else if (e.key === 'Delete' || e.key === 'Backspace') s.eliminaSelezione();
      else if (e.key === 'Escape') s.seleziona(null);
    };
    window.addEventListener('keydown', gestisci);
    return () => window.removeEventListener('keydown', gestisci);
  }, []);
}

export default function Editor() {
  const [scheda, setScheda] = useState<IdScheda>('area');
  useScorciatoie();

  return (
    <div className="app">
      <BarraStrumenti />
      <div className="corpo">
        <Canvas />
        <aside className="pannello">
          <nav className="schede" aria-label="Sezioni">
            {SCHEDE.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`scheda ${scheda === s.id ? 'scheda-attiva' : ''}`}
                onClick={() => setScheda(s.id)}
              >
                {s.etichetta}
              </button>
            ))}
          </nav>
          {scheda === 'area' && <PannelloArea />}
          {scheda === 'pallet' && <PannelloPallet />}
          {scheda === 'macchine' && <PannelloMacchine />}
          {scheda === 'tempi' && <PannelloTempi />}
          {scheda === 'produzione' && <PannelloProduzione />}
          {scheda === 'consigli' && <PannelloConsigli />}
        </aside>
      </div>
      <BarraFogli />
    </div>
  );
}
