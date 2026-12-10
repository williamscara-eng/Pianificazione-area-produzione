'use client';
// Tabella dei vertici dell'area: modifica diretta delle coordinate X/Y.
import CampoNumero from '@/components/ui/CampoNumero';
import Pulsante from '@/components/ui/Pulsante';
import { useLayoutStore } from '@/store/useLayoutStore';

export default function TabellaCoordinate() {
  const vertici = useLayoutStore((s) => s.area.vertici);
  const spostaVertice = useLayoutStore((s) => s.spostaVertice);
  const inserisciVertice = useLayoutStore((s) => s.inserisciVertice);
  const rimuoviVertice = useLayoutStore((s) => s.rimuoviVertice);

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
              <CampoNumero compatto valore={v.x} onCambia={(x) => spostaVertice(i, { ...v, x })} />
            </td>
            <td>
              <CampoNumero compatto valore={v.y} onCambia={(y) => spostaVertice(i, { ...v, y })} />
            </td>
            <td className="tabella-azioni">
              <Pulsante title="Inserisci un vertice dopo questo" onClick={() => inserisciVertice(i)}>
                +
              </Pulsante>
              <Pulsante
                title="Elimina vertice"
                variante="pericolo"
                disabled={vertici.length <= 3}
                onClick={() => rimuoviVertice(i)}
              >
                ✕
              </Pulsante>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
