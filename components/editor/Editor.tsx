'use client';
// Layout dell'editor: barra in alto, canvas al centro, pannelli a destra (sotto su mobile).
import BarraStrumenti from '@/components/pannelli/BarraStrumenti';
import PannelloArea from '@/components/pannelli/PannelloArea';
import Canvas from './Canvas';

export default function Editor() {
  return (
    <div className="app">
      <BarraStrumenti />
      <div className="corpo">
        <Canvas />
        <aside className="pannello">
          <PannelloArea />
        </aside>
      </div>
    </div>
  );
}
