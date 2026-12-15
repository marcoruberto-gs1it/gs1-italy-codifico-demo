import {
  DETAIL_COLUMNS,
  ImportRowError,
  LINK_COLUMNS,
  PRODUCT_WORKBOOK,
  WorkbookSheet,
  WorkbookSheetId,
} from '../config';
import { checkDigit, isValidGtin } from './gs1';
import {
  CONTENT_UNITS,
  Coded,
  DEFAULT_LANGUAGE,
  GTIN_STATES,
  SIZE_UNITS,
  SIZE_UNITS_IMPERIAL,
  WEIGHT_UNITS,
  WEIGHT_UNITS_IMPERIAL,
  findCoded,
  findLanguage,
  findPackaging,
  isNumber,
  yesNoValue,
} from './product-model';
import { LINK_TYPE_OPTIONS, fromLinkTypeCode, toLinkTypeCode } from './vocabulary';
import { ReadSheet, Sheet, SheetRow } from './xlsx';

/**
 * Controllo del modello prodotti, lo stesso per un file Excel con più fogli e per un CSV (un solo
 * foglio, riconosciuto dalle colonne). Codifico riconosce fogli e colonne dal nome, anche quelli
 * dei modelli semplice ed esteso di oggi; i fogli vuoti non vengono considerati. Ogni riga è
 * controllata da sola e con le altre: un link o un imballo di un prodotto nuovo vale se il prodotto
 * è corretto nel foglio «Prodotti». Funzioni pure: le usa la pagina di importazione e i test.
 */

/** Cosa sa Codifico dell'azienda, per controllare le righe. */
export interface ProductContext {
  /** Prodotti dell'azienda per GTIN: finalizzato, lingua e contenuto principali. */
  products: Map<string, KnownProduct>;
  /** Prefissi aziendali per i GTIN. */
  prefixes: string[];
  /** Marche registrate. */
  brands: string[];
  /** GTIN degli imballi dell'azienda. */
  cases: Set<string>;
}

export interface KnownProduct {
  finalized: boolean;
  /** Lingua principale, come nell'elenco del modello («Italiano»). */
  language?: string;
  /** Contenuto principale: valore e codice dell'unità («500|GRM»). */
  content?: string;
}

/** Una riga letta: colonna del modello (senza asterisco) → valore. */
export type Row = Record<string, string>;

export type SheetStatus = 'read' | 'empty' | 'unknown' | 'elsewhere';

/** Il risultato di un foglio del file. */
export interface SheetCheck {
  /** Nome nel file; per un CSV quello del foglio del modello riconosciuto. */
  name: string;
  id?: WorkbookSheetId;
  status: SheetStatus;
  /** Righe con dati (esclusi i link generati dai servizi). */
  rows: number;
  ok: number;
  /** Link generati da Brindo ed Ecologicamente: nel file per informazione, non si reimportano. */
  generated: number;
  valid: Row[];
}

export interface WorkbookCheck {
  sheets: SheetCheck[];
  errors: ImportRowError[];
  warnings: string[];
}

type Problem = Omit<ImportRowError, 'row' | 'sheet'>;

const DEFS = PRODUCT_WORKBOOK.sheets;

