import type { AttributeId } from './core/dashboard-data';
import { formatNumber } from './core/format';
import type { IconName } from './ui/icon';

/**
 * Configurazione di Codifico+: etichette, microcopy, tooltip e soglie in un solo file.
 *
 * Qui stanno le scelte decise nella call del 30/11/2026, nate dai feedback del 25-30/11/2026.
 * Per cambiare una scelta ancora aperta (per esempio le soglie della completezza o il testo che
 * sostituisce "il codice resta tuo") basta modificare questo file: le pagine leggono tutte da qui.
 * Ogni blocco indica il punto del brief per il fornitore (PRD) a cui si riferisce.
 */

/* ---- 2.9 Microcopy -------------------------------------------------------------------------- */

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

export type TermId =
  | 'gln'
  | 'glnBase'
  | 'gtin'
  | 'digitalLink'
  | 'linkType'
  | 'defaultLink'
  | 'dataSource'
  | 'dataSourceVariant'
  | 'visits'
  | 'glnCode';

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

/* ---- 3.2 Filtro per fonte dati (variante demo) --------------------------------------------- */

export type DataSource = 'Locale' | 'GDSN' | 'Immagino';

/**
 * Nomi delle fonti dei dati in tabella, nei filtri, nel tooltip e nell'esportazione. Il filtro di
 * una fonte compare solo se l'azienda ha prodotti arrivati da quella fonte (comportamento attuale).
 */
export const DATA_SOURCES: Record<DataSource, string> = {
  Locale: 'Locale',
  GDSN: 'GDSN',
  Immagino: 'Immagino',
};

/**
 * Da valutare (pannello demo, "Nomi delle fonti dati"): le fonti con il nome del servizio,
 * "Allineo" al posto di "GDSN", coerente con "Immagino". I filtri sono sempre in alto, come card.
 */
