import type { Metadata, Viewport } from 'next';
import './globals.css';
import './elementi.css';

export const metadata: Metadata = {
  title: 'Pianificazione area produzione',
  description: "Layout dell'area produttiva: perimetro, pallet, macchinari e tempi di consumo",
};

// Impedisce lo zoom della pagina su mobile: lo zoom lo gestisce il canvas
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="it">
      <body>{children}</body>
    </html>
  );
}
