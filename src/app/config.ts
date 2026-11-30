import type { AttributeId } from './core/dashboard-data';
import { formatNumber } from './core/format';

/**
 * Configurazione di Codifico+: etichette, microcopy, tooltip e soglie in un solo file.
 *
 * Qui stanno le scelte decise nella call del 30/11/2026, nate dai feedback del 25-30/11/2026.
 * Per cambiare una scelta ancora aperta (per esempio le soglie della completezza o il testo che
 * sostituisce "il codice resta tuo") basta modificare questo file: le pagine leggono tutte da qui.
 * Ogni blocco indica il punto del documento della call a cui si riferisce.
 */

/* ---- 2.8 Microcopy -------------------------------------------------------------------------- */

/**
 * Parole usate in tutta l'interfaccia. "Registrati" al posto di "censiti" (deciso). "Così lo
 * storico non si perde" al posto di "il codice resta tuo": i codici sono concessi in licenza e non
 * sono un bene dell'azienda. Il testo sostitutivo è una proposta di partenza, ancora da scegliere.
 */
export const MICROCOPY = {
  registered: 'registrati',
  registeredOne: 'registrato',
  keepHistory: 'così lo storico non si perde',
} as const;

/* ---- 1.1 Nome e posizione della voce di menu ------------------------------------------------ */

/**
 * La sezione si chiama "GLN" ovunque: menu, tab, titoli e breadcrumb. È il termine con cui gli
 * utenti la cercano, perché lo usano i certificatori (es. IFS). La spiegazione in linguaggio
 * semplice sta nell'intestazione della pagina e nel tooltip.
 */
export const GLN_SECTION = {
  /** Voce del menu principale. */
  menuLabel: 'GLN',
  /** Titolo della pagina e voce del breadcrumb. */
  pageTitle: 'GLN',
  /**
   * Posizione nel menu: subito dopo questa voce, cioè terza voce di sezione dopo Prefissi e
   * Prodotti. Il GTIN resta il motivo principale per cui le aziende usano Codifico.
   */
  menuAfter: 'Prodotti',
  /** Voci del sottomenu. */
  listLabel: 'Visualizza i GLN',
  createLabel: 'Nuovo GLN',
} as const;

/* ---- 1.3 Tooltip e accessibilità ----------------------------------------------------------- */

export type TermId = 'gln' | 'glnBase' | 'gtin' | 'digitalLink' | 'linkType' | 'dataSource' | 'visits' | 'glnCode';

export interface GlossaryEntry {
  /** La sigla o il nome, in grassetto in cima al tooltip. */
  term: string;
  /** Nome accessibile dell'icona "i", letto dagli screen reader. */
  question: string;
  /** La spiegazione: una o due frasi, in linguaggio semplice. */
  text: string;
  /** Facoltativo: un elenco breve sotto il testo, quando ci sono più casi da distinguere. */
  lines?: string[];
}

/**
 * Glossario dei tooltip informativi (componente ui/info-tip.ts): un'icona "i" accanto a ogni sigla
 * e concetto tecnico (GLN, GTIN, GS1 Digital Link, link type, fonte dati). Il testo è nel codice
 * della pagina e legato all'icona con aria-describedby, quindi lo leggono gli screen reader; si
 * apre al passaggio del mouse, al focus da tastiera e al tocco, e si chiude con Esc.
 * Testi brevi: una o due frasi.
 */
export const GLOSSARY: Record<TermId, GlossaryEntry> = {
  gln: {
    term: 'GLN (Global Location Number)',
    question: 'Cos’è un GLN?',
    text: 'Il codice GS1 che identifica la tua azienda, i suoi luoghi e i suoi reparti. Lo usano clienti, fornitori e certificatori, per esempio IFS.',
  },
  // In homepage, accanto al GLN di base: molti utenti se lo trovano assegnato senza averlo chiesto,
  // perché non presentano certificazioni come IFS.
  glnBase: {
    term: 'GLN di base',
    question: 'A cosa serve il GLN di base?',
    text: 'Il codice GS1 che identifica la tua azienda. Lo trovi già assegnato perché GS1 Italy lo dà a ogni azienda associata, anche se non l’ha chiesto. Ti serve quando un cliente, un fornitore o un ente di certificazione (per esempio IFS) ti chiede il tuo GLN.',
  },
  gtin: {
    term: 'GTIN (Global Trade Item Number)',
    question: 'Cos’è un GTIN?',
    text: 'Il codice GS1 che identifica un prodotto in tutto il mondo. È il numero sotto il codice a barre.',
  },
  digitalLink: {
    term: 'GS1 Digital Link',
    question: 'Cos’è il GS1 Digital Link?',
    text: 'Un solo QR code in etichetta che porta a più contenuti del prodotto: pagina prodotto, allergeni, sostenibilità.',
  },
  linkType: {
    term: 'Tipologia di link (link type)',
    question: 'Cos’è la tipologia di link?',
    text: 'Dice cosa trova chi apre il link, per esempio la pagina del prodotto o gli allergeni. Le tipologie sono quelle dello standard GS1.',
  },
  // Come Codifico riceve i dati dal GDSN e quale fonte prevale. Nessuna modifica funzionale.
  dataSource: {
    term: 'Fonte dei dati',
    question: 'Da dove arrivano i dati dei prodotti?',
    text: 'Da dove arrivano i dati della scheda prodotto:',
    lines: [
      'Locale: inseriti in Codifico.',
      'GDSN: prodotti pubblicati al Target Market Italia o al GLN di Codifico. Codifico registra solo i GTIN che mancano.',
      'Immagino: se un dato arriva anche dal GDSN, vale quello di Immagino, anche negli aggiornamenti.',
    ],
  },
  visits: {
    term: 'Visite ai contenuti',
    question: 'Cosa conta come visita?',
    text: 'Ogni volta che qualcuno apre i contenuti di un tuo prodotto con il GS1 Digital Link: inquadrando il QR code, toccando un link o da un’app. Se la stessa persona li apre due volte, contano due visite.',
  },
  glnCode: {
    term: 'Com’è fatto il GLN',
    question: 'Com’è fatto il codice GLN?',
    text: 'Il GLN ha 13 cifre: il prefisso aziendale assegnato da GS1 Italy, un numero scelto da Codifico e una cifra di controllo che evita errori di lettura.',
  },
};

