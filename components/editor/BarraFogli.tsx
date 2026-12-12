'use client';
// Barra dei fogli in fondo allo schermo, come in Excel: un foglio per progetto.
// Tocca un foglio per aprirlo; tocca di nuovo quello attivo (o tasto destro) per rinominarlo, copiarlo o eliminarlo.
import { useRef, useState } from 'react';
import { leggiProgetto } from '@/lib/importExport';
import { useFogliStore } from '@/store/useFogliStore';

type Menu = { tipo: 'nuovo' } | { tipo: 'foglio'; id: string } | null;

export default function BarraFogli() {
  const fogli = useFogliStore((s) => s.fogli);
  const attivoId = useFogliStore((s) => s.attivoId);
  const apriFoglio = useFogliStore((s) => s.apriFoglio);
  const nuovoFoglio = useFogliStore((s) => s.nuovoFoglio);
  const copiaFoglio = useFogliStore((s) => s.copiaFoglio);
  const importaFoglio = useFogliStore((s) => s.importaFoglio);
  const rinominaFoglio = useFogliStore((s) => s.rinominaFoglio);
  const eliminaFoglio = useFogliStore((s) => s.eliminaFoglio);

  const [menu, setMenu] = useState<Menu>(null);
  const inputFileRef = useRef<HTMLInputElement>(null);
  const attivo = fogli.find((f) => f.id === attivoId);

  const chiudi = () => setMenu(null);

  const importa = async (file: File | undefined) => {
    if (!file) return;
    try {
      importaFoglio(await leggiProgetto(file), file.name.replace(/\.json$/i, ''));
    } catch (errore) {
      alert(errore instanceof Error ? errore.message : 'Importazione non riuscita.');
    }
  };

  const foglioMenu = menu?.tipo === 'foglio' ? fogli.find((f) => f.id === menu.id) : undefined;

  return (
    <footer className="barra-fogli">
      <button type="button" className="foglio-aggiungi" title="Nuovo foglio" onClick={() => setMenu(menu?.tipo === 'nuovo' ? null : { tipo: 'nuovo' })}>
        +
      </button>

      <div className="fogli-schede" role="tablist" aria-label="Fogli di lavoro">
        {fogli.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={f.id === attivoId}
            className={`foglio ${f.id === attivoId ? 'foglio-attivo' : ''}`}
            onClick={() => {
              if (f.id === attivoId) setMenu(menu ? null : { tipo: 'foglio', id: f.id });
              else {
                chiudi();
                apriFoglio(f.id);
              }
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              setMenu({ tipo: 'foglio', id: f.id });
            }}
          >
            {f.nome}
            {f.id === attivoId && <span className="foglio-freccia"> ▾</span>}
          </button>
        ))}
      </div>

      {/* Menu "+": nuovo foglio */}
      {menu?.tipo === 'nuovo' && (
        <div className="menu-fogli" role="menu">
          <button type="button" role="menuitem" onClick={() => { chiudi(); nuovoFoglio(); }}>
            📄 Nuovo progetto vuoto
          </button>
          <button type="button" role="menuitem" onClick={() => { chiudi(); copiaFoglio(attivoId); }}>
            ⧉ Copia di “{attivo?.nome}”
          </button>
          <button type="button" role="menuitem" onClick={() => { chiudi(); inputFileRef.current?.click(); }}>
            📂 Importa da file JSON…
          </button>
        </div>
      )}

      {/* Menu del singolo foglio */}
      {foglioMenu && (
        <div className="menu-fogli" role="menu">
          <div className="menu-titolo">{foglioMenu.nome}</div>
          {foglioMenu.id !== attivoId && (
            <button type="button" role="menuitem" onClick={() => { chiudi(); apriFoglio(foglioMenu.id); }}>
              Apri
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              chiudi();
              const nome = prompt('Nuovo nome del foglio:', foglioMenu.nome);
              if (nome) rinominaFoglio(foglioMenu.id, nome);
            }}
          >
            ✎ Rinomina
          </button>
          <button type="button" role="menuitem" onClick={() => { chiudi(); copiaFoglio(foglioMenu.id); }}>
            ⧉ Duplica
          </button>
          <button
            type="button"
            role="menuitem"
            className="menu-pericolo"
            disabled={fogli.length <= 1}
            onClick={() => {
              chiudi();
              if (confirm(`Eliminare il foglio “${foglioMenu.nome}”? Il progetto verrà cancellato.`)) eliminaFoglio(foglioMenu.id);
            }}
          >
            Elimina
          </button>
        </div>
      )}

      <input
        ref={inputFileRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          importa(e.target.files?.[0]);
          e.target.value = ''; // permette di reimportare lo stesso file
        }}
      />
    </footer>
  );
}
