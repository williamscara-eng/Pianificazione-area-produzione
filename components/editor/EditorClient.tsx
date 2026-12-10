'use client';
// Carica l'editor solo nel browser: Konva e localStorage non esistono sul server.
import dynamic from 'next/dynamic';

const Editor = dynamic(() => import('./Editor'), {
  ssr: false,
  loading: () => <div className="caricamento">Caricamento editor…</div>,
});

export default function EditorClient() {
  return <Editor />;
}