export const DATA_SOURCES_VARIANT: Record<DataSource, string> = {
  Locale: 'Locale',
  GDSN: 'Allineo',
  Immagino: 'Immagino',
};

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
  // 3.1: testo deciso per il link predefinito.
  defaultLink: {
    term: 'Link predefinito',
    question: 'Cos’è il link predefinito?',
    text: 'È la destinazione principale associata al prodotto. Viene utilizzata quando non è disponibile una destinazione più specifica, ad esempio un contenuto nella lingua dell’utente o un tipo di informazione richiesto espressamente.',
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
      `${DATA_SOURCES.Locale}: inseriti in Codifico.`,
      `${DATA_SOURCES.GDSN}: prodotti pubblicati al Target Market Italia o al GLN di Codifico. Codifico registra solo i GTIN che mancano.`,
      `${DATA_SOURCES.Immagino}: se un dato arriva anche da ${DATA_SOURCES.GDSN}, vale quello di ${DATA_SOURCES.Immagino}, anche negli aggiornamenti.`,
    ],
  },
  // 3.2 Lo stesso tooltip nella variante con i filtri in alto, con i nomi dei servizi.
  dataSourceVariant: {
    term: 'Fonte dei dati',
    question: 'Da dove arrivano i dati dei prodotti?',
    text: 'Da dove arrivano i dati della scheda prodotto:',
    lines: [
      `${DATA_SOURCES_VARIANT.Locale}: inseriti in Codifico.`,
      `${DATA_SOURCES_VARIANT.GDSN} (GDSN): prodotti pubblicati al Target Market Italia o al GLN di Codifico. Codifico registra solo i GTIN che mancano.`,
      `${DATA_SOURCES_VARIANT.Immagino}: se un dato arriva anche da ${DATA_SOURCES_VARIANT.GDSN}, vale quello di ${DATA_SOURCES_VARIANT.Immagino}, anche negli aggiornamenti.`,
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
  othersText: (n: number): string =>
    n === 1 ? 'Un altro GLN creato' : `Altri ${formatNumber(n)} GLN creati`,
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
  customizeHint:
    'Sposta, compatta o nascondi i riquadri qui sotto. La scelta resta salvata per il tuo utente.',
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

/* ---- 2.7 Intestazione standard di ogni sezione --------------------------------------------- */

export type SectionId =
  | 'fixed'
  | 'variable'
  | 'cases'
  | 'brands'
  | 'gln'
  | 'digitalLink'
  | 'productSheet'
  | 'caseSheet'
  | 'glnSheet'
  | 'glnNew'
  | 'glnEdit'
  | 'productNew'
  | 'productEdit'
  | 'brandSheet'
  | 'brandNew'
  | 'brandEdit'
  | 'caseNew'
  | 'caseEdit'
  | 'variableSheet'
  | 'variableNew'
  | 'importHub'
  | 'exportHub';

export interface SectionHeader {
  title: string;
  /** Il testo sotto il titolo: cosa c'è nella sezione e cosa ci si fa. */
  description: string;
  /** La guida della sezione (MANUALS); assente nelle pagine che valgono per più sezioni. */
  manual?: ManualId;
}

/**
 * Ogni sezione e ogni scheda ha la stessa intestazione (componente ui/page-header.ts): titolo,
 * sotto un testo che spiega la sezione e il link al manuale di quella sezione. Ci sono anche le
 * sezioni non incluse nella demo (pesi variabili, imballi, marche), come riferimento per lo
 * sviluppo.
 */
export const SECTION_HEADERS: Record<SectionId, SectionHeader> = {
  fixed: {
    title: 'Prodotti a peso fisso',
    description:
      'I prodotti venduti a unità, con un peso o un volume sempre uguale, come un pacco di pasta da 500 g. Qui crei i GTIN, completi le schede e scarichi codici a barre e QR code.',
    manual: 'fixed',
  },
  variable: {
    title: 'Prodotti a peso variabile',
    description:
      'I prodotti venduti a peso, come salumi e formaggi al banco: il prezzo cambia da un pezzo all’altro. Qui richiedi i codici e segui le richieste.',
    manual: 'variable',
  },
  cases: {
    title: 'Imballi',
    description:
      'Cartoni, fardelli e pallet che contengono i tuoi prodotti. Qui codifichi ogni imballo e indichi cosa contiene e in che quantità.',
    manual: 'cases',
  },
  brands: {
    title: 'Marche',
    description:
      'Le marche con cui vendi i tuoi prodotti. Le registri una volta e le scegli quando crei un prodotto.',
    manual: 'brands',
  },
  gln: {
    title: GLN_SECTION.pageTitle,
    description:
      'Il GLN è il codice GS1 che identifica un soggetto, come la tua azienda o un suo reparto, oppure un luogo, come un magazzino, un punto vendita o un furgone. Clienti, fornitori e trasportatori lo usano in ordini, fatture e consegne.',
    manual: 'gln',
  },
  digitalLink: {
    title: 'GS1 Digital Link',
    description:
      'I contenuti collegati al QR code dei tuoi prodotti: pagina prodotto, allergeni, sostenibilità. Scegli tu dove arriva chi lo inquadra.',
    manual: 'digitalLink',
  },
  productSheet: {
    title: 'Scheda prodotto',
    description:
      'I dati del prodotto, il codice a barre da stampare e i contenuti collegati con il GS1 Digital Link. Più la scheda è completa, meno errori ci sono presso i rivenditori.',
    manual: 'fixed',
  },
  caseSheet: {
    title: 'Scheda imballo',
    description: 'I dati dell’imballo, cosa contiene e il codice a barre da stampare.',
    manual: 'cases',
  },
  glnSheet: {
    title: 'Scheda GLN',
    description:
      'I dati del GLN: cosa identifica, dove si trova, di cosa fa parte e se è pubblicato sul registro GS1.',
    manual: 'gln',
  },
  glnNew: {
    title: GLN_SECTION.createLabel,
    description: 'Il codice GLN lo assegna Codifico: tu indichi cosa identifica e dove si trova.',
    manual: 'gln',
  },
  glnEdit: {
    title: 'Modifica GLN',
    description: 'Aggiorna i dati del GLN: il codice resta lo stesso.',
    manual: 'gln',
  },
  productNew: {
    title: 'Nuovo prodotto',
    description:
      'Un prodotto a peso fisso: descrivilo, il GTIN lo assegna Codifico dal prefisso della tua azienda. Imballi e prodotti a peso variabile hanno la loro sezione.',
    manual: 'fixed',
  },
  productEdit: {
    title: 'Modifica prodotto',
    description: 'Completa i dati e finalizza: avrai il codice a barre da stampare.',
    manual: 'fixed',
  },
  brandSheet: {
    title: 'Scheda marca',
    description: 'La marca, la lingua in cui è registrata e in quanti prodotti la usi.',
    manual: 'brands',
  },
  brandNew: {
    title: 'Nuova marca',
    description: 'Registra la marca una volta sola: poi la scegli quando crei un prodotto.',
    manual: 'brands',
  },
  brandEdit: {
    title: 'Modifica marca',
    description: 'Correggi il nome o la lingua della marca.',
    manual: 'brands',
  },
  caseNew: {
    title: 'Nuovo imballo',
    description: 'Scegli il tipo di imballo e indica cosa contiene: il GTIN lo assegna Codifico.',
    manual: 'cases',
  },
  caseEdit: {
    title: 'Modifica imballo',
    description: 'Completa i dati e finalizza: avrai il codice a barre da stampare.',
    manual: 'cases',
  },
  variableSheet: {
    title: 'Scheda prodotto a peso variabile',
    description: 'Il codice a peso variabile, il tipo di codice e la descrizione del prodotto.',
    manual: 'variable',
  },
  variableNew: {
    title: 'Nuovo prodotto a peso variabile',
    description:
      'Richiedi a GS1 Italy il codice per un prodotto fresco venduto a peso: lo assegna dopo una verifica.',
    manual: 'variable',
  },
  importHub: {
    title: 'Importa',
    description:
      'Carica molti dati in una volta da un file Excel o CSV. Scegli cosa importare: ogni importazione ha il suo modello e Codifico controlla ogni riga prima di importarla.',
  },
  exportHub: {
    title: 'Esporta',
    description:
      'Scarica i tuoi dati in un file Excel. Scegli cosa includere: ogni contenuto è un foglio dello stesso file, così hai prodotti e link GS1 Digital Link insieme ma separati.',
  },
};

/* ---- Sezioni Marche, Imballi e Prodotti a peso variabile (2.7, 2.8, 4) --------------------- */

/** Colori degli stati, gli stessi dei badge in tabella. */
export const STATUS_COLORS: Record<string, string> = {
  Bozza: '#0f6fb5',
  Finalizzato: '#6dbb3c',
  Cancellato: '#a8b3bd',
  'In verifica': '#d98a00',
};

export const BRAND_FORM = {
  langs: ['Italiano', 'Inglese', 'Francese', 'Tedesco', 'Spagnolo'],
  nameHint:
    'Detta anche brand: il nome con cui vendi il prodotto, per esempio «Linea Esempio». Maiuscole e minuscole non fanno una marca nuova.',
  duplicate: (name: string, lang: string): string =>
    `Esiste già la marca «${name}» in ${lang.toLowerCase()}: maiuscole e minuscole non fanno una marca nuova.`,
  required: 'Scrivi il nome della marca.',
} as const;

export const CASE_FORM = {
  kinds: [
    {
      value: 'omogeneo',
      icon: 'package',
      title: 'Omogeneo',
      text: 'Contiene unità dello stesso prodotto, con lo stesso GTIN.',
      examples: ['un cartone da 12 bottiglie della stessa acqua'],
    },
    {
      value: 'misto',
      icon: 'layers',
      title: 'Misto',
      text: 'Contiene prodotti diversi, ognuno con il suo GTIN.',
      examples: ['una confezione regalo con pasta, olio e biscotti'],
    },
  ] as {
    value: 'omogeneo' | 'misto';
    icon: IconName;
    title: string;
    text: string;
    examples: string[];
  }[],
  weightUnits: ['g', 'kg'],
  sizeUnits: ['mm', 'cm'],
  countries: ['Italia', 'Francia', 'Germania', 'Spagna', 'Stati Uniti'],
} as const;

export const VARIABLE_FORM = {
  rulesTitle: 'Prima di richiedere un codice a peso variabile',
  rules: [
    'È una soluzione nazionale: i codici assegnati da GS1 Italy non si usano per i prodotti esportati e venduti in altri paesi.',
    'Si usano solo per i prodotti freschi confezionati e messi in vendita a libero servizio, pronti per essere portati in cassa.',
    'Non si usano per altro: per esempio la gestione del magazzino («carico» e «scarico»), la prezzatura dei prodotti porzionati al banco assistito o l’identificazione degli imballi.',
  ],
  casesNote: 'Per gli imballi a peso variabile c’è una raccomandazione di GS1 Italy.',
  casesLink: 'Leggi la raccomandazione',
  codeTypes: [
    {
      value: 'prezzo',
      icon: 'tag',
      title: 'Con il prezzo',
      text: 'Per i prodotti porzionati e prezzati, destinati al libero servizio e alla barriera casse della GDO (cliente finale).',
      examples: [],
    },
    {
      value: 'peso',
      icon: 'scale',
      title: 'Con il peso',
      text: 'Per i prodotti destinati alla barriera casse del canale Cash & Carry.',
      examples: [],
    },
  ] as {
    value: 'prezzo' | 'peso';
    icon: IconName;
    title: string;
    text: string;
    examples: string[];
  }[],
  categories: [
    'Carne',
    'Salumi',
    'Formaggi',
    'Pesce',
    'Frutta e verdura',
    'Gastronomia',
    'Pane e prodotti da forno',
  ],
  packs: ['Vaschetta', 'Vassoio', 'Sottovuoto', 'Busta', 'Carta alimentare'],
  noBrand: 'Senza marca',
  codeTypeLabel: { prezzo: 'Con il prezzo', peso: 'Con il peso' } as Record<
    'prezzo' | 'peso',
    string
  >,
} as const;

/* ---- 4 Percorso guidato: nuovo prodotto a peso fisso ---------------------------------------- */

/**
 * Creazione e modifica usano gli stessi componenti in tutte le sezioni (ui/form), sul modello del
 * percorso guidato di creazione GLN, con campi che cambiano in base al tipo: tipo di GLN, imballo
 * omogeneo o misto, codice a peso variabile con il prezzo o con il peso. Il prodotto a peso fisso
 * ha un solo tipo: si parte dalla descrizione. Le marche vengono dalla sezione Marche.
 */
export const PRODUCT_FORM = {
  units: ['g', 'kg', 'ml', 'cl', 'l', 'pezzi'],
  countries: ['Italia', 'Francia', 'Germania', 'Spagna', 'Stati Uniti'],
} as const;

/* ---- 2.8 Breadcrumb ------------------------------------------------------------------------- */

/** Un livello del breadcrumb: senza link è la pagina corrente. */
export interface Crumb {
  label: string;
  link?: string | string[];
}

/**
 * Breadcrumb in tutte le pagine sotto la Dashboard, in cima all'intestazione standard, per
 * risalire l'alberatura (es. Dashboard › Prodotti › Prodotti a peso fisso › Scheda prodotto).
 * Ogni livello è cliccabile; l'ultimo è la pagina corrente. "Prodotti" è il gruppo del menu: nel
 * prototipo porta all'elenco dei prodotti a peso fisso, l'unico della demo.
 */
export const BREADCRUMB = {
  ariaLabel: 'Percorso',
  home: { label: 'Dashboard', link: '/dashboard' } as Crumb,
  /** Gruppo del menu senza pagina propria. */
  tools: { label: 'Strumenti' } as Crumb,
  products: { label: 'Prodotti', link: '/prodotti' } as Crumb,
  fixed: { label: SECTION_HEADERS.fixed.title, link: '/prodotti' } as Crumb,
  gln: { label: GLN_SECTION.pageTitle, link: '/gln' } as Crumb,
  variable: { label: SECTION_HEADERS.variable.title, link: '/peso-variabile' } as Crumb,
  cases: { label: SECTION_HEADERS.cases.title, link: '/imballi' } as Crumb,
  brands: { label: SECTION_HEADERS.brands.title, link: '/marche' } as Crumb,
  caseSheet: SECTION_HEADERS.caseSheet.title,
  brandSheet: SECTION_HEADERS.brandSheet.title,
  variableSheet: SECTION_HEADERS.variableSheet.title,
  productSheet: SECTION_HEADERS.productSheet.title,
  glnSheet: SECTION_HEADERS.glnSheet.title,
  edit: 'Modifica',
} as const;

/* ---- 3.1 Link predefinito ------------------------------------------------------------------- */

/**
 * Dove si sceglie il link predefinito (scheda prodotto, tab Digital Link). Sostituisce "Tutti gli
 * utenti verranno reindirizzati automaticamente qui, a meno che…". Il tooltip è nel glossario
 * (defaultLink).
 */
export const DEFAULT_LINK = {
  label: 'Link predefinito',
  help: 'Destinazione utilizzata in assenza di un link più specifico per la lingua dell’utente o per il tipo di informazione richiesto.',
  /** Etichetta in tabella accanto al link scelto. */
  badge: 'Link predefinito',
  updated: 'Link predefinito aggiornato',
} as const;

/* ---- Importazione massiva --------------------------------------------------------------------- */

export type ImportId = 'fixed' | 'cases' | 'brands' | 'gln' | 'links' | 'variable';

export interface ImportTemplate {
  /** 'export': i dati che l'azienda ha già, nel formato del modello. */
  kind: 'export' | 'template';
  icon: IconName;
  title: string;
  text: string;
  points: string[];
  button: string;
  /** Colonne del modello; con l'asterisco quelle obbligatorie. */
  columns: string[];
  /** .csv o .xlsx; un modello .xlsx ha il foglio da compilare con questo nome. */
  file: string;
  sheet?: string;
  /** Il modello Excel ha anche il foglio «Tipi di link», con i codici da usare. */
  linkTypes?: boolean;
  /** È il modello prodotti a più fogli (PRODUCT_WORKBOOK), o i dati dell'azienda in quel formato. */
  workbook?: boolean;
}

export interface ImportRowError {
  /** Il foglio del file, quando il file ne ha più di uno (modello prodotti). */
  sheet?: string;
  row: number;
  column: string;
  problem: string;
  fix: string;
}

/* ---- Modello prodotti: un solo file, fogli facoltativi ---------------------------------------- */

export type WorkbookSheetId = 'products' | 'cases' | 'details' | 'contents' | 'links';

/** Un foglio del modello prodotti. */
export interface WorkbookSheet {
  id: WorkbookSheetId;
  /** Nome del foglio nel modello. */
  name: string;
  /** Altri nomi riconosciuti: i modelli semplice ed esteso di oggi, l'esportazione. */
  aliases: string[];
  /** Nei messaggi e nel pulsante: [una riga, più righe]. */
  noun: [string, string];
  /** Il foglio «Prodotti» è il solo da compilare; gli altri hanno la linguetta grigia. */
  optional: boolean;
  /** Prima riga del foglio nel modello, sopra l'intestazione. */
  note: string;
  /** Colonne del modello, con l'asterisco quelle obbligatorie. */
  columns: string[];
  /** Altri nomi delle colonne (in minuscolo, senza asterisco né parentesi) → colonna del modello. */
  columnAliases?: Record<string, string>;
  /** Colonne informative dell'esportazione: Codifico le riconosce e non le importa. */
  info?: string[];
}

/** Colonne del foglio «Prodotti»: le 30 dei modelli semplice ed esteso di Codifico, nello stesso ordine. */
export const PRODUCT_COLUMNS = [
  'GTIN',
  'Categoria GPC*',
  'Contenuto*',
  'Unità misura contenuto*',
  'Lingua',
  'Marca*',
  'Sottomarca',
  'Tipologia di prodotto',
  'Variante prodotto',
  'Descrizione prodotto*',
  'URL dell’immagine',
  'Sito web',
  'Peso netto',
  'Peso lordo',
  'Unità misura peso',
  'Peso netto imperiale',
  'Peso lordo imperiale',
  'Unità misura peso imperiale',
  'Profondità',
  'Larghezza',
  'Altezza',
  'Unità misura dimensioni',
  'Profondità imperiale',
  'Larghezza imperiale',
  'Altezza imperiale',
  'Unità misura dimensioni imperiale',
  'Tipo confezione',
  'Paesi di vendita',
  'Finalizzato',
  'Stato GTIN',
];

/** Colonne dei link GS1 Digital Link: foglio del modello prodotti e modello dei soli link. */
export const LINK_COLUMNS = ['GTIN*', 'Tipo di link*', 'Lingua*', 'URL*', 'Predefinito', 'Attivo'];

/** Colonne del foglio «Dettagli per lingua» (le stesse del foglio «Prodotti», per un'altra lingua). */
export const DETAIL_COLUMNS = [
  'GTIN*',
  'Lingua*',
  'Marca*',
  'Sottomarca',
  'Tipologia di prodotto',
  'Variante prodotto',
  'Descrizione prodotto*',
  'URL dell’immagine',
  'Sito web',
];

const OPTIONAL_TAB = 'B1B9C4';

/**
 * Il modello prodotti: un solo file Excel per tutte le aziende, al posto dei modelli semplice ed
 * esteso. Il foglio «Prodotti» è identico nei due modelli di oggi; l'esteso aggiunge solo fogli.
 * Qui tutti i fogli sono nel file e quelli facoltativi, se vuoti, non vengono considerati.
 * Codifico riconosce fogli e colonne dal nome (anche quelli dei modelli di oggi), non dalla posizione.
 */
export const PRODUCT_WORKBOOK = {
  tabs: { main: '002C6C', optional: OPTIONAL_TAB },
  sheets: [
    {
      id: 'products',
      name: 'Prodotti',
      aliases: ['Prodotti a peso fisso'],
      noun: ['prodotto', 'prodotti'],
      optional: false,
      note: 'Una riga per prodotto. Le colonne con l’asterisco sono obbligatorie, le altre puoi lasciarle vuote. Se lasci vuoto il GTIN, lo assegna Codifico.',
      columns: PRODUCT_COLUMNS,
      columnAliases: {
        'classificazione gpc': 'Categoria GPC',
        'contenuto netto': 'Contenuto',
        'unità di misura': 'Unità misura contenuto',
        descrizione: 'Descrizione prodotto',
        'paese di vendita': 'Paesi di vendita',
        finalizza: 'Finalizzato',
      },
      info: ['Stato', 'Fonte dei dati', 'GS1 Digital Link', 'Data modifica'],
    },
    {
      id: 'cases',
      name: 'Imballi',
      aliases: [],
      noun: ['riga di imballo', 'righe di imballo'],
      optional: true,
      note: 'Facoltativo: compila questo foglio solo se crei anche gli imballi, una riga per prodotto contenuto. Se lo lasci vuoto, Codifico non lo considera.',
      columns: ['GTIN dell’imballo*', 'GTIN del contenuto', 'Quantità'],
      columnAliases: {
        'riferimento imballo': 'GTIN dell’imballo',
        'gtin prodotto contenuto': 'GTIN del contenuto',
      },
      info: ['Descrizione prodotto contenuto', 'Stato', 'Data modifica'],
    },
    {
      id: 'details',
      name: 'Dettagli per lingua',
      aliases: ['Dettagli'],
      noun: ['dettaglio per lingua', 'dettagli per lingua'],
      optional: true,
      note: 'Facoltativo: compila questo foglio solo se descrivi i prodotti in altre lingue, una riga per prodotto e lingua. La lingua principale sta nel foglio Prodotti. Se lo lasci vuoto, Codifico non lo considera.',
      columns: DETAIL_COLUMNS,
    },
    {
      id: 'contents',
      name: 'Contenuti',
      aliases: [],
      noun: ['contenuto in più', 'contenuti in più'],
      optional: true,
      note: 'Facoltativo: compila questo foglio solo se in etichetta c’è più di un contenuto (ad esempio 500 g e 17,6 oz), una riga per contenuto in più. Se lo lasci vuoto, Codifico non lo considera.',
      columns: ['GTIN*', 'Contenuto*', 'Unità misura contenuto*'],
    },
    {
      id: 'links',
      name: 'GS1 Digital Link',
      aliases: ['Digital Link', 'Link'],
      noun: ['link', 'link'],
      optional: true,
      note: 'Facoltativo: compila questo foglio per collegare i contenuti al QR code dei prodotti, una riga per link. I codici sono nel foglio «Tipi di link». Se lo lasci vuoto, Codifico non lo considera.',
      columns: LINK_COLUMNS,
      columnAliases: { indirizzo: 'URL', 'link predefinito': 'Predefinito' },
      info: ['Nome del tipo di link', 'Descrizione prodotto', 'Origine'],
    },
  ] as WorkbookSheet[],
  linkTypes: {
    name: 'Tipi di link',
    note: 'Elenco da consultare: il codice va nella colonna «Tipo di link» del foglio GS1 Digital Link. Questo foglio non si importa.',
    header: ['Codice', 'Nome', 'Descrizione'],
  },
  /** Riepilogo del controllo, foglio per foglio. */
  summary: {
    caption: 'Cosa ha letto Codifico, foglio per foglio',
    rows: (n: number): string => `${n.toLocaleString('it-IT')} ${n === 1 ? 'riga' : 'righe'}`,
    allOk: 'da importare',
    split: (ok: number, ko: number): string =>
      `${ok.toLocaleString('it-IT')} da importare, ${ko.toLocaleString('it-IT')} con errori`,
    empty: 'Vuoto: non considerato',
    unknown: 'Foglio non riconosciuto: non viene importato',
    elsewhere: 'Non si importa da questa pagina: usa Importa prodotti a peso fisso',
    generated: (n: number): string =>
      `${n} ${n === 1 ? 'link generato' : 'link generati'} da Brindo o Ecologicamente: ${n === 1 ? 'non si reimporta' : 'non si reimportano'}`,
    unknownColumn: (column: string, sheet: string): string =>
      `Colonna «${column}» del foglio «${sheet}» non riconosciuta: non viene importata.`,
  },
  /** Pulsante e messaggio finale. */
  primary: (n: number): string =>
    n ? `Importa ${n.toLocaleString('it-IT')} ${n === 1 ? 'riga' : 'righe'}` : 'Importa',
  done: (parts: string[], demoLinks: boolean): string =>
    `Importati ${parts.join(', ')}. Nella demo l’elenco dei prodotti non cambia${demoLinks ? '; i link dei prodotti della demo li trovi nella tab Digital Link' : ''}.`,
};

export interface ImportSection {
  /** Sezione da cui prendere guida e breadcrumb. */
  section: SectionId;
  title: string;
  description: string;
  /** "prodotti", "imballi": nel pulsante e nei messaggi. */
  noun: string;
  back: string;
  templates: ImportTemplate[];
  /** Regole del passo 2, oltre a quelle comuni. */
  tips: string[];
  /** Esempio di controllo, per i file Excel (nella demo non vengono letti) e "Prova con un file di esempio". */
  sample: { rows: number; errors: ImportRowError[] };
  done: (n: number) => string;
}

/**
 * Importazione massiva nelle sezioni, con lo stesso percorso guidato dei moduli (4): scarica il
 * modello, compila il file, caricalo e controlla. Codifico controlla ogni riga prima di importarla
 * e importa solo quelle corrette; per le altre c'è il report degli errori da scaricare.
 * Per il peso variabile ogni riga è una richiesta: GS1 Italy la verifica e assegna la chiave.
 */
export const IMPORT_COMMON = {
  steps: ['Scarica il modello', 'Compila il file', 'Carica il file e controlla'],
  /** Passo 2: poche righe brevi; i dettagli di ogni colonna sono nel manuale della sezione. */
  tips: ['Compila le colonne con l’asterisco e non cambiare i nomi di colonne e fogli.'],
  manualTip: 'Ogni colonna è spiegata nel manuale:',
  drop: 'Trascina qui il file Excel o CSV',
  or: 'oppure',
  choose: 'Scegli il file',
  change: 'Cambia file',
  formats: 'Formati .xlsx, .xls o .csv, al massimo 10 MB.',
  sample: 'Prova con un file di esempio',
  checking: (n: number): string => `Controllo di ${n} righe in corso…`,
  read: 'righe lette',
  ok: 'pronte da importare',
  ko: 'con errori',
  allOk: 'Tutte le righe sono corrette: puoi importarle.',
  someErrors:
    'Le righe con errori non vengono importate. Correggile nel file e ricaricalo, oppure importa adesso le righe corrette.',
  report: 'Scarica il report degli errori',
  /** Note sotto il risultato del controllo, quando non è quello di un file dell'utente. */
  xlsNote:
    'Nella demo i file .xls non vengono letti: il controllo mostra un esempio. I file .xlsx e .csv vengono letti davvero.',
  sampleNote: 'È il controllo di un file di esempio: carica un tuo file per controllarlo.',
  missing: 'Carica il file da importare.',
  nothing: 'Nessuna riga da importare: correggi il file e ricaricalo.',
  tooBig: 'Il file supera i 10 MB: dividilo in più file.',
  wrongType: 'Formato non riconosciuto: carica un file .xlsx, .xls o .csv.',
  unreadable: 'Il file non si apre: salvalo di nuovo da Excel come .xlsx e ricaricalo.',
  noSheet: 'Nel file non c’è un foglio da importare: scarica il modello e copia lì i tuoi dati.',
  primary: (n: number, noun: string): string => (n ? `Importa ${n} ${noun}` : 'Importa'),
} as const;

export const IMPORTS: Record<ImportId, ImportSection> = {
  fixed: {
    section: 'fixed',
    title: 'Importa prodotti a peso fisso',
    description:
      'Carica molti prodotti in una volta: scarica il modello, compilalo e caricalo. Codifico controlla ogni riga prima di importarla.',
    noun: 'prodotti',
    back: '/prodotti',
    templates: [
      {
        kind: 'export',
        icon: 'download',
        title: 'Parti dai tuoi codici',
        text: 'I prodotti che hai già, con le altre lingue e i link GS1 Digital Link, nel formato del modello.',
        points: ['Per aggiornare dati già inseriti', 'Nel file solo i fogli che hanno dati'],
        button: 'Scarica i tuoi prodotti',
        columns: PRODUCT_COLUMNS,
        file: 'prodotti-a-peso-fisso.xlsx',
        workbook: true,
      },
      {
        kind: 'template',
        icon: 'barcode',
        title: 'Modello prodotti',
        text: 'Un solo file Excel per tutti: compili solo quello che ti serve.',
        points: [
          'Foglio «Prodotti»: una riga per prodotto',
          'Imballi, altre lingue, altri contenuti e GS1 Digital Link in fogli facoltativi',
          'I fogli lasciati vuoti non vengono considerati',
        ],
        button: 'Scarica il modello',
        columns: PRODUCT_COLUMNS,
        file: 'modello-prodotti.xlsx',
        workbook: true,
      },
    ],
    tips: [
      'Basta il foglio «Prodotti». Gli altri fogli sono facoltativi: servono ad aggiungere dettagli.',
    ],
    // Solo per i file .xls, che nella demo non vengono letti: "Prova con un file di esempio" controlla un file vero.
    sample: {
      rows: 24,
      errors: [
        {
          sheet: 'Prodotti',
          row: 7,
          column: 'Contenuto',
          problem: 'Cella vuota',
          fix: 'La colonna è obbligatoria: compilala, ad esempio 500',
        },
        {
          sheet: 'Prodotti',
          row: 12,
          column: 'GTIN',
          problem: 'GTIN non valido (8032089001107)',
          fix: 'Controlla le cifre e la cifra di controllo, o lascia la cella vuota',
        },
        {
          sheet: 'Dettagli per lingua',
          row: 4,
          column: 'Lingua',
          problem: 'È la lingua del foglio Prodotti (Italiano)',
          fix: 'Togli la riga: i dati della lingua principale stanno nel foglio Prodotti',
        },
      ],
    },
    done: (n) =>
      `${n} prodotti importati: quelli con «Finalizzato» No restano in bozza. Nella demo l’elenco non cambia.`,
  },
  cases: {
    section: 'cases',
    title: 'Importa imballi',
    description:
      'Carica molti imballi in una volta, omogenei e misti: scarica il modello, compilalo e caricalo. Codifico controlla ogni riga.',
    noun: 'imballi',
    back: '/imballi',
    templates: [
      {
        kind: 'export',
        icon: 'download',
        title: 'Parti dai tuoi imballi',
        text: 'Gli imballi che hai già, nel formato del modello.',
        points: ['Per aggiornare dati già inseriti', 'Le colonne sono già quelle giuste'],
        button: 'Scarica i tuoi imballi',
        columns: [],
        file: 'imballi.csv',
      },
      {
        kind: 'template',
        icon: 'package',
        title: 'Modello imballi',
        text: 'Imballi omogenei e misti nello stesso file.',
        points: [
          'Una riga per ogni prodotto contenuto',
          'Stesso riferimento per i prodotti di un imballo misto',
        ],
        button: 'Scarica il modello',
        columns: [
          'Riferimento imballo*',
          'Tipo (omogeneo/misto)*',
          'GTIN prodotto contenuto*',
          'Quantità*',
          'Peso netto',
          'Peso lordo',
          'Dimensioni',
          'Paesi di vendita',
          'Finalizza (SI/NO)*',
        ],
        file: 'modello-imballi.csv',
      },
    ],
    tips: [
      'Il prodotto contenuto deve essere finalizzato.',
      'Imballo misto: lo stesso «Riferimento imballo» su più righe.',
    ],
    sample: {
      rows: 9,
      errors: [
        {
          row: 4,
          column: 'GTIN prodotto contenuto',
          problem: 'Prodotto in bozza (8032089415217)',
          fix: 'Finalizza il prodotto prima di creare l’imballo',
        },
        {
          row: 7,
          column: 'Quantità',
          problem: 'Valore non numerico («dodici»)',
          fix: 'Scrivi un numero, ad esempio 12',
        },
      ],
    },
    done: (n) => `${n} imballi importati. Nella demo l’elenco non cambia.`,
  },
  brands: {
    section: 'brands',
    title: 'Importa marche',
    description:
      'Registra molte marche in una volta: scarica il modello, compilalo e caricalo. Codifico segnala le marche che hai già.',
    noun: 'marche',
    back: '/marche',
    templates: [
      {
        kind: 'export',
        icon: 'download',
        title: 'Parti dalle tue marche',
        text: 'Le marche che hai già, nel formato del modello.',
        points: ['Per vedere cosa hai già registrato', 'Le colonne sono già quelle giuste'],
        button: 'Scarica le tue marche',
        columns: [],
        file: 'marche.csv',
      },
      {
        kind: 'template',
        icon: 'tag',
        title: 'Modello marche',
        text: 'Due colonne: marca e lingua.',
        points: ['Una riga per marca', 'Per un’altra lingua, una riga in più'],
        button: 'Scarica il modello',
        columns: ['Marca*', 'Lingua*'],
        file: 'modello-marche.csv',
      },
    ],
    tips: ['Maiuscole e minuscole diverse non fanno una marca nuova.'],
    sample: {
      rows: 6,
      errors: [
        {
          row: 3,
          column: 'Marca',
          problem: 'Esiste già («pastificio gs1» in italiano)',
          fix: 'Togli la riga: maiuscole e minuscole non fanno una marca nuova',
        },
      ],
    },
    done: (n) => `${n} marche registrate. Nella demo l’elenco non cambia.`,
  },
  gln: {
    section: 'gln',
    title: 'Importa GLN',
    description:
      'Crea molti GLN in una volta, per esempio tutti i punti vendita: scarica il modello, compilalo e caricalo. Codifico assegna i codici.',
    noun: 'GLN',
    back: '/gln',
    templates: [
      {
        kind: 'export',
        icon: 'download',
        title: 'Parti dai tuoi GLN',
        text: 'I GLN che hai già, nel formato del modello.',
        points: ['Per aggiornare dati già inseriti', 'Le colonne sono già quelle giuste'],
        button: 'Scarica i tuoi GLN',
        columns: [],
        file: 'gln.csv',
      },
      {
        kind: 'template',
        icon: 'map-pin',
        title: 'Modello GLN',
        text: 'Il tipo decide quali colonne servono.',
        points: ['Una riga per GLN', 'L’indirizzo serve ai luoghi fissi'],
        button: 'Scarica il modello',
        columns: [
          'Tipo*',
          'Nome*',
          'Fa parte di (GLN)',
          'Via e numero civico',
          'CAP',
          'Comune',
          'Provincia',
          'Nazione',
          'Pubblica sul registro (SI/NO)',
        ],
        file: 'modello-gln.csv',
      },
    ],
    tips: [
      'Tipo: Azienda, Reparto o funzione, Luogo fisso o Luogo mobile.',
      'Per i luoghi fissi serve l’indirizzo.',
    ],
    sample: {
      rows: 8,
      errors: [
        {
          row: 5,
          column: 'CAP',
          problem: 'Il CAP è di 5 cifre («2010»)',
          fix: 'Scrivi il CAP completo, ad esempio 20100',
        },
        {
          row: 6,
          column: 'Tipo',
          problem: 'Tipo non valido («Magazzino»)',
          fix: 'Per magazzini e punti vendita usa Luogo fisso',
        },
      ],
    },
    done: (n) => `${n} GLN creati. Nella demo l’elenco non cambia.`,
  },
  links: {
    section: 'digitalLink',
    title: 'Importa GS1 Digital Link',
    description:
      'Collega in una volta i contenuti di molti prodotti: scarica il modello, scrivi una riga per link e caricalo. Codifico controlla ogni riga prima di attivare i link.',
    noun: 'link',
    back: '/prodotti',
    templates: [
      {
        kind: 'export',
        icon: 'download',
        title: 'Parti dai tuoi link',
        text: 'I link che hai già, nel formato del modello.',
        points: [
          'Per aggiornare o disattivare link già creati',
          'Le colonne sono già quelle giuste',
        ],
        button: 'Scarica i tuoi link',
        columns: LINK_COLUMNS,
        file: 'gs1-digital-link.xlsx',
        sheet: 'GS1 Digital Link',
        linkTypes: true,
      },
      {
        kind: 'template',
        icon: 'link',
        title: 'Modello GS1 Digital Link',
        text: 'Un file Excel: una riga per link, con prodotto, tipo di contenuto, lingua e indirizzo.',
        points: [
          'Più link per lo stesso prodotto, uno per riga',
          'Lo stesso contenuto in un’altra lingua, una riga in più',
          'Nel foglio «Tipi di link» i codici da usare',
        ],
        button: 'Scarica il modello',
        columns: LINK_COLUMNS,
        file: 'modello-gs1-digital-link.xlsx',
        sheet: 'GS1 Digital Link',
        linkTypes: true,
      },
    ],
    tips: [
      'Il prodotto deve essere finalizzato.',
      'Tipo di link: un codice del foglio «Tipi di link», per esempio gs1:pip.',
      'Un solo link predefinito per prodotto.',
    ],
    // Solo per i file .xls, che nella demo non vengono letti: "Prova con un file di esempio" controlla un file vero.
    sample: {
      rows: 32,
      errors: [
        {
          row: 4,
          column: 'GTIN',
          problem: 'Prodotto in bozza (8032089415217)',
          fix: 'Finalizza il prodotto prima di collegare i contenuti',
        },
        {
          row: 9,
          column: 'URL',
          problem: 'Manca https:// («www.pastificio.example/ricette»)',
          fix: 'Scrivi l’URL completo, con https://',
        },
        {
          row: 15,
          column: 'Tipo di link',
          problem: 'Tipo non riconosciuto («ricette»)',
          fix: 'Usa un codice del foglio «Tipi di link» del modello, per esempio gs1:recipeInfo',
        },
        {
          row: 22,
          column: 'Predefinito',
          problem: 'Secondo link predefinito per 8032089002028',
          fix: 'Lascia Sì su una sola riga per prodotto',
        },
      ],
    },
    done: (n) => `${n} link importati: li trovi nella tab Digital Link dei prodotti.`,
  },
  variable: {
    section: 'variable',
    title: 'Importa prodotti a peso variabile',
    description:
      'Richiedi in una volta i codici di molti prodotti venduti a peso: scarica il modello, scrivi una riga per prodotto e caricalo. Ogni riga diventa una richiesta che GS1 Italy verifica.',
    noun: 'richieste',
    back: '/peso-variabile',
    templates: [
      {
        kind: 'export',
        icon: 'download',
        title: 'Parti dai tuoi prodotti',
        text: 'I prodotti a peso variabile che hai già, nel formato del modello.',
        points: ['Per vedere cosa hai già richiesto', 'Le colonne sono già quelle giuste'],
        button: 'Scarica i tuoi prodotti',
        columns: [],
        file: 'prodotti-a-peso-variabile.csv',
      },
      {
        kind: 'template',
        icon: 'scale',
        title: 'Modello richieste',
        text: 'Una riga per prodotto: nome, tipo di codice e categoria.',
        points: [
          'Con il prezzo: libero servizio e barriera casse',
          'Con il peso: canale Cash & Carry',
        ],
        button: 'Scarica il modello',
        columns: [
          'Nome del prodotto*',
          'Tipo di codice (prezzo/peso)*',
          'Categoria*',
          'Marca',
          'Tipo di confezione',
          'Quantità indicativa',
        ],
        file: 'modello-peso-variabile.csv',
      },
    ],
    tips: [
      'Ogni riga è una richiesta: GS1 Italy la verifica e assegna la chiave.',
      'Tipo di codice: prezzo o peso.',
    ],
    sample: {
      rows: 7,
      errors: [
        {
          row: 3,
          column: 'Tipo di codice',
          problem: 'Valore non valido («etichetta»)',
          fix: 'Scrivi prezzo o peso',
        },
        {
          row: 6,
          column: 'Categoria',
          problem: 'Categoria non prevista («Dolci»)',
          fix: 'Usa una categoria dell’elenco, per esempio Gastronomia',
        },
      ],
    },
    done: (n) => `${n} richieste inviate a GS1 Italy. Nella demo l’elenco non cambia.`,
  },
};

/** Dove si importano i link in blocco: menu «Importa» dell'elenco prodotti e tab Digital Link. */
export const LINK_IMPORT = {
  route: '/prodotti/digital-link/importa',
  menuProducts: 'Prodotti a peso fisso',
  menuLinks: 'GS1 Digital Link',
  tabPrompt: 'Hai molti prodotti?',
  tabLink: 'Importa i link da file',
  tabButton: 'Importa da file',
  done: (created: number, updated: number): string =>
    `${created + updated} link importati${updated ? ` (${created} nuovi, ${updated} aggiornati)` : ''}: li trovi nella tab Digital Link dei prodotti`,
} as const;

/* ---- Esportazione ----------------------------------------------------------------------------- */

export type ExportId = 'fixed' | 'links' | 'cases' | 'variable' | 'brands' | 'gln';

export interface ExportContent {
  id: ExportId;
  label: string;
  icon: IconName;
  /** Cosa c'è nel foglio. */
  text: string;
  /** Nome dell'elemento, per i conteggi: [uno, molti]. */
  noun: [string, string];
  isNew?: boolean;
}

/**
 * Esportazione in Excel. La pagina centrale (Strumenti › Codifico › Esporta) mette nello stesso file
 * i contenuti scelti, un foglio ciascuno; nelle sezioni «Esporta» scarica l'elenco filtrato, con
 * le stesse colonne. I file Excel sono veri anche nella demo (core/xlsx.ts).
 */
export const EXPORT = {
  route: '/strumenti/esporta',
  file: 'codifico-esportazione',
  steps: ['Cosa vuoi esportare?', 'Cosa includere', 'Il tuo file'],
  pickHint: 'Puoi sceglierne più di uno: ogni contenuto è un foglio dello stesso file Excel.',
  selectAll: 'Seleziona tutto',
  selectNone: 'Deseleziona tutto',
  contents: [
    {
      id: 'fixed',
      label: 'Prodotti a peso fisso',
      icon: 'barcode',
      text: 'Le colonne del modello prodotti (GTIN, categoria GPC, contenuto, marca, descrizioni, pesi, misure, paesi), poi stato e fonte dei dati.',
      noun: ['prodotto', 'prodotti'],
    },
    {
      id: 'links',
      label: 'GS1 Digital Link',
      icon: 'link',
      text: 'I link attivi, uno per riga: prodotto, tipo, lingua, indirizzo e predefinito.',
      noun: ['link', 'link'],
      isNew: true,
    },
    {
      id: 'cases',
      label: 'Imballi',
      icon: 'package',
      text: 'Una riga per prodotto contenuto: codice, tipo, quantità, peso, dimensioni e paesi.',
      noun: ['imballo', 'imballi'],
    },
    {
      id: 'variable',
      label: 'Prodotti a peso variabile',
      icon: 'scale',
      text: 'Chiave GS1, stato, tipo di codice, categoria e marca.',
      noun: ['prodotto', 'prodotti'],
    },
    {
      id: 'brands',
      label: 'Marche',
      icon: 'tag',
      text: 'Marca, lingua e quanti prodotti la usano.',
      noun: ['marca', 'marche'],
    },
    {
      id: 'gln',
      label: 'GLN',
      icon: 'map-pin',
      text: 'Codice, tipo, nome, indirizzo, stato e pubblicazione sul registro GS1.',
      noun: ['GLN', 'GLN'],
    },
  ] as ExportContent[],
  /** Prodotti, dettagli e link con i nomi dei fogli del modello prodotti: il file si reimporta così com'è. */
  sheets: {
    fixed: 'Prodotti',
    details: 'Dettagli per lingua',
    links: 'GS1 Digital Link',
    cases: 'Imballi',
    variable: 'Prodotti a peso variabile',
    brands: 'Marche',
    gln: 'GLN',
  },
  options: {
    details: {
      label: 'Dettagli per lingua',
      hint: 'Un foglio in più, «Dettagli per lingua»: marca, descrizione e gli altri dati della scheda nelle lingue oltre a quella principale.',
      /** Nell'anteprima dei fogli. */
      text: 'Marca, descrizione e gli altri dati della scheda nelle lingue oltre a quella principale.',
    },
    unassigned: {
      label: 'Anche i GTIN non ancora attribuiti',
      hint: 'Per scegliere i codici dei prossimi prodotti. Per i prefissi a 7 cifre vengono esportati i primi 1.000 GTIN liberi.',
    },
    generatedLinks: {
      label: 'Anche i link generati da Brindo ed Ecologicamente',
      hint: 'Si gestiscono nei servizi che li creano: nel file sono indicati, ma non si reimportano.',
    },
  },
  noOptions: 'Per i contenuti scelti non ci sono opzioni: il file ha tutte le colonne.',
  columnsNote:
    'Le prime colonne di ogni foglio sono quelle del modello di importazione, nello stesso ordine: puoi correggere il file e reimportarlo. In fondo ci sono colonne informative, come stato e date.',
  previewCaption: 'Fogli del file',
  previewCols: ['Foglio', 'Righe', 'Contenuto'],
  none: 'Scegli almeno un contenuto da esportare.',
  primary: 'Scarica il file Excel',
  done: (sheets: number, rows: number): string =>
    `Scaricato il file Excel: ${sheets} ${sheets === 1 ? 'foglio' : 'fogli'}, ${rows.toLocaleString('it-IT')} righe`,
  /** «Esporta» nelle sezioni: l'elenco filtrato, con le colonne della pagina centrale. */
  section: (n: number, noun: [string, string], file: string): string =>
    `Esportati ${n} ${n === 1 ? noun[0] : noun[1]} in ${file}`,
  /** Menu «Esporta» delle sezioni: l'elenco filtrato e sempre «Altre opzioni di esportazione». */
  menu: {
    label: 'Esporta',
    products: 'Prodotti a peso fisso',
    links: 'GS1 Digital Link',
    /** Tab Digital Link della scheda: i link del prodotto. */
    product: (n: number): string => `Di questo prodotto · ${n} link`,
    filtered: (n: number, noun: [string, string]): string =>
      `Dell’elenco filtrato · ${n} ${n === 1 ? noun[0] : noun[1]}`,
    more: 'Altre opzioni di esportazione',
  },
  zip: {
    title: 'Codici a barre e QR code',
    text: 'Le immagini dei codici dei prodotti finalizzati, in un file ZIP, pronte per le etichette.',
    what: 'Cosa vuoi scaricare?',
    kinds: [
      { value: 'barcode', label: 'Codici a barre', hint: 'EAN-13 dei prodotti finalizzati' },
      {
        value: 'qr',
        label: 'QR code GS1 Digital Link',
        hint: 'Dei prodotti finalizzati con il GS1 Digital Link',
      },
    ] as { value: 'barcode' | 'qr'; label: string; hint: string }[],
    format: 'Formato',
    formats: ['EPS', 'PDF'] as const,
    readable: 'Testo leggibile sotto il codice',
    brindo: 'Anche il QR code con solo il GTIN dei prodotti Brindo',
    brindoHint: 'Non contiene la variante Brindo: non usarlo sull’etichetta della bottiglia.',
    primary: 'Prepara il file ZIP',
    demo: 'Nella demo il file ZIP non viene creato. In Codifico lo trovi in Strumenti › Codifico › Area di Download quando è pronto.',
  },
} as const;

/* ---- Strumenti › Codifico: Importa ---------------------------------------------------------- */

/** Le importazioni disponibili, nella pagina Importa di Strumenti › Codifico. */
export const IMPORT_HUB = {
  route: '/strumenti/importa',
  items: [
    {
      id: 'fixed',
      route: '/prodotti/importa',
      icon: 'barcode',
      title: 'Prodotti a peso fisso',
      text: 'Crea o aggiorna molti prodotti: Codifico assegna i GTIN dal tuo prefisso.',
    },
    {
      id: 'links',
      route: '/prodotti/digital-link/importa',
      icon: 'link',
      title: 'GS1 Digital Link',
      text: 'Collega in una volta i contenuti di molti prodotti: pagina prodotto, allergeni, istruzioni.',
      isNew: true,
    },
    {
      id: 'cases',
      route: '/imballi/importa',
      icon: 'package',
      title: 'Imballi',
      text: 'Imballi omogenei e misti nello stesso file, con i prodotti contenuti.',
    },
    {
      id: 'variable',
      route: '/peso-variabile/importa',
      icon: 'scale',
      title: 'Prodotti a peso variabile',
      text: 'Richiedi i codici di molti prodotti venduti a peso: ogni riga è una richiesta che GS1 Italy verifica.',
    },
    {
      id: 'brands',
      route: '/marche/importa',
      icon: 'tag',
      title: 'Marche',
      text: 'Registra molte marche, in una o più lingue.',
    },
    {
      id: 'gln',
      route: '/gln/importa',
      icon: 'map-pin',
      title: 'GLN',
      text: 'Crea molti GLN, per esempio tutti i punti vendita.',
    },
  ] as {
    id: string;
    route: string;
    icon: IconName;
    title: string;
    text: string;
    isNew?: boolean;
  }[],
  action: 'Importa',
  exportLink: 'Vuoi partire dai dati che hai già? Scaricali da Esporta.',
} as const;

/* ---- Scheda prodotto: azioni e QR code ------------------------------------------------------ */

/** Le due CTA in alto a destra nella scheda prodotto e il microcopy accanto al QR code. */
export const PRODUCT_SHEET = {
  generate: 'Genera barcode/QR code',
  generateDisabled: 'Disponibile dopo la finalizzazione del prodotto',
  more: 'Altre azioni',
  variant: 'Crea variante di prodotto',
  case: 'Crea imballo',
  caseDisabled: 'Disponibile dopo la finalizzazione',
  qrTitle: 'QR Code Standard GS1',
  qrPreview: 'Controlla con l’anteprima cosa vedranno i consumatori scansionando il QR code',
  qrDownload: 'Scarica / Configura QR',
  qrNote:
    'Il QR code statico contiene solo questo indirizzo e non cambia: puoi modificare i link senza ristampare l’etichetta.',
} as const;

/* ---- 2.4 Azienda attiva --------------------------------------------------------------------- */

/**
 * Chi gestisce più aziende sceglie quella attiva dalla barra in alto; il nome compare anche nel
 * titolo della home. Con una sola azienda collegata il comando "Cambia azienda" non c'è.
 */
export const ACTIVE_COMPANY = {
  barLabel: 'Azienda attiva:',
  switchLabel: 'Cambia azienda',
  menuLabel: 'Aziende collegate al tuo utente',
  switchedToast: (name: string): string => `Ora lavori su ${name}`,
} as const;

/* ---- 2.4 Benvenuto e primo accesso (welcome box) ------------------------------------------- */

/** Cosa fa una CTA della welcome box. */
export type WelcomeAction = 'import' | 'single' | 'video' | 'manual';

export interface WelcomeStep {
  icon: IconName;
  title: string;
  text: string;
  primary: { label: string; action: WelcomeAction };
  secondary?: { label: string; action: WelcomeAction };
}

/**
 * Finché l'azienda non ha registrato il primo GTIN, la home mostra la welcome box al posto della
 * dashboard: introduzione e tre passi, come la welcome box di Codifico di oggi. Dal primo GTIN
 * registrato (anche in bozza) compare la dashboard completa. Nel prototipo si prova dal pannello
 * demo. Stile del design system: niente emoji nei titoli, icone della libreria.
 */
export const WELCOME = {
  /** La dashboard completa compare da questo numero di GTIN registrati. */
  fullDashboardFrom: 1,
  /**
   * Titolo della home, seguito dal nome dell'azienda attiva (utile a chi gestisce più aziende).
   * Sostituisce "Benvenuto nel futuro del tuo codice!": i codici sono concessi in licenza.
   */
  greeting: 'Benvenuto in Codifico,',
  title: 'Tre passi per iniziare',
  /** Nome accessibile della X: il box si chiude e la scelta resta salvata (nel prototipo in localStorage). */
  close: 'Chiudi il box Tre passi per iniziare',
  intro:
    'Codifico è il servizio di GS1 Italy per creare e gestire i codici della tua azienda: i GTIN dei prodotti, i GLN dei luoghi, i codici a barre e i QR code GS1 Digital Link.',
  steps: [
    {
      icon: 'upload',
      title: 'Non ripartire da zero',
      text: 'Hai già dei codici? Importa il tuo storico con un file: Codifico li registra tutti in una volta.',
      primary: { label: 'Importa storico', action: 'import' },
      secondary: { label: 'Aggiungi codici singoli', action: 'single' },
    },
    {
      icon: 'play',
      title: 'Diventa Pro in 5 minuti',
      text: 'Video brevi sulle cose che fai più spesso: creare un prodotto, stampare il codice a barre, collegare i contenuti al QR code.',
      primary: { label: 'Scopri i trucchi in 60 secondi', action: 'video' },
    },
    {
      icon: 'book',
      title: 'Risposte rapide ai tuoi dubbi',
      text: 'Una guida breve per ogni sezione: Prodotti, GLN, GS1 Digital Link. Apri solo quella che ti serve.',
      primary: { label: 'Apri il manuale', action: 'manual' },
    },
  ] as WelcomeStep[],
} as const;

/* ---- 2.5 Box novità GS1 Digital Link ------------------------------------------------------- */

/**
 * Il box "Arriva il GS1 Digital Link" è visibile a tutti gli utenti, finché non lo chiudono con la
 * X (scelta salvata, come per il box di benvenuto). Stesso stile del box di benvenuto. Senza
 * prodotti finalizzati l'azione principale è il video, perché non c'è ancora un prodotto da collegare.
 */
export const DL_NEWS = {
  pill: 'Novità',
  title: 'Arriva il GS1 Digital Link',
  text: 'Un solo QR code in etichetta per tutti i contenuti del prodotto: pagina prodotto, allergeni, sostenibilità, in ogni lingua. Decidi tu dove arriva chi lo inquadra.',
  pick: 'Scegli un prodotto da collegare',
  how: 'Come funziona',
  video: 'Guarda il video',
  close: 'Chiudi il box Arriva il GS1 Digital Link',
} as const;

/* ---- 2.6 Tutorial e manuali ---------------------------------------------------------------- */

/**
 * Le CTA "Video tutorial" e "Guida" stanno affiancate in alto a destra nella home e restano sempre
 * visibili: durante lo scroll, al primo accesso e dopo la chiusura dei banner ("Ho capito", scelta
 * salvata per utente). Il pannello Guida elenca tutte le guide per sezione.
 */
export const TUTORIAL_ACCESS = {
  homeLink: 'Video tutorial',
  guideLink: 'Guida',
  dismissedToast:
    'Box chiuso. Video tutorial e Guida restano in alto a destra; lo riapri dal pannello Guida.',
  /** Nel pannello Guida, se l'utente ha chiuso uno dei box della home. */
  restoreBoxes: 'Mostra di nuovo i box chiusi',
  restoreBoxesHint: 'Li ritrovi in cima alla dashboard',
  manualsTitle: 'Manuali per sezione',
  manualsText: 'Una guida breve per ogni sezione di Codifico: apri solo quella che ti serve.',
  /** Nel prototipo esiste solo la guida al GS1 Digital Link: le altre rispondono con questo avviso. */
  manualSoon: 'Guida in preparazione: nella demo c’è solo il manuale GS1 Digital Link.',
} as const;

export type ManualId = 'fixed' | 'variable' | 'cases' | 'brands' | 'gln' | 'digitalLink';

export interface Manual {
  title: string;
  /** Cosa spiega, in una riga (nel pannello Guida). */
  text: string;
  /** Indirizzo della guida; assente finché la guida non c'è. */
  href?: string;
  /** Nome del file scaricato (guide in PDF). */
  download?: string;
}

/**
 * Il manuale utente diventa una serie di guide brevi, una per sezione, al posto del PDF unico.
 * La suddivisione esatta è ancora da definire: questo è l'elenco di partenza. Il pannello Guida
 * le elenca tutte e l'intestazione di ogni sezione ha il link alla sua (2.7).
 */
export const MANUALS: Record<ManualId, Manual> = {
  fixed: {
    title: 'Manuale prodotti a peso fisso',
    text: 'Creare un prodotto, completare la scheda, finalizzare e stampare il codice a barre.',
  },
  variable: {
    title: 'Manuale prodotti a peso variabile',
    text: 'Richiedere i codici per i prodotti venduti a peso, come salumi e formaggi al banco.',
  },
  cases: {
    title: 'Manuale imballi',
    text: 'Codificare cartoni, fardelli e pallet che contengono i tuoi prodotti.',
  },
  brands: {
    title: 'Manuale marche',
    text: 'Registrare le tue marche e collegarle ai prodotti.',
  },
  gln: {
    title: 'Manuale GLN',
    text: 'Cosa sono i GLN, come crearli e come pubblicarli sul registro GS1.',
  },
  digitalLink: {
    title: 'Manuale GS1 Digital Link',
    text: 'Collegare i contenuti al QR code: link, lingue e destinazione principale.',
    href: 'guida/guida-gs1-digital-link.pdf',
    download: 'Guida GS1 Digital Link - Codifico+.pdf',
  },
};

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
