# Pianificazione area produzione

Web app per progettare il layout di un'area produttiva: perimetro dell'area, posa dei pallet,
posizione dei macchinari e calcolo dei tempi di consumo dei pezzi.
Tutte le misure sono in **centimetri**. I dati restano nel browser (localStorage) e si possono
esportare o importare in JSON.

**Stack:** Next.js (App Router) · TypeScript · Konva (react-konva) · Zustand

## Stato dello sviluppo

- [x] 1. Perimetro dell'area (rettangolo, forma a L, poligono libero, quote, superficie)
- [x] 2. Pallet (EUR 80×120, 100×120 e formati personalizzati; livelli; rotazione; bordo rosso; contatori)
- [x] 3. Macchinari (nome, colore, rettangolo o poligono, rotazione, duplica, zona di rispetto)
- [x] 4. Pannello tempi di consumo (autonomia del pallet in uso, prossimo cambio, riepilogo per macchinario)
- [x] 5. Capacità di produzione per macchinario (pallet in uscita: formato e pezzi; tempo per pallet e pallet/ora)
- [x] Costi per macchina (pezzo, lavorazione, fermo €/h, % scarti) con somma sul totale pezzi
- [x] Ingresso/uscita merce e totale pezzi per macchina (scheda Macchine, frecce sul disegno)
- [x] 6. Consigli: movimentazioni, ingombri e layout consigliato in un nuovo foglio

### Regole di calcolo

- **Bordo rosso**: l'elemento esce dal perimetro, si sovrappone in pianta a un altro elemento,
  tocca una zona vietata (rettangoli rossi della scheda Area), oppure (solo pallet) entra nella
  zona di rispetto di un macchinario.
- **Fermi macchina** (scheda Tempi, per ogni macchinario): pause operatore in minuti per turno di 8 h
  e risettaggi = errori per turno × minuti per errore. La macchina lavora (480 − fermi) / 480 del turno:
  consumo e capacità di produzione sono ridotti in proporzione (valori medi).
- **Costi** = pezzi × (€ pezzo + € lavorazione) + scarti + fermi. Scarti = pezzi × % scarti × (€ pezzo + € lavorazione),
  il totale pezzi non cambia. Fermi = ore di fermo comprese nel tempo di lavoro × € fermo/h.
  Calcolati sul totale pezzi da fare della scheda Macchine.
- **Consigli (FIFO)**: la merce in entrata si lavora con il metodo FIFO. Il layout consigliato mette il pallet in uso
  (il primo arrivato: già avviato più vecchio, altrimenti numero più basso) davanti al lato di ingresso e gli altri in una
  zona scorta separata (1 o 2 file, ogni pallet raggiungibile) nel punto libero più vicino, con il più vecchio nel posto
  più vicino all'ingresso. Attorno a pallet, scorte e macchine resta libero lo spazio di manovra impostabile
  (predefinito 120 cm); niente sovrapposizioni con zone di rispetto, zone vietate e spazio davanti alle uscite.
  Percorso = distanza in linea d'aria pallet → ingresso × pallet da consumare. I pallet impilati restano impilati,
  con un avviso perché il FIFO non è garantito. Il risultato si apre in un nuovo foglio.
- **Autonomia** = pezzi per pallet ÷ consumo orario, calcolata sul solo pallet in uso (un livello).
  Il consumo si inserisce in pezzi/ora oppure in secondi/pezzo.
- **Prossimo cambio** = ora attuale + autonomia; se si registra l'avvio del pallet
  ("Avviato adesso"), il conteggio parte da quell'istante.

## Fogli di lavoro

In fondo allo schermo c'è una barra di fogli, come in Excel: ogni foglio è un progetto separato.

- **+** → nuovo progetto vuoto, copia del foglio attuale oppure importazione da file JSON.
- Tocca un foglio per aprirlo; tocca di nuovo quello attivo (o tasto destro) per rinominarlo, duplicarlo o eliminarlo.
- "Nuovo" e "Importa JSON" nella barra in alto aprono sempre un nuovo foglio: il progetto attuale non viene sovrascritto.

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

Il progetto Vercel **pianificazione-area-produzione** è collegato a questo repository:

- ogni push sul ramo `main` pubblica in produzione su https://pianificazione-area-produzione.vercel.app;
- gli altri rami generano un'anteprima (protetta da login Vercel).

Per un nuovo progetto: su https://vercel.com/new importa il repository. Vercel riconosce
Next.js da solo, non serve nessuna configurazione né variabile d'ambiente.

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
| Seleziona pallet/macchina | clic | tap |
| Ruota / duplica / elimina | R / Ctrl+D / Canc, oppure la barra in alto sul disegno | barra in alto sul disegno |