/* ---- 1.2 GLN in dashboard ------------------------------------------------------------------- */

/**
 * Nessuna sezione nuova: il riquadro "La tua azienda" mostra il GLN di base e sotto, solo se
 * l'azienda ne ha, la voce "Altri N GLN creati" che porta all'elenco completo, da cui se ne
 * aggiungono di nuovi. Va bene anche per chi ha centinaia di GLN.
 */
export const GLN_DASHBOARD = {
  baseLabel: 'GLN di base',
  /** Definizione rivista nella call del 30/11/2026. */
  baseDefinition: 'Il GLN che identifica la tua azienda come soggetto giuridico.',
  baseNote: 'Assegnato da GS1 Italy, non modificabile.',
  /** Voce sotto il GLN di base (bozze escluse, come nel resto della dashboard). */
  othersText: (n: number): string => (n === 1 ? 'Un altro GLN creato' : `Altri ${formatNumber(n)} GLN creati`),
  /** La tab GLN in "Ultimi codici" compare da questo numero di GLN in su (il GLN di base conta). */
  recentTabFrom: 2,
} as const;

/* ---- 2.1 e 2.2 Dashboard: layout fisso e ordine dei blocchi -------------------------------- */

/** I riquadri sotto le schede di sintesi. */
export type BoxId = 'requests' | 'recent' | 'dlDetail' | 'quality';

/**
 * 2.1 Layout predefinito uguale per tutti: schede di sintesi fisse in alto, CTA sempre visibili,
 * riquadri sotto nell'ordine di `defaultOrder`.
 *
 * La dashboard personalizzabile (spostare, compattare o nascondere i riquadri, poi aggiungere o
 * togliere widget) è uno sviluppo futuro, fuori da questo ticket: nel prototipo il tasto
 * "Personalizza" è disattivato con `customizable: false`. Il codice resta pronto: con `true`
 * ricompaiono il tasto, i comandi dei riquadri e il salvataggio per utente.
 */
export const DASHBOARD_LAYOUT = {
  /** Futuro: tasto "Personalizza" e layout salvato per utente. Spento in questo ticket. */
  customizable: false,
  /**
   * 2.2 Ordine dei blocchi: la completezza delle schede sale subito sotto le schede di sintesi;
   * richieste in corso e ultimi codici registrati scendono in fondo (gli ultimi codici si trovano
   * anche nel riepilogo).
   */
  defaultOrder: ['quality', 'dlDetail', 'requests', 'recent'] as BoxId[],
  /** Titoli dei riquadri, usati anche nei comandi di Personalizza. */
  titles: {
    requests: 'Richieste in corso',
    recent: `Ultimi codici ${MICROCOPY.registered}`,
    dlDetail: 'GS1 Digital Link nel dettaglio',
    quality: 'Completezza delle schede prodotto',
  } as Record<BoxId, string>,
  customize: 'Personalizza',
  customizeHint: 'Sposta, compatta o nascondi i riquadri qui sotto. La scelta resta salvata per il tuo utente.',
  done: 'Fine',
  reset: 'Ripristina layout',
  moveUp: 'Sposta su',
  moveDown: 'Sposta giù',
  compact: 'Compatta',
  expand: 'Espandi',
  hide: 'Nascondi',
  show: 'Mostra',
  hiddenNote: 'Nascosto: non compare nella dashboard.',
  /** Utente della demo: la chiave di salvataggio è per utente. */
  demoUser: 'mario.rossi',
} as const;

/* ---- 2.3 Primo accesso (welcome box) ------------------------------------------------------- */