/** Nome di foglio o colonna senza asterisco, parentesi, apostrofi diversi e maiuscole. */
export function normalize(s: string): string {
  return s
    .replace(/\*/g, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const canonical = (column: string) => column.replace('*', '');

/** Le colonne che il foglio riconosce: nome normalizzato → colonna del modello (null: informativa). */
function knownColumns(def: WorkbookSheet): Map<string, string | null> {
  const map = new Map<string, string | null>();
  for (const c of def.columns) map.set(normalize(c), canonical(c));
  for (const [alias, c] of Object.entries(def.columnAliases ?? {})) map.set(normalize(alias), c);
  for (const c of def.info ?? []) if (!map.has(normalize(c))) map.set(normalize(c), null);
  return map;
}

const KNOWN = new Map(DEFS.map((d) => [d.id, knownColumns(d)]));

/** Quante celle della riga sono colonne del foglio. */
function score(row: SheetRow, def: WorkbookSheet): number {
  const known = KNOWN.get(def.id)!;
  return row.cells.filter((c) => c && known.get(normalize(c))).length;
}

/** L'intestazione: tra le prime righe, la prima con almeno due colonne del foglio (sopra può esserci la nota). */
function headerIndex(rows: SheetRow[], def: WorkbookSheet): number {
  return rows.slice(0, 5).findIndex((r) => score(r, def) >= Math.min(2, def.columns.length));
}

function defByName(name: string): WorkbookSheet | undefined {
  const n = normalize(name);
  return n
    ? DEFS.find((d) => normalize(d.name) === n || d.aliases.some((a) => normalize(a) === n))
    : undefined;
}

/** Il foglio del modello che somiglia di più, dalle colonne (per i CSV e i fogli rinominati). */
function defByColumns(rows: SheetRow[]): WorkbookSheet | undefined {
  let best: { def: WorkbookSheet; s: number } | undefined;
  for (const def of DEFS) {
    const i = headerIndex(rows, def);
    if (i < 0) continue;
    const matches = score(rows[i], def);
    // A parità di colonne vince il foglio che ne ha meno: le colonne trovate sono quasi tutte le sue.
    const s = matches + matches / def.columns.length;
    if (matches >= 2 && (!best || s > best.s)) best = { def, s };
  }
  return best?.def;
}

/** Fogli da consultare, che non si importano: «Tipi di link», i fogli nascosti dei menu a tendina. */
function isReference(s: ReadSheet): boolean {
  const n = normalize(s.name);
  return s.hidden || n === normalize(PRODUCT_WORKBOOK.linkTypes.name) || n.endsWith('_validation');
}

/**
 * Controlla un file: i fogli nell'ordine del file, le righe nell'ordine del modello (prima i
 * prodotti, perché gli altri fogli li richiamano). `only` limita i fogli da importare (la pagina
 * dei soli link): gli altri fogli riconosciuti risultano «da importare altrove».
 */
export function checkProductFile(
  input: ReadSheet[],
  ctx: ProductContext,
  only?: WorkbookSheetId[],
): WorkbookCheck {
  const errors: ImportRowError[] = [];
  const warnings: string[] = [];
  const entries: { check: SheetCheck; def?: WorkbookSheet; header?: SheetRow; data: SheetRow[] }[] =
    [];

  for (const s of input) {
    if (isReference(s)) continue;
    const def = defByName(s.name) ?? defByColumns(s.rows);
    const name = s.name || def?.name || '';
    const check: SheetCheck = {
      name,
      id: def?.id,
      status: 'read',
      rows: 0,
      ok: 0,
      generated: 0,
      valid: [],
    };
    if (!def) {
      // Un foglio vuoto in più (Foglio1) non si segnala.
      if (s.rows.length)
        entries.push({ check: { ...check, status: 'unknown', rows: s.rows.length }, data: [] });
      continue;
    }
    const h = headerIndex(s.rows, def);
    const data = h < 0 ? [] : s.rows.slice(h + 1).filter((r) => hasData(r, s.rows[h], def));
    check.rows = data.length;
    if (h < 0 || !data.length) check.status = 'empty';
    else if (only && !only.includes(def.id)) check.status = 'elsewhere';
    entries.push({ check, def, header: h < 0 ? undefined : s.rows[h], data });
  }

  const state = new FileState(ctx, !only || only.includes('products'));
  for (const def of DEFS) {
    for (const e of entries.filter((x) => x.def === def && x.check.status === 'read')) {
      const { check, header } = e;
      const sheet = check.name;
      const known = KNOWN.get(def.id)!;
      // Colonne non riconosciute: si segnalano, non bloccano il file.
      header!.cells.forEach((c) => {
        if (c && known.get(normalize(c)) === undefined)
          warnings.push(PRODUCT_WORKBOOK.summary.unknownColumn(c, sheet));
      });
      const missing = def.columns.filter(
        (c) =>
          c.endsWith('*') && !header!.cells.some((x) => known.get(normalize(x)) === canonical(c)),
      );
      if (missing.length) {
        for (const m of missing) {
          errors.push({
            sheet,
            row: header!.n,
            column: canonical(m),
            problem: 'Manca la colonna',
            fix: `Aggiungi la colonna «${canonical(m)}» o scarica di nuovo il modello`,
          });
        }
        continue;
      }
      for (const r of e.data) {
        const row = toRow(r, header!, known);
        if (def.id === 'links' && isGenerated(row)) {
          check.rows--;
          check.generated++;
          continue;
        }
        const p = state.check(def.id, row, r.n);
        if (p) errors.push({ sheet, row: r.n, ...p });
        else {
          check.ok++;
          check.valid.push(row);
        }
      }
    }
  }
  return { sheets: entries.map((e) => e.check), errors, warnings };
}

/** Una riga con dati: per i prodotti, non conta una riga con il solo GTIN (i GTIN non attribuiti dell'esportazione). */
function hasData(r: SheetRow, header: SheetRow, def: WorkbookSheet): boolean {
  const known = KNOWN.get(def.id)!;
  return r.cells.some((v, i) => {
    if (!v) return false;
    const col = known.get(normalize(header.cells[i] ?? ''));
    if (col === null) return false;
    return !(def.id === 'products' && col === 'GTIN');
  });
}

function toRow(r: SheetRow, header: SheetRow, known: Map<string, string | null>): Row {
  const row: Row = {};
  header.cells.forEach((h, i) => {
    const col = h ? known.get(normalize(h)) : undefined;
    if (col) row[col] = (r.cells[i] ?? '').trim();
    else if (h && normalize(h) === 'origine') row['Origine'] = (r.cells[i] ?? '').trim();
  });
  return row;
}

/** Link generati dai servizi (colonna «Origine» dell'esportazione diversa da «Azienda»). */
function isGenerated(row: Row): boolean {
  const o = (row['Origine'] ?? '').trim().toLowerCase();
  return !!o && o !== 'azienda';
}

/* ---- Controlli riga per riga ------------------------------------------------------------------ */

const LINK_TYPE_IDS = new Set(
  LINK_TYPE_OPTIONS.filter((o) => o.status === 'stable').map((o) => fromLinkTypeCode(o.code)),
);

/** Colonne obbligatorie per creare un prodotto (quelle con l'asterisco, tranne il GTIN che assegna Codifico). */
const REQUIRED_PRODUCT = PRODUCT_WORKBOOK.sheets[0].columns
  .filter((c) => c.endsWith('*'))
  .map(canonical);

const MEASURES: { values: string[]; unit: string; list: Coded[]; example: string }[] = [
  {
    values: ['Peso netto', 'Peso lordo'],
    unit: 'Unità misura peso',
    list: WEIGHT_UNITS,
    example: 'KGM (Kilogrammi)',
  },
  {
    values: ['Peso netto imperiale', 'Peso lordo imperiale'],
    unit: 'Unità misura peso imperiale',
    list: WEIGHT_UNITS_IMPERIAL,
    example: 'LBR (Libbre)',
  },
  {
    values: ['Profondità', 'Larghezza', 'Altezza'],
    unit: 'Unità misura dimensioni',
    list: SIZE_UNITS,
    example: 'CMT (Centimetri)',
  },
  {
    values: ['Profondità imperiale', 'Larghezza imperiale', 'Altezza imperiale'],
    unit: 'Unità misura dimensioni imperiale',
    list: SIZE_UNITS_IMPERIAL,
    example: 'INH (Pollici)',
  },
];

const empty = (column: string, fix = 'La colonna è obbligatoria: compilala'): Problem => ({
  column,
  problem: 'Cella vuota',
  fix,
});
const notNumber = (column: string, v: string): Problem => ({
  column,
  problem: `Non è un numero («${v}»)`,
  fix: 'Scrivi solo il numero, ad esempio 500 o 0,5',
});
const badYesNo = (column: string, v: string): Problem => ({
  column,
  problem: `Valore non previsto («${v}»)`,
  fix: 'Scrivi Sì o No',
});

/** Contenuto come chiave di confronto: 0,5 e 0.50 sono lo stesso numero. */
export function contentKey(value: string, unitCode: string): string {
  return `${Number(value.trim().replace(',', '.'))}|${unitCode}`;
}

/** Lo stato del file mentre lo si controlla: i prodotti già letti, le righe già viste. */
class FileState {
  /** Prodotti corretti del foglio «Prodotti», con il GTIN scritto. */
  private fresh = new Map<string, KnownProduct & { n: number }>();
  /** Righe del foglio «Prodotti» con errori, per GTIN. */
  private broken = new Map<string, number>();
  private seen = new Map<string, number>();
  private defaults = new Set<string>();

  constructor(
    private ctx: ProductContext,
    /** Il foglio «Prodotti» si importa da questa pagina (non è quella dei soli link). */
    private withProducts: boolean,
  ) {}

  check(id: WorkbookSheetId, r: Row, n: number): Problem | null {
    switch (id) {
      case 'products':
        return this.product(r, n);
      case 'details':
        return this.detail(r, n);
      case 'contents':
        return this.content(r, n);
      case 'links':
        return this.link(r, n);
      case 'cases':
        return this.caseRow(r, n);
    }
  }

  /** Prima volta che si vede la chiave nel foglio: altrimenti la riga dov'era. */
  private repeat(key: string, n: number): number | undefined {
    const prev = this.seen.get(key);
    if (prev === undefined) this.seen.set(key, n);
    return prev;
  }

  private mine(gtin: string): boolean {
    const body = gtin.length === 14 ? gtin.slice(1) : gtin;
    return this.ctx.prefixes.some((p) => body.startsWith(p));
  }

  private known(gtin: string): KnownProduct | undefined {
    return this.fresh.get(gtin) ?? this.ctx.products.get(gtin);
  }

  /** Un prodotto richiamato da un altro foglio: un GTIN dell'azienda o di una riga corretta del foglio «Prodotti». */
  private reference(gtin: string, column = 'GTIN', finalized = false): Problem | null {
    if (!gtin)
      return empty(
        column,
        'Scrivi il GTIN del prodotto: per un prodotto nuovo, lo stesso del foglio Prodotti',
      );
    if (!isValidGtin(gtin))
      return {
        column,
        problem: `GTIN non valido (${gtin})`,
        fix: 'Controlla le cifre e la cifra di controllo',
      };
    // Un prodotto nuovo con errori nel foglio «Prodotti» non viene creato: le sue righe negli altri fogli non valgono.
    const broken = this.broken.get(gtin);
    if (broken !== undefined && !this.fresh.has(gtin) && !this.ctx.products.has(gtin)) {
      return {
        column,
        problem: `Il prodotto ha errori nel foglio Prodotti (riga ${broken})`,
        fix: 'Correggi prima la riga del prodotto',
      };
    }
    const p = this.known(gtin);
    if (!p)
      return {
        column,
        problem: `Prodotto non trovato (${gtin})`,
        fix: 'Usa il GTIN di un tuo prodotto o di una riga del foglio Prodotti',
      };
    if (finalized && !p.finalized) {
      const fix = this.withProducts
        ? 'Finalizza il prodotto, o scrivi Sì in «Finalizzato» nella sua riga del foglio Prodotti'
        : 'Finalizza il prodotto prima di collegare i contenuti';
      return { column, problem: `Prodotto in bozza (${gtin})`, fix };
    }
    return null;
  }

  private web(r: Row, column: string): Problem | null {
    const v = r[column] ?? '';
    if (!v) return null;
    if (!/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(v))
      return {
        column,
        problem: `Indirizzo non valido («${v}»)`,
        fix: 'Scrivi l’indirizzo completo, con https://',
      };
    if (column === 'URL dell’immagine' && /(facebook|instagram)\.com/i.test(v)) {
      return {
        column,
        problem: 'Immagine su Facebook o Instagram',
        fix: 'Usa l’indirizzo dell’immagine sul sito o sulla piattaforma della tua azienda',
      };
    }
    return null;
  }

  private product(r: Row, n: number): Problem | null {
    const p = this.productProblem(r, n);
    const gtin = r['GTIN'] ?? '';
    if (p) {
      if (gtin && !this.broken.has(gtin)) this.broken.set(gtin, n);
      return p;
    }
    if (gtin) {
      // Per un prodotto che c'è già, le celle vuote lasciano i dati com'erano.
      const before = this.ctx.products.get(gtin);
      const unit = findCoded(CONTENT_UNITS, r['Unità misura contenuto'] ?? '');
      const finalized = yesNoValue(r['Finalizzato'] ?? '');
      this.fresh.set(gtin, {
        n,
        finalized: finalized ?? before?.finalized ?? false,
        language: findLanguage(r['Lingua'] ?? '') ?? before?.language ?? DEFAULT_LANGUAGE,
        content: r['Contenuto'] && unit ? contentKey(r['Contenuto'], unit.code) : before?.content,
      });
    }
    return null;
  }

  private productProblem(r: Row, n: number): Problem | null {
    const gtin = r['GTIN'] ?? '';
    if (gtin) {
      if (!isValidGtin(gtin)) {
        return {
          column: 'GTIN',
          problem: `GTIN non valido (${gtin})`,
          fix: 'Controlla le cifre e la cifra di controllo, o lascia la cella vuota: lo assegna Codifico',
        };
      }
      if (!this.ctx.products.has(gtin) && !(gtin.length === 13 && this.mine(gtin))) {
        return {
          column: 'GTIN',
          problem: `GTIN fuori dai tuoi prefissi (${gtin})`,
          fix: 'Usa un GTIN di un tuo prefisso aziendale, o lascia la cella vuota: lo assegna Codifico',
        };
      }
      const prev = this.repeat(`p|${gtin}`, n);
      if (prev !== undefined)
        return {
          column: 'GTIN',
          problem: `GTIN ripetuto: è anche alla riga ${prev}`,
          fix: 'Tieni una sola riga per prodotto',
        };
    }
    // Le colonne obbligatorie servono a creare un prodotto. Per un prodotto che c'è già una cella
    // vuota lascia il dato com'è: così si aggiorna il file esportato senza completare tutto.
    const existing = !!gtin && this.ctx.products.has(gtin);
    if (!existing) {
      for (const c of REQUIRED_PRODUCT) if (!r[c]) return empty(c);
    } else if (!!r['Contenuto'] !== !!r['Unità misura contenuto']) {
      const missing = r['Contenuto'] ? 'Unità misura contenuto' : 'Contenuto';
      return empty(
        missing,
        'Scrivi insieme contenuto e unità di misura, o lascia vuote tutte e due le celle',
      );
    }
    if (r['Categoria GPC'] && !/^\d{8}$/.test(r['Categoria GPC'])) {
      return {
        column: 'Categoria GPC',
        problem: `Codice GPC non valido («${r['Categoria GPC']}»)`,
        fix: 'Scrivi il codice del brick, di 8 cifre: lo trovi con il motore di ricerca GPC di GS1',
      };
    }
    if (r['Contenuto'] && !isNumber(r['Contenuto'])) return notNumber('Contenuto', r['Contenuto']);
    if (r['Unità misura contenuto'] && !findCoded(CONTENT_UNITS, r['Unità misura contenuto'])) {
      return {
        column: 'Unità misura contenuto',
        problem: `Unità non prevista («${r['Unità misura contenuto']}»)`,
        fix: 'Scegli un’unità dell’elenco, ad esempio GRM (Grammi) o MLT (Millilitri)',
      };
    }
    const lang = r['Lingua'] ?? '';
    if (lang && !findLanguage(lang)) {
      return {
        column: 'Lingua',
        problem: `Lingua non prevista («${lang}»)`,
        fix: 'Scrivi il nome della lingua come nell’elenco, ad esempio Italiano o Inglese',
      };
    }
    if (r['Marca'] && !this.ctx.brands.some((b) => b.toLowerCase() === r['Marca'].toLowerCase())) {
      return {
        column: 'Marca',
        problem: `Marca non registrata («${r['Marca']}»)`,
        fix: 'Registrala in Marche o usa una marca registrata',
      };
    }
    for (const m of MEASURES) {
      const filled = m.values.filter((c) => r[c]);
      const bad = filled.find((c) => !isNumber(r[c]));
      if (bad) return notNumber(bad, r[bad]);
      if (filled.length && !r[m.unit])
        return {
          column: m.unit,
          problem: 'Manca l’unità di misura',
          fix: `Scegli l’unità dell’elenco, ad esempio ${m.example}`,
        };
      if (r[m.unit] && !findCoded(m.list, r[m.unit])) {
        return {
          column: m.unit,
          problem: `Unità non prevista («${r[m.unit]}»)`,
          fix: `Scegli l’unità dell’elenco, ad esempio ${m.example}`,
        };
      }
    }
    for (const c of ['URL dell’immagine', 'Sito web']) {
      const p = this.web(r, c);
      if (p) return p;
    }
    const pack = r['Tipo confezione'] ?? '';
    if (pack && !findPackaging(pack)) {
      return {
        column: 'Tipo confezione',
        problem: `Tipo di confezione non previsto («${pack}»)`,
        fix: 'Scegli un valore dell’elenco, ad esempio Scatola o Bottiglia',
      };
    }
    const countries = (r['Paesi di vendita'] ?? '').split(/[,;\s]+/).filter(Boolean);
    const badCountry = countries.find((c) => !/^[A-Z]{2}$/i.test(c));
    if (badCountry) {
      return {
        column: 'Paesi di vendita',
        problem: `Codice paese non valido («${badCountry}»)`,
        fix: 'Scrivi i codici di due lettere separati da virgola, ad esempio IT,DE',
      };
    }
    if (r['Finalizzato'] && yesNoValue(r['Finalizzato']) === undefined)
      return badYesNo('Finalizzato', r['Finalizzato']);
    const state = (r['Stato GTIN'] ?? '').toLowerCase();
    if (state && !(GTIN_STATES as readonly string[]).includes(state)) {
      return {
        column: 'Stato GTIN',
        problem: `Valore non previsto («${r['Stato GTIN']}»)`,
        fix: 'Scrivi active (in commercio) o inactive (non più in commercio)',
      };
    }
    return null;
  }

  private detail(r: Row, n: number): Problem | null {
    const gtin = r['GTIN'] ?? '';
    const ref = this.reference(gtin);
    if (ref) return ref;
    for (const c of ['Lingua', 'Marca', 'Descrizione prodotto']) if (!r[c]) return empty(c);
    const lang = findLanguage(r['Lingua']);
    if (!lang)
      return {
        column: 'Lingua',
        problem: `Lingua non prevista («${r['Lingua']}»)`,
        fix: 'Scrivi il nome della lingua come nell’elenco, ad esempio Inglese',
      };
    const main = this.known(gtin)?.language ?? DEFAULT_LANGUAGE;
    if (lang === main) {
      return {
        column: 'Lingua',
        problem: `È la lingua principale del prodotto (${main})`,
        fix: 'Togli la riga: i dati della lingua principale vanno nel foglio Prodotti',
      };
    }
    const prev = this.repeat(`d|${gtin}|${lang}`, n);
    if (prev !== undefined)
      return {
        column: 'Lingua',
        problem: `Stessa lingua della riga ${prev} per ${gtin}`,
        fix: 'Tieni una sola riga per prodotto e lingua',
      };
    for (const c of ['URL dell’immagine', 'Sito web']) {
      const p = this.web(r, c);
      if (p) return p;
    }
    return null;
  }

  private content(r: Row, n: number): Problem | null {
    const gtin = r['GTIN'] ?? '';
    const ref = this.reference(gtin);
    if (ref) return ref;
    for (const c of ['Contenuto', 'Unità misura contenuto']) if (!r[c]) return empty(c);
    if (!isNumber(r['Contenuto'])) return notNumber('Contenuto', r['Contenuto']);
    const unit = findCoded(CONTENT_UNITS, r['Unità misura contenuto']);
    if (!unit) {
      return {
        column: 'Unità misura contenuto',
        problem: `Unità non prevista («${r['Unità misura contenuto']}»)`,
        fix: 'Scegli un’unità dell’elenco, ad esempio ONZ (Once)',
      };
    }
    const key = contentKey(r['Contenuto'], unit.code);
    if (this.known(gtin)?.content === key) {
      return {
        column: 'Contenuto',
        problem: `È il contenuto principale del prodotto (${r['Contenuto']} ${unit.code})`,
        fix: 'Togli la riga: il contenuto principale va nel foglio Prodotti',
      };
    }
    const prev = this.repeat(`c|${gtin}|${key}`, n);
    if (prev !== undefined)
      return {
        column: 'Contenuto',
        problem: `Stesso contenuto della riga ${prev}`,
        fix: 'Tieni una sola riga per contenuto',
      };
    return null;
  }

  /** Un link: prodotto finalizzato, tipo dell'elenco, lingua di due lettere, https, una riga per tipo e lingua, un solo predefinito. */
  private link(r: Row, n: number): Problem | null {
    const gtin = r['GTIN'] ?? '';
    const ref = this.reference(gtin, 'GTIN', true);
    if (ref) return ref;
    for (const c of ['Tipo di link', 'Lingua', 'URL']) if (!r[c]) return empty(c);
    const type = fromLinkTypeCode(r['Tipo di link']);
    if (!LINK_TYPE_IDS.has(type)) {
      return {
        column: 'Tipo di link',
        problem: `Tipo non riconosciuto («${r['Tipo di link']}»)`,
        fix: 'Usa un codice del foglio «Tipi di link» del modello, per esempio gs1:pip',
      };
    }
    const lang = r['Lingua'];
    if (!/^[a-z]{2}(-[a-z]{2})?$/i.test(lang))
      return {
        column: 'Lingua',
        problem: `Lingua non valida («${lang}»)`,
        fix: 'Scrivi il codice di due lettere, per esempio it o en',
      };
    const url = r['URL'];
    if (!/^https:\/\//i.test(url))
      return {
        column: 'URL',
        problem: `Manca https:// («${url}»)`,
        fix: 'Scrivi l’URL completo, con https://',
      };
    if (!/^https:\/\/[^\s/]+\.[^\s]+$/i.test(url))
      return {
        column: 'URL',
        problem: `URL non valido («${url}»)`,
        fix: 'Controlla dominio e percorso, senza spazi',
      };
    for (const c of ['Predefinito', 'Attivo'])
      if (r[c] && yesNoValue(r[c]) === undefined) return badYesNo(c, r[c]);
    const prev = this.repeat(`l|${gtin}|${type}|${lang.toLowerCase()}`, n);
    if (prev !== undefined) {
      return {
        column: 'Tipo di link',
        problem: `Stesso tipo e lingua della riga ${prev} (${toLinkTypeCode(type)}, ${lang})`,
        fix: 'Tieni una sola riga per tipo e lingua dello stesso prodotto',
      };
    }
    if (yesNoValue(r['Predefinito'] ?? '') === true) {
      if (this.defaults.has(gtin))
        return {
          column: 'Predefinito',
          problem: `Secondo link predefinito per ${gtin}`,
          fix: 'Lascia Sì su una sola riga per prodotto',
        };
      this.defaults.add(gtin);
    }
    return null;
  }

  /** Una riga di imballo: GTIN dell'imballo dell'azienda; se c'è il contenuto, prodotto finalizzato e quantità intera. */
  private caseRow(r: Row, n: number): Problem | null {
    const col = 'GTIN dell’imballo';
    const gtin = r[col] ?? '';
    if (!gtin) return empty(col);
    if (!isValidGtin(gtin) || gtin.length < 13)
      return {
        column: col,
        problem: `GTIN non valido (${gtin})`,
        fix: 'Scrivi il GTIN-13 o GTIN-14 dell’imballo, con la cifra di controllo giusta',
      };
    if (!this.ctx.cases.has(gtin) && !this.mine(gtin))
      return {
        column: col,
        problem: `GTIN fuori dai tuoi prefissi (${gtin})`,
        fix: 'Usa un GTIN di un tuo prefisso aziendale',
      };
    const content = r['GTIN del contenuto'] ?? '';
    const qty = r['Quantità'] ?? '';
    if (!content && !qty) return null;
    const ref = this.reference(content, 'GTIN del contenuto', true);
    if (ref)
      return ref.problem === 'Cella vuota'
        ? empty('GTIN del contenuto', 'Scrivi il GTIN del prodotto contenuto')
        : ref;
    if (!qty)
      return empty(
        'Quantità',
        'Scrivi quante unità del prodotto contiene l’imballo, ad esempio 12',
      );
    if (!/^\d+$/.test(qty) || Number(qty) < 1)
      return {
        column: 'Quantità',
        problem: `Non è un numero intero («${qty}»)`,
        fix: 'Scrivi un numero intero, ad esempio 12',
      };
    const prev = this.repeat(`i|${gtin}|${content}`, n);
    if (prev !== undefined)
      return {
        column: 'GTIN del contenuto',
        problem: `Prodotto già indicato per questo imballo alla riga ${prev}`,
        fix: 'Tieni una riga per prodotto contenuto',
      };
    return null;
  }
}

/* ---- File del modello -------------------------------------------------------------------------- */

/** Il foglio «Tipi di link»: codice, nome e descrizione dei tipi che si possono scrivere. */
export function linkTypeRows(): string[][] {
  return LINK_TYPE_OPTIONS.filter((o) => o.status === 'stable').map((o) => [
    o.code,
    o.label,
    o.description,
  ]);
}

/** Il modello prodotti da scaricare: tutti i fogli vuoti, con la nota in testa, e i tipi di link. */
export function productModelSheets(): Sheet[] {
  const { tabs, linkTypes } = PRODUCT_WORKBOOK;
  return [
    ...DEFS.map((d) => ({
      name: d.name,
      header: [...d.columns],
      rows: [],
      note: d.note,
      tab: d.optional ? tabs.optional : tabs.main,
    })),
    {
      name: linkTypes.name,
      header: [...linkTypes.header],
      rows: linkTypeRows(),
      note: linkTypes.note,
    },
  ];
}

/* ---- File di esempio ----------------------------------------------------------------------------- */

const gtin13 = (body12: string) => body12 + checkDigit(body12);

/** Come un foglio letto da Excel: nota in riga 1, intestazione in riga 2, dati dalla riga 3. */
function asRead(name: string, header: string[], rows: string[][], note = 'Nota'): ReadSheet {
  return {
    name,
    hidden: false,
    rows: [
      { n: 1, cells: [note] },
      { n: 2, cells: header },
      ...rows.map((cells, i) => ({ n: i + 3, cells })),
    ],
  };
}

/** Una riga del foglio «Prodotti» dai soli valori che servono, nell'ordine delle colonne. */
function productRow(v: Record<string, string>): string[] {
  return PRODUCT_WORKBOOK.sheets[0].columns.map((c) => v[canonical(c)] ?? '');
}

/**
 * Il file di esempio del modello prodotti («Prova con un file di esempio»): una cantina che
 * aggiunge spumanti, con le schede in inglese e tedesco, i link e gli imballi da 6. Alcune righe
 * hanno errori apposta, uno per tipo. I GTIN nuovi sono del prefisso 8032089, ancora liberi.
 */
export function sampleProductFile(): ReadSheet[] {
  const g1 = gtin13('803208990001');
  const g2 = gtin13('803208990002');
  const g3 = gtin13('803208990003');
  const wrong =
    gtin13('803208990005').slice(0, 12) + ((Number(gtin13('803208990005').at(-1)) + 1) % 10);
  const wine = '8000000000934';
  const brand = 'Cantina Sociale GS1';
  const base = {
    'Categoria GPC': '10000275',
    'Unità misura contenuto': 'MLT (Millilitri)',
    Lingua: 'Italiano',
    Marca: brand,
    'Tipo confezione': 'Bottiglia',
  };
  const weights = {
    'Peso netto': '0,75',
    'Peso lordo': '1,25',
    'Unità misura peso': 'KGM (Kilogrammi)',
  };
  const products = [
    {
      ...base,
      ...weights,
      GTIN: g1,
      Contenuto: '750',
      'Tipologia di prodotto': 'Vino spumante',
      'Variante prodotto': 'Brut',
      'Descrizione prodotto': `${brand} Spumante brut 750 ml`,
      'Paesi di vendita': 'IT,DE',
      Finalizzato: 'Sì',
      'Stato GTIN': 'active',
    },
    {
      ...base,
      ...weights,
      GTIN: g2,
      Contenuto: '750',
      'Tipologia di prodotto': 'Vino spumante',
      'Variante prodotto': 'Extra dry',
      'Descrizione prodotto': `${brand} Spumante extra dry 750 ml`,
      'Paesi di vendita': 'IT,DE,US',
      Finalizzato: 'Sì',
    },
    {
      ...base,
      Contenuto: '750',
      'Tipologia di prodotto': 'Vino spumante',
      'Variante prodotto': 'Rosé',
      'Descrizione prodotto': `${brand} Spumante rosé 750 ml`,
      'Paesi di vendita': 'IT',
      Finalizzato: 'No',
    },
    {
      ...base,
      Contenuto: '1000',
      'Tipologia di prodotto': 'Vino frizzante',
      'Descrizione prodotto': `${brand} Frizzante bianco 1 l`,
      'Paesi di vendita': 'IT',
      Finalizzato: 'Sì',
    },
    {
      ...base,
      GTIN: wrong,
      Contenuto: '750',
      'Descrizione prodotto': `${brand} Spumante millesimato 750 ml`,
      Finalizzato: 'Sì',
    },
    {
      ...base,
      'Unità misura contenuto': 'MLT (Millilitri)',
      'Descrizione prodotto': `${brand} Spumante demi-sec 750 ml`,
      Finalizzato: 'No',
    },
    {
      ...base,
      Contenuto: '750',
      Marca: 'Bollicine Demo',
      'Descrizione prodotto': 'Bollicine Demo Spumante brut 750 ml',
      Finalizzato: 'Sì',
    },
    {
      ...base,
      ...weights,
      GTIN: wine,
      Contenuto: '1000',
      'Tipologia di prodotto': 'Vino frizzante',
      'Descrizione prodotto': 'vino frizzante bianco 1Lt',
      'Paesi di vendita': 'IT',
      Finalizzato: 'Sì',
      'Stato GTIN': 'active',
    },
    {
      ...base,
      ...weights,
      GTIN: g3,
      Contenuto: '750',
      'Tipologia di prodotto': 'Vino spumante',
      'Variante prodotto': 'Moscato dolce',
      'Descrizione prodotto': `${brand} Moscato spumante dolce 750 ml`,
      'Paesi di vendita': 'IT',
      Finalizzato: 'Sì',
    },
    {
      ...base,
      Contenuto: '1500',
      'Peso netto': '1,5',
      'Descrizione prodotto': `${brand} Spumante brut magnum 1,5 l`,
      Finalizzato: 'No',
    },
  ];
  const details = [
    [
      g1,
      'Inglese',
      brand,
      '',
      'Sparkling wine',
      'Brut',
      `${brand} Brut sparkling wine 750 ml`,
      '',
      '',
    ],
    [g1, 'Tedesco', brand, '', 'Schaumwein', 'Brut', `${brand} Schaumwein Brut 750 ml`, '', ''],
    [
      g2,
      'Inglese',
      brand,
      '',
      'Sparkling wine',
      'Extra dry',
      `${brand} Extra dry sparkling wine 750 ml`,
      '',
      '',
    ],
    [
      g2,
      'Italiano',
      brand,
      '',
      'Vino spumante',
      'Extra dry',
      `${brand} Spumante extra dry 750 ml`,
      '',
      '',
    ],
    [
      wine,
      'Inglese',
      brand,
      '',
      'Sparkling white wine',
      '',
      `${brand} Sparkling white wine 1 l`,
      '',
      '',
    ],
  ];
  const site = 'https://www.cantinasociale.example';
  const links = [
    [g1, 'gs1:pip', 'it', `${site}/spumante-brut`, 'Sì', 'Sì'],
    [g1, 'gs1:pip', 'en', `${site}/en/brut-sparkling-wine`, 'No', 'Sì'],
    [g2, 'gs1:pip', 'it', `${site}/spumante-extra-dry`, 'Sì', 'Sì'],
    [g2, 'gs1:recipeInfo', 'it', 'http://www.cantinasociale.example/abbinamenti', 'No', 'Sì'],
    [wine, 'gs1:sustainabilityInfo', 'it', `${site}/sostenibilita`, 'No', 'Sì'],
    ['8032089415217', 'gs1:pip', 'it', `${site}/spumante`, 'Sì', 'Sì'],
    [g3, 'gs1:pip', 'it', `${site}/moscato`, 'Sì', 'Sì'],
  ];
  const caseOf = (g: string) => {
    const body = '1' + g.slice(0, 12);
    return body + checkDigit(body);
  };
  const [p, c, d, ct, l] = DEFS;
  return [
    asRead(p.name, [...p.columns], products.map(productRow)),
    asRead(
      c.name,
      [...c.columns],
      [
        [caseOf(g1), g1, '6'],
        [caseOf(g2), g2, '6'],
      ],
    ),
    asRead(d.name, [...DETAIL_COLUMNS], details),
    asRead(ct.name, [...ct.columns], []),
    asRead(l.name, [...LINK_COLUMNS], links),
    asRead(PRODUCT_WORKBOOK.linkTypes.name, [...PRODUCT_WORKBOOK.linkTypes.header], linkTypeRows()),
  ];
}

/** Il file di esempio dei soli link: prodotti della demo, con un errore per tipo. */
export function sampleLinkFile(): ReadSheet[] {
  const pasta = '8032089002028';
  const wine = '8000000000934';
  const site = 'https://www.pastificio.example';
  const cantina = 'https://www.cantinasociale.example';
  const rows = [
    [pasta, 'gs1:pip', 'it', `${site}/spaghetti`, 'Sì', 'Sì'],
    [pasta, 'gs1:pip', 'en', `${site}/en/spaghetti`, 'No', 'Sì'],
    [pasta, 'gs1:recipeInfo', 'it', `${site}/ricette`, 'No', 'Sì'],
    ['8032089415217', 'gs1:pip', 'it', `${cantina}/spumante`, 'No', 'Sì'],
    [wine, 'gs1:sustainabilityInfo', 'it', `${cantina}/sostenibilita`, 'No', 'Sì'],
    [wine, 'ricette', 'it', `${cantina}/abbinamenti`, 'No', 'Sì'],
    [wine, 'gs1:pip', 'it', 'www.cantinasociale.example/vino-frizzante', 'No', 'Sì'],
    [pasta, 'gs1:allergenInfo', 'it', `${site}/allergeni`, 'Sì', 'Sì'],
  ];
  return [
    {
      name: 'GS1 Digital Link',
      hidden: false,
      rows: [{ n: 1, cells: [...LINK_COLUMNS] }, ...rows.map((cells, i) => ({ n: i + 2, cells }))],
    },
    asRead(PRODUCT_WORKBOOK.linkTypes.name, [...PRODUCT_WORKBOOK.linkTypes.header], linkTypeRows()),
  ];
}
