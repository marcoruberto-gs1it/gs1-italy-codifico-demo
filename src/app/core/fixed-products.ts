/**
 * Prodotti a peso fisso dell'elenco (Prodotti › Prodotti a peso fisso): li usano l'elenco e
 * l'esportazione, così il file Excel contiene gli stessi prodotti che l'utente vede. Per i prodotti
 * della demo stato, descrizione e data vengono dallo store (vedi DemoStore).
 */
export type FixedStatus = 'Bozza' | 'Finalizzato' | 'Cancellato';
export type DataSource = 'GDSN' | 'Immagino' | 'Locale';

export interface FixedProductRow {
  gtin: string;
  type: 'GTIN-13';
  status: FixedStatus;
  source: DataSource;
  description: string;
  /** Data di modifica, ISO, per ordinare. */
  modified: string;
  markets: ('IT' | 'US')[];
}

export const FIXED_PRODUCTS: readonly FixedProductRow[] = [
  {
    gtin: '8032089003216',
    type: 'GTIN-13',
    status: 'Cancellato',
    source: 'Locale',
    description: 'GS1 Italy Spaghetti Integrali 500 gr',
    modified: '2026-09-25',
    markets: [],
  },
  {
    gtin: '8032089415217',
    type: 'GTIN-13',
    status: 'Bozza',
    source: 'Locale',
    description: 'Spumante brut 750 ml',
    modified: '2026-09-21',
    markets: ['IT'],
  },
  {
    gtin: '8000000000934',
    type: 'GTIN-13',
    status: 'Finalizzato',
    source: 'Locale',
    description: '',
    modified: '',
    markets: [],
  },
  {
    gtin: '8032089000840',
    type: 'GTIN-13',
    status: 'Bozza',
    source: 'Locale',
    description: 'Olio extravergine di oliva 500 ml',
    modified: '2026-08-07',
    markets: [],
  },
  {
    gtin: '8032089000109',
    type: 'GTIN-13',
    status: 'Bozza',
    source: 'Locale',
    description: 'Tubo in PVC diametro 10 cm',
    modified: '2026-07-28',
    markets: ['IT'],
  },
  {
    gtin: '8032089755641',
    type: 'GTIN-13',
    status: 'Finalizzato',
    source: 'GDSN',
    description: 'Vaschetta porta oggetti 6 pz',
    modified: '2026-06-18',
    markets: ['IT'],
  },
  {
    gtin: '8032089000093',
    type: 'GTIN-13',
    status: 'Finalizzato',
    source: 'Locale',
    description: 'Tubo in PVC diametro 10 cm, confezione da 5',
    modified: '2026-04-30',
    markets: ['IT'],
  },
  {
    gtin: '8032089678957',
    type: 'GTIN-13',
    status: 'Finalizzato',
    source: 'Locale',
    description: 'Detergente pavimenti 1000 ml',
    modified: '2026-03-04',
    markets: [],
  },
  {
    gtin: '8032089001106',
    type: 'GTIN-13',
    status: 'Finalizzato',
    source: 'Immagino',
    description: 'Amaro riserva 70 cl',
    modified: '2026-02-03',
    markets: ['IT'],
  },
  {
    gtin: '8000000000521',
    type: 'GTIN-13',
    status: 'Bozza',
    source: 'Locale',
    description: 'Olio di oliva extravergine 50 cl',
    modified: '2026-01-22',
    markets: [],
  },
  {
    gtin: '8000000000569',
    type: 'GTIN-13',
    status: 'Finalizzato',
    source: 'Locale',
    description: 'Patate a pasta gialla 2 kg',
    modified: '2026-01-15',
    markets: [],
  },
  {
    gtin: '8032089000024',
    type: 'GTIN-13',
    status: 'Finalizzato',
    source: 'Locale',
    description: 'Esempio per QR code',
    modified: '2025-12-11',
    markets: [],
  },
  {
    gtin: '8032089002028',
    type: 'GTIN-13',
    status: 'Finalizzato',
    source: 'Locale',
    description: 'GS1 Italy Pasta',
    modified: '2023-10-20',
    markets: ['IT', 'US'],
  },
  {
    gtin: '8032089001014',
    type: 'GTIN-13',
    status: 'Finalizzato',
    source: 'Locale',
    description: 'GS1 Italy Phone1 5G',
    modified: '2023-07-25',
    markets: ['IT', 'US'],
  },
  {
    gtin: '8032089000451',
    type: 'GTIN-13',
    status: 'Finalizzato',
    source: 'Locale',
    description: 'Acqua minerale naturale 1,5 l',
    modified: '2023-05-12',
    markets: ['IT'],
  },
  {
    gtin: '8032089000673',
    type: 'GTIN-13',
    status: 'Bozza',
    source: 'Locale',
    description: 'Biscotti frollini 350 g',
    modified: '2023-03-02',
    markets: [],
  },
];

/** I dati della scheda in una lingua oltre a quella principale (foglio «Dettagli per lingua»). */
export interface OtherLanguageDetails {
  gtin: string;
  /** Come nell'elenco delle lingue del modello: «Inglese». */
  lang: string;
  brand: string;
  subBrand?: string;
  productType: string;
  variant?: string;
  description: string;
  site?: string;
}

/** I prodotti venduti anche negli Stati Uniti hanno la scheda anche in inglese (dati d'esempio). */
export const OTHER_LANGUAGES: readonly OtherLanguageDetails[] = [
  {
    gtin: '8032089002028',
    lang: 'Inglese',
    brand: 'Pastificio GS1',
    productType: 'Durum wheat semolina pasta',
    variant: 'Spaghetti',
    description: 'Pastificio GS1 Spaghetti, durum wheat semolina pasta 500 g',
  },
  {
    gtin: '8032089001014',
    lang: 'Inglese',
    brand: 'GS1 Italy',
    productType: 'Smartphone',
    variant: '5G',
    description: 'GS1 Italy Phone1 5G smartphone',
  },
];
