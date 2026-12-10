'use client';
// Tabella riutilizzabile di vertici X/Y (cm): usata per l'area e per i macchinari a poligono.
import CampoNumero from '@/components/ui/CampoNumero';
import Pulsante from '@/components/ui/Pulsante';
import type { Punto } from '@/types/layout';

interface Props {
  vertici: Punto[];
  onCambia: (indice: number, punto: Punto) => void;
  onInserisci: (dopoIndice: number) => void;
  onRimuovi: (indice: number) => void;
}

export default function TabellaVertici({ vertici, onCambia, onInserisci, onRimuovi }: Props) {
  return (
    <table className="tabella">
      <thead>
        <tr>
          <th>#</th>
          <th>X (cm)</th>
          <th>Y (cm)</th>
          <th aria-label="Azioni" />
        </tr>
      </thead>
      <tbody>
        {vertici.map((v, i) => (
          <tr key={i}>
            <td>{i + 1}</td>
            <td>
              <CampoNumero compatto valore={v.x} onCambia={(x) => onCambia(i, { ...v, x })} />
            </td>
            <td>
              <CampoNumero compatto valore={v.y} onCambia={(y) => onCambia(i, { ...v, y })} />
            </td>
            <td className="tabella-azioni">
              <Pulsante title="Inserisci un vertice dopo questo" onClick={() => onInserisci(i)}>
                +
              </Pulsante>
              <Pulsante title="Elimina vertice" variante="pericolo" disabled={vertici.length <= 3} onClick={() => onRimuovi(i)}>
                ✕
              </Pulsante>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
