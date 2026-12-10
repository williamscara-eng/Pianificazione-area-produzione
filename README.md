# Pianificazione area produzione

Web app per progettare il layout di un'area produttiva: perimetro dell'area, posa dei pallet,
posizione dei macchinari e calcolo dei tempi di consumo dei pezzi.
Tutte le misure sono in **centimetri**. I dati restano nel browser (localStorage) e si possono
esportare o importare in JSON.

**Stack:** Next.js (App Router) · TypeScript · Konva (react-konva) · Zustand

## Stato dello sviluppo

- [x] 1. Perimetro dell'area (rettangolo, forma a L, poligono libero, quote, superficie)
- [ ] 2. Pallet
- [ ] 3. Macchinari
- [ ] 4. Pannello tempi di consumo

## Installazione in locale

Requisiti: Node.js 20 o superiore.

```bash
npm install
npm run dev
```

Apri http://localhost:3000.

Altri comandi:

```bash
npm run build      # build di produzione (la stessa che esegue Vercel)
npm run typecheck  # controllo dei tipi TypeScript
```

## Deploy su Vercel

1. Pubblica il repository su GitHub.
2. Su https://vercel.com/new importa il repository: Vercel riconosce Next.js da solo,
   non serve nessuna configurazione né variabile d'ambiente.
3. Ogni push sul ramo `main` genera un nuovo deploy di produzione; gli altri rami
   generano un'anteprima.

## Struttura

```
app/                 pagina, layout e stili globali
components/editor/   canvas Konva e forme disegnate
components/pannelli/ pannelli laterali e barra strumenti
components/ui/       componenti di interfaccia riutilizzabili
lib/                 geometria, snap, formattazione, import/export
store/               stato globale con salvataggio in localStorage
types/               tipi TypeScript condivisi
```

## Comandi dell'editor

| Azione | Mouse | Touch |
| --- | --- | --- |
| Zoom | rotella | pizzico a due dita |
| Sposta la vista | trascina lo sfondo | trascina con un dito |
| Sposta un vertice | trascina il cerchio | trascina il cerchio |
| Disegna un poligono | clic sui vertici, clic sul primo o Invio per chiudere, Esc per annullare | tap sui vertici |
