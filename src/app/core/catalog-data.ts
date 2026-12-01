import { DEMO_PRODUCTS } from './demo-data';

/**
 * Marche, imballi e prodotti a peso variabile della demo. Dati di fantasia su prefissi GS1 Italy:
 * nessun dato di aziende associate. Gli imballi omogenei vengono dagli imballi dei prodotti della
 * demo (demo-data.ts), così scheda prodotto ed elenco degli imballi dicono la stessa cosa.
 */

export interface Brand {
  id: string;
  name: string;
  lang: string;
  /** Prodotti a peso fisso che usano la marca, in bozza e finalizzati. */
  drafts: number;
  finalized: number;
  created: string;
}

export type CaseKind = 'omogeneo' | 'misto';
export type CaseStatus = 'Bozza' | 'Finalizzato';

export interface CaseContent {
  gtin: string;
  description: string;
  quantity: number;
}

export interface CaseRecord {
  gtin: string;
  kind: CaseKind;
  status: CaseStatus;
  contents: CaseContent[];
  modified: string;
  markets: string[];
  netWeight?: string;
  grossWeight?: string;
  /** Profondità × larghezza × altezza, con l'unità. */
  dimensions?: string;
}

export type VariableStatus = 'Finalizzato' | 'In verifica';
export type VariableCodeType = 'prezzo' | 'peso';

export interface VariableRecord {
  id: string;
  /** Chiave GS1 a 7 cifre; null finché GS1 Italy non la assegna. */
  code: string | null;
  status: VariableStatus;
  codeType: VariableCodeType;
  name: string;
  category: string;
  /** null = prodotto senza marca. */
  brand: string | null;
  pack: string;
  quantity: string;
  date: string;
}

export const SEED_BRANDS: Brand[] = [
  { id: 'b1', name: 'GS1 Italy', lang: 'Italiano', drafts: 2, finalized: 9, created: '2021-03-10' },
  { id: 'b2', name: 'Pastificio GS1', lang: 'Italiano', drafts: 1, finalized: 4, created: '2022-01-18' },
  { id: 'b3', name: 'Forno GS1', lang: 'Italiano', drafts: 1, finalized: 2, created: '2022-02-03' },
  { id: 'b4', name: 'Frantoio GS1', lang: 'Italiano', drafts: 1, finalized: 2, created: '2022-04-21' },
  { id: 'b5', name: 'Cantina Sociale GS1', lang: 'Italiano', drafts: 1, finalized: 3, created: '2022-05-09' },
  { id: 'b6', name: 'Linea Esempio', lang: 'Italiano', drafts: 0, finalized: 3, created: '2023-02-14' },
  { id: 'b7', name: 'Demo Bio', lang: 'Italiano', drafts: 0, finalized: 1, created: '2023-06-30' },
  { id: 'b8', name: 'Acqua Esempio', lang: 'Italiano', drafts: 0, finalized: 1, created: '2023-09-12' },
  { id: 'b9', name: 'Casa Esempio', lang: 'Italiano', drafts: 2, finalized: 0, created: '2024-11-05' },
  { id: 'b10', name: 'Dolci Demo', lang: 'Italiano', drafts: 0, finalized: 0, created: '2026-10-28' },
  { id: 'b11', name: 'Example Line', lang: 'Inglese', drafts: 0, finalized: 1, created: '2024-03-19' },
];

const product = (gtin: string) => DEMO_PRODUCTS.find((p) => p.gtin === gtin)!;
const item = (gtin: string, quantity: number): CaseContent => ({ gtin, description: product(gtin).description, quantity });

/** Imballi omogenei: quelli dei prodotti della demo, con il GTIN-14 dell'indicatore. */
const HOMOGENEOUS: CaseRecord[] = DEMO_PRODUCTS.flatMap((p) =>
  p.packs.map<CaseRecord>((pack) => ({
    gtin: pack.gtin,
    kind: 'omogeneo',
    status: pack.status,
    contents: [{ gtin: p.gtin, description: p.description, quantity: pack.quantity }],
    modified: pack.modified,
    markets: ['IT'],
  })),
);

/** Imballi misti: prodotti diversi, ognuno con il suo GTIN; l'imballo ha un GTIN-13. */
const MIXED: CaseRecord[] = [
  {
    gtin: '8032089000802',
    kind: 'misto',
    status: 'Bozza',
    contents: [item('8032089002028', 2), item('8032089000673', 2), item('8000000000521', 1)],
    modified: '2026-11-18',
    markets: [],
  },
  {
    gtin: '8032089000819',
    kind: 'misto',
    status: 'Finalizzato',
    contents: [item('8000000000934', 3), item('8000000000521', 3)],
    modified: '2026-06-12',
    markets: ['IT'],
    netWeight: '5,1 kg',
    grossWeight: '5,9 kg',
    dimensions: '32 × 24 × 30 cm',
  },
];

export const SEED_CASES: CaseRecord[] = [...MIXED, ...HOMOGENEOUS];

export const SEED_VARIABLES: VariableRecord[] = [
  { id: 'v5', code: null, status: 'In verifica', codeType: 'prezzo', name: 'Formaggio stagionato a tranci', category: 'Formaggi', brand: null, pack: 'Sottovuoto', quantity: '500 g', date: '2026-10-22' },
  { id: 'v1', code: '2751002', status: 'Finalizzato', codeType: 'prezzo', name: 'Bocconcini di manzo', category: 'Carne', brand: null, pack: 'Vaschetta', quantity: '300 g', date: '2026-10-22' },
  { id: 'v4', code: '2217246', status: 'Finalizzato', codeType: 'peso', name: 'Baccalà al forno', category: 'Gastronomia', brand: null, pack: 'Vassoio', quantity: '400 g', date: '2024-05-07' },
  { id: 'v2', code: '2760634', status: 'Finalizzato', codeType: 'prezzo', name: 'Salame nostrano a fette', category: 'Salumi', brand: 'Linea Esempio', pack: 'Vaschetta', quantity: '100 g', date: '2022-07-04' },
  { id: 'v3', code: '2960473', status: 'Finalizzato', codeType: 'prezzo', name: 'Pecorino stagionato a spicchi', category: 'Formaggi', brand: null, pack: 'Sottovuoto', quantity: '250 g', date: '2022-05-23' },
];

/** Descrizione di un imballo dal suo contenuto, una riga per prodotto: "24 Spaghetti…". */
export function caseLines(c: CaseRecord): string[] {
  return c.contents.map((x) => `${x.quantity} ${x.description}`);
}