/**
 * Finché l'azienda non ha registrato il primo GTIN, la home mostra la welcome box, i primi passi
 * e il tutorial al posto della dashboard: niente sezioni vuote. Dal primo GTIN registrato (anche
 * in bozza) compare la dashboard completa. Nel prototipo si prova dal pannello demo.
 */
export const WELCOME = {
  /** La dashboard completa compare da questo numero di GTIN registrati. */
  fullDashboardFrom: 1,
  pill: 'Benvenuto',
  title: 'Inizia dal tuo primo prodotto',
  text: 'Codifico assegna a ogni prodotto il suo GTIN, il codice che lo identifica in tutto il mondo, e prepara il codice a barre da stampare.',
  cta: 'Crea il primo prodotto',
  videoCta: 'Guarda il video tutorial',
  stepsTitle: 'Primi passi',
  steps: [
    {
      title: 'Il GLN di base della tua azienda è pronto',
      text: 'Identifica la tua azienda nei documenti con clienti e fornitori. Lo trovi qui a destra, in La tua azienda.',
      done: true,
    },
    {
      title: 'Crea il primo prodotto',
      text: 'Codifico assegna il GTIN dal tuo prefisso aziendale: non devi calcolarlo.',
      done: false,
    },
    {
      title: 'Completa la scheda e finalizza',
      text: 'Marca, descrizione, immagine e contenuto netto: dati completi evitano errori presso i rivenditori.',
      done: false,
    },
    {
      title: 'Stampa il codice a barre e collega i contenuti',
      text: 'Scarica il barcode o il QR code GS1 Digital Link, che porta a pagina prodotto, allergeni e sostenibilità.',
      done: false,
    },
  ],
  tutorialTitle: 'Video tutorial',
  tutorialText: 'Come collegare i contenuti al QR code con il GS1 Digital Link, in 3 minuti.',
} as const;

/* ---- 2.4 Tutorial sempre raggiungibile ------------------------------------------------------ */

/**
 * Il banner si chiude con "Ho capito" e la scelta resta salvata per utente. Il tutorial non si
 * perde: resta nel pannello Guida e in un link fisso "Video tutorial" in home, accanto a Guida.
 */
export const TUTORIAL_ACCESS = {
  homeLink: 'Video tutorial',
  dismissedToast: 'Annuncio chiuso. Il video tutorial resta in alto, accanto a Guida, e nel pannello Guida.',
} as const;

/* ---- 3.1 Link type al primo link ------------------------------------------------------------ */

/**
 * Al primo link di un GTIN la tipologia è già impostata (si può cambiare) e quel link diventa la
 * destinazione principale del QR code. Dal secondo link la scelta è obbligatoria, con una
 * descrizione breve per ogni opzione. Così si parte sempre da un link predefinito.
 */
export const FIRST_LINK = {
  /** Id della tipologia nel vocabolario GS1 (gs1:pip, Pagina informativa di prodotto). */
  linkType: 'pip',
  note: 'È il primo link di questo prodotto: la tipologia è già impostata su «Pagina informativa di prodotto» e il link sarà la destinazione principale del QR code. Puoi cambiarla.',
} as const;

/* ---- 2.3 Completezza delle schede (semaforo) ------------------------------------------------ */

export type CompletenessLevel = 'low' | 'mid' | 'high';

/**
 * Barre arancio, gialle e blu in base alla copertura del dato. Deciso il semaforo; le soglie sono
 * ancora da definire: i valori qui sotto sono quelli iniziali proposti (sotto 50% arancio, 50-89%
 * giallo, da 90% blu). La percentuale è sempre scritta accanto alla barra e sotto soglia c'è
 * un'icona di avviso: il colore non è mai l'unica informazione.
 */
export const COMPLETENESS = {
  low: 0.5,
  high: 0.9,
  levels: {
    low: { label: 'Da completare', color: '#f26334' },
    mid: { label: 'Da migliorare', color: '#f2b200' },
    high: { label: 'Completo', color: '#2e5eaa' },
  } as Record<CompletenessLevel, { label: string; color: string }>,
  /** Azione sulle barre arancio: porta ai prodotti a cui manca quel dato (es. "Aggiungi immagini"). */
  actions: {
    brand: 'Aggiungi la marca',
    description: 'Completa le descrizioni',
    image: 'Aggiungi immagini',
    gpc: 'Aggiungi la classificazione GPC',
    content: 'Aggiungi il contenuto netto',
    countries: 'Aggiungi i paesi di vendita',
  } as Record<AttributeId, string>,
} as const;

/** Livello di una quota (0-1), calcolato sulla percentuale arrotondata che l'utente legge. */
export function completenessLevel(share: number): CompletenessLevel {
  const pct = Math.round(share * 100);
  if (pct < COMPLETENESS.low * 100) return 'low';
  return pct < COMPLETENESS.high * 100 ? 'mid' : 'high';
}
