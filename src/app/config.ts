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
 * Variante con i filtri in alto (pannello demo): le fonti hanno il nome del servizio, "Allineo" al
 * posto di "GDSN", coerente con "Immagino".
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
  | 'variableNew';

export interface SectionHeader {
  title: string;
  /** Il testo sotto il titolo: cosa c'è nella sezione e cosa ci si fa. */
  description: string;
  /** La guida della sezione (MANUALS). */
  manual: ManualId;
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
    description: 'Le marche con cui vendi i tuoi prodotti. Le registri una volta e le scegli quando crei un prodotto.',
    manual: 'brands',
  },
  gln: {
    title: GLN_SECTION.pageTitle,
    description:
      'I codici GLN che identificano la tua azienda, i suoi luoghi e i suoi reparti. Li usano clienti, fornitori ed enti di certificazione per sapere chi sei e dove consegnare.',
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
    description: 'I dati del GLN: cosa identifica, dove si trova, di cosa fa parte e se è pubblicato sul registro GS1.',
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
    description: 'Scegli cosa vuoi codificare: compaiono solo i campi che servono. Il GTIN lo assegna Codifico dal prefisso della tua azienda.',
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
    description: 'Richiedi a GS1 Italy il codice per un prodotto fresco venduto a peso: lo assegna dopo una verifica.',
    manual: 'variable',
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
  ] as { value: 'omogeneo' | 'misto'; icon: IconName; title: string; text: string; examples: string[] }[],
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
  ] as { value: 'prezzo' | 'peso'; icon: IconName; title: string; text: string; examples: string[] }[],
  categories: ['Carne', 'Salumi', 'Formaggi', 'Pesce', 'Frutta e verdura', 'Gastronomia', 'Pane e prodotti da forno'],
  packs: ['Vaschetta', 'Vassoio', 'Sottovuoto', 'Busta', 'Carta alimentare'],
  noBrand: 'Senza marca',
  codeTypeLabel: { prezzo: 'Con il prezzo', peso: 'Con il peso' } as Record<'prezzo' | 'peso', string>,
} as const;

/* ---- 4 Percorso guidato di creazione ------------------------------------------------------- */

export type ProductKind = 'fixed' | 'case' | 'variable';

/**
 * Creazione e modifica usano gli stessi componenti in tutte le sezioni (ui/form), sul modello del
 * percorso guidato di creazione GLN: prima si sceglie il tipo, poi compaiono solo i campi di quel
 * tipo. Per i prodotti: peso fisso, imballo, peso variabile. Il manuale nell'intestazione segue il
 * tipo scelto.
 */
export const PRODUCT_FORM = {
  kinds: [
    {
      value: 'fixed',
      icon: 'barcode',
      title: 'Prodotto a peso fisso',
      text: 'Venduto a unità, con un peso o un volume sempre uguale.',
      examples: ['un pacco di pasta da 500 g', 'una bottiglia d’acqua da 1,5 l'],
      manual: 'fixed',
      /** Valore di ?tipo= nell'indirizzo, per arrivare con il tipo già scelto. */
      param: 'peso-fisso',
    },
    {
      value: 'case',
      icon: 'package',
      title: 'Imballo',
      text: 'Un cartone, un fardello o un pallet che contiene più unità di un tuo prodotto.',
      examples: ['un cartone da 12 bottiglie', 'un fardello da 6 confezioni'],
      manual: 'cases',
      param: 'imballo',
    },
    {
      value: 'variable',
      icon: 'scale',
      title: 'Prodotto a peso variabile',
      text: 'Venduto a peso: il prezzo cambia da un pezzo all’altro. Il codice lo assegna GS1 Italy.',
      examples: ['un formaggio a tranci', 'un salume affettato al banco'],
      manual: 'variable',
      param: 'peso-variabile',
    },
  ] as { value: ProductKind; icon: IconName; title: string; text: string; examples: string[]; manual: ManualId; param: string }[],
  /** Marche registrate dell'azienda (di fantasia). */
  brands: ['GS1 Italy', 'Linea Esempio', 'Demo Bio'],
  units: ['g', 'kg', 'ml', 'cl', 'l', 'pezzi'],
  countries: ['Italia', 'Francia', 'Germania', 'Spagna', 'Stati Uniti'],
  packTypes: ['Cartone', 'Fardello', 'Vassoio', 'Pallet'],
  categories: ['Formaggi', 'Salumi', 'Carne', 'Pesce', 'Frutta e verdura', 'Pane e prodotti da forno'],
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
  qrNote: 'Il QR code statico contiene solo questo indirizzo e non cambia: puoi modificare i link senza ristampare l’etichetta.',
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
  dismissedToast: 'Box chiuso. Video tutorial e Guida restano in alto a destra; lo riapri dal pannello Guida.',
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
