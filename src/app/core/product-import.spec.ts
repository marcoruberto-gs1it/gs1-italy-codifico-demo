import { LINK_COLUMNS, PRODUCT_COLUMNS, PRODUCT_WORKBOOK } from '../config';
import { checkDigit } from './gs1';
import {
  ProductContext,
  checkProductFile,
  productModelSheets,
  sampleLinkFile,
  sampleProductFile,
} from './product-import';
import { ReadSheet } from './xlsx';

const WINE = '8000000000934';
const DRAFT = '8032089415217';
const gtin = (body12: string) => body12 + checkDigit(body12);
const NEW = gtin('803208990001');

const ctx = (): ProductContext => ({
  products: new Map([
    [WINE, { finalized: true, language: 'Italiano', content: '1000|MLT' }],
    [DRAFT, { finalized: false, language: 'Italiano' }],
    ['8032089002028', { finalized: true, language: 'Italiano', content: '500|GRM' }],
  ]),
  prefixes: ['8032089', '8000000'],
  brands: ['Cantina Sociale GS1', 'Pastificio GS1'],
  cases: new Set(),
});

/** Un foglio come lo legge readXlsx: intestazione in riga 1. */
const sheet = (name: string, header: string[], rows: string[][], hidden = false): ReadSheet => ({
  name,
  hidden,
  rows: [{ n: 1, cells: header }, ...rows.map((cells, i) => ({ n: i + 2, cells }))],
});

/** Una riga del foglio «Prodotti» corretta, con i valori in più che servono. */
const product = (v: Record<string, string> = {}): string[] => {
  const base: Record<string, string> = {
    GTIN: NEW,
    'Categoria GPC': '10000275',
    Contenuto: '750',
    'Unità misura contenuto': 'MLT (Millilitri)',
    Marca: 'Cantina Sociale GS1',
    'Descrizione prodotto': 'Spumante brut 750 ml',
    Finalizzato: 'Sì',
    ...v,
  };
  return PRODUCT_COLUMNS.map((c) => base[c.replace('*', '')] ?? '');
};

describe('Modello prodotti', () => {
  it('un solo modello: il foglio Prodotti con le 30 colonne di oggi, poi i fogli facoltativi e i tipi di link', () => {
    const sheets = productModelSheets();
    expect(sheets.map((s) => s.name)).toEqual([
      'Prodotti',
      'Imballi',
      'Dettagli per lingua',
      'Contenuti',
      'GS1 Digital Link',
      'Tipi di link',
    ]);
    expect(sheets[0].header).toHaveLength(30);
    expect(sheets[0].tab).toBe(PRODUCT_WORKBOOK.tabs.main);
    for (const s of sheets.slice(1, 5)) {
      expect(s.tab).toBe(PRODUCT_WORKBOOK.tabs.optional);
      expect(s.note).toMatch(/^Facoltativo: /);
    }
    expect(sheets[5].rows.length).toBeGreaterThan(10);
  });

  it('il file vuoto del modello non ha righe da importare e non segnala errori', () => {
    const asRead: ReadSheet[] = productModelSheets().map((s) => ({
      name: s.name,
      hidden: false,
      rows: [
        { n: 1, cells: [s.note ?? ''] },
        { n: 2, cells: s.header },
        ...s.rows.map((cells, i) => ({ n: i + 3, cells: cells.map(String) })),
      ],
    }));
    const r = checkProductFile(asRead, ctx());
    expect(r.errors).toEqual([]);
    expect(r.sheets.every((s) => s.status === 'empty')).toBe(true);
  });

  it('il file di esempio: righe corrette e un errore per tipo, foglio per foglio', () => {
    const r = checkProductFile(sampleProductFile(), ctx());
    const by = Object.fromEntries(r.sheets.map((s) => [s.name, s]));
    expect(by['Prodotti']).toMatchObject({ status: 'read', rows: 10, ok: 6 });
    expect(by['Imballi']).toMatchObject({ status: 'read', rows: 2, ok: 2 });
    expect(by['Dettagli per lingua']).toMatchObject({ status: 'read', rows: 5, ok: 4 });
    expect(by['Contenuti'].status).toBe('empty');
    expect(by['GS1 Digital Link']).toMatchObject({ status: 'read', rows: 7, ok: 5 });
    expect(by['Tipi di link']).toBeUndefined();
    const problems = r.errors.map((e) => `${e.sheet}|${e.column}|${e.problem}`).join('\n');
    expect(problems).toContain('Prodotti|GTIN|GTIN non valido');
    expect(problems).toContain('Prodotti|Contenuto|Cella vuota');
    expect(problems).toContain('Prodotti|Marca|Marca non registrata');
    expect(problems).toContain('Prodotti|Unità misura peso|Manca l’unità di misura');
    expect(problems).toContain(
      'Dettagli per lingua|Lingua|È la lingua principale del prodotto (Italiano)',
    );
    expect(problems).toContain('GS1 Digital Link|URL|Manca https://');
    expect(problems).toContain('GS1 Digital Link|GTIN|Prodotto in bozza');
    expect(r.warnings).toEqual([]);
  });

  it('riconosce i fogli dei modelli semplice ed esteso di oggi, anche con i fogli dei menu a tendina', () => {
    const simple = [
      sheet('Prodotti', PRODUCT_COLUMNS, [product()]),
      sheet('Imballi', ['GTIN dell’imballo*', 'GTIN del contenuto', 'Quantità'], []),
      sheet('Prodotti_Validation', ['Unità'], [['GRM']], true),
    ];
    const extended = [
      ...simple,
      sheet(
        'Dettagli',
        ['GTIN*', 'Lingua*', 'Marca*', 'Descrizione prodotto*'],
        [[NEW, 'Inglese', 'Cantina Sociale GS1', 'Brut sparkling wine']],
      ),
      sheet(
        'Contenuti',
        ['GTIN*', 'Contenuto*', 'Unità misura contenuto*'],
        [[NEW, '25,4', 'OZI']],
      ),
      sheet('GS1 Digital Link', LINK_COLUMNS, [
        [NEW, 'gs1:pip', 'it', 'https://www.cantina.example/brut', 'Sì', 'Sì'],
      ]),
      sheet('Tipi di link', ['Codice', 'Nome', 'Descrizione'], [['gs1:pip', 'Pagina', '…']]),
    ];
    const a = checkProductFile(simple, ctx());
    expect(a.errors).toEqual([]);
    expect(a.sheets.map((s) => [s.name, s.status])).toEqual([
      ['Prodotti', 'read'],
      ['Imballi', 'empty'],
    ]);
    const b = checkProductFile(extended, ctx());
    expect(b.errors).toEqual([]);
    expect(b.sheets.filter((s) => s.status === 'read').map((s) => s.id)).toEqual([
      'products',
      'details',
      'contents',
      'links',
    ]);
  });

  it('le colonne si riconoscono dal nome: ordine diverso, facoltative tolte, nomi con apostrofi diversi', () => {
    const header = [
      'Descrizione prodotto*',
      'Marca*',
      'Unità misura contenuto*',
      'Contenuto*',
      'Categoria GPC*',
      'GTIN',
      "URL dell'immagine",
    ];
    const r = checkProductFile(
      [
        sheet('Prodotti', header, [
          ['Spumante 750 ml', 'Cantina Sociale GS1', 'ml', '750', '10000275', NEW, ''],
        ]),
      ],
      ctx(),
    );
    expect(r.errors).toEqual([]);
    expect(r.sheets[0].ok).toBe(1);
  });

  it('un CSV si riconosce dalle colonne, anche con i nomi del prototipo precedente', () => {
    const links = checkProductFile(
      [
        sheet(
          '',
          [
            'GTIN*',
            'Tipo di link*',
            'Lingua*',
            'Indirizzo (URL)*',
            'Link predefinito (SI/NO)',
            'Attivo (SI/NO)',
          ],
          [[WINE, 'gs1:pip', 'it', 'https://www.cantina.example/vino', 'SI', 'SI']],
        ),
      ],
      ctx(),
    );
    expect(links.sheets[0]).toMatchObject({ id: 'links', name: 'GS1 Digital Link', ok: 1 });
    const old = [
      'GTIN (vuoto: lo assegna Codifico)',
      'Descrizione*',
      'Marca*',
      'Contenuto netto*',
      'Unità di misura*',
      'Classificazione GPC',
      'Paese di vendita',
      'Finalizza (SI/NO)*',
    ];
    const products = checkProductFile(
      [
        sheet('', old, [
          ['', 'Spumante 750 ml', 'Cantina Sociale GS1', '750', 'MLT', '10000275', 'IT', 'SI'],
        ]),
      ],
      ctx(),
    );
    expect(products.sheets[0]).toMatchObject({ id: 'products', ok: 1 });
  });

  it('colonne sconosciute: un avviso, non un errore; colonna obbligatoria mancante: errore sul foglio', () => {
    const header = [...PRODUCT_COLUMNS, 'Colore'];
    const r = checkProductFile([sheet('Prodotti', header, [[...product(), 'Bianco']])], ctx());
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual([PRODUCT_WORKBOOK.summary.unknownColumn('Colore', 'Prodotti')]);
    const missing = checkProductFile(
      [
        sheet(
          'Prodotti',
          ['GTIN', 'Descrizione prodotto*', 'Contenuto*'],
          [[NEW, 'Spumante', '750']],
        ),
      ],
      ctx(),
    );
    expect(missing.errors.map((e) => e.column)).toEqual([
      'Categoria GPC',
      'Unità misura contenuto',
      'Marca',
    ]);
    expect(missing.sheets[0].ok).toBe(0);
  });

  it('le righe con il solo GTIN (GTIN non attribuiti dell’esportazione) non contano', () => {
    const r = checkProductFile(
      [
        sheet('Prodotti', PRODUCT_COLUMNS, [
          product(),
          [gtin('803208990009'), ...PRODUCT_COLUMNS.slice(1).map(() => '')],
        ]),
      ],
      ctx(),
    );
    expect(r.sheets[0]).toMatchObject({ rows: 1, ok: 1 });
  });

  it('il contenuto principale sta nel foglio Prodotti: in Contenuti solo quelli in più', () => {
    const r = checkProductFile(
      [
        sheet('Prodotti', PRODUCT_COLUMNS, [product()]),
        sheet(
          'Contenuti',
          ['GTIN*', 'Contenuto*', 'Unità misura contenuto*'],
          [
            [NEW, '750', 'MLT'],
            [WINE, '1000', 'MLT (Millilitri)'],
            [WINE, '33,8', 'OZI'],
          ],
        ),
      ],
      ctx(),
    );
    expect(r.errors.map((e) => `${e.row}|${e.problem}`)).toEqual([
      '2|È il contenuto principale del prodotto (750 MLT)',
      '3|È il contenuto principale del prodotto (1000 MLT)',
    ]);
  });

  it('un prodotto nuovo con errori non viene creato: le sue righe negli altri fogli lo dicono', () => {
    const r = checkProductFile(
      [
        sheet('Prodotti', PRODUCT_COLUMNS, [product({ Marca: 'Marca Sconosciuta' })]),
        sheet('GS1 Digital Link', LINK_COLUMNS, [
          [NEW, 'gs1:pip', 'it', 'https://www.cantina.example/brut', 'Sì', 'Sì'],
        ]),
      ],
      ctx(),
    );
    expect(r.errors.map((e) => `${e.sheet}|${e.problem}`)).toEqual([
      'Prodotti|Marca non registrata («Marca Sconosciuta»)',
      'GS1 Digital Link|Il prodotto ha errori nel foglio Prodotti (riga 2)',
    ]);
  });

  it('i link generati da Brindo ed Ecologicamente dell’esportazione non si reimportano', () => {
    const header = [...LINK_COLUMNS, 'Nome del tipo di link', 'Descrizione prodotto', 'Origine'];
    const r = checkProductFile(
      [
        sheet('GS1 Digital Link', header, [
          [
            WINE,
            'gs1:pip',
            'it',
            'https://www.cantina.example/vino',
            'Sì',
            'Sì',
            'Pagina prodotto',
            'Vino',
            'Azienda',
          ],
          [
            WINE,
            'gs1:pip',
            'it',
            'https://brindo.example/vino',
            'No',
            'Sì',
            'Pagina prodotto',
            'Vino',
            'Brindo, annata 2024',
          ],
        ]),
      ],
      ctx(),
    );
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual([]);
    expect(r.sheets[0]).toMatchObject({ rows: 1, ok: 1, generated: 1 });
  });

  it('dalla pagina dei soli link gli altri fogli non si importano', () => {
    const r = checkProductFile(sampleProductFile(), ctx(), ['links']);
    const by = Object.fromEntries(r.sheets.map((s) => [s.name, s.status]));
    expect(by).toMatchObject({
      Prodotti: 'elsewhere',
      Imballi: 'elsewhere',
      'Dettagli per lingua': 'elsewhere',
      'GS1 Digital Link': 'read',
    });
    // Senza il foglio Prodotti i prodotti nuovi del file non esistono.
    expect(r.errors.some((e) => e.problem.startsWith('Prodotto non trovato'))).toBe(true);
  });

  it('il file di esempio dei link ha un errore per tipo', () => {
    const r = checkProductFile(sampleLinkFile(), ctx(), ['links']);
    expect(r.sheets[0]).toMatchObject({ rows: 8, ok: 4 });
    expect(r.errors.map((e) => e.column)).toEqual(['GTIN', 'Tipo di link', 'URL', 'Predefinito']);
  });

  it("per un prodotto che c'è già una cella vuota lascia il dato com'è; per uno nuovo le obbligatorie servono", () => {
    const update = PRODUCT_COLUMNS.map(
      (c) => ({ GTIN: WINE, 'Descrizione prodotto*': 'Vino bianco frizzante 1 l' })[c] ?? '',
    );
    const created = product({ GTIN: '', 'Categoria GPC': '' });
    const half = PRODUCT_COLUMNS.map((c) => ({ GTIN: DRAFT, 'Contenuto*': '1000' })[c] ?? '');
    const r = checkProductFile(
      [sheet('Prodotti', PRODUCT_COLUMNS, [update, created, half])],
      ctx(),
    );
    expect(r.errors.map((e) => `${e.row}|${e.column}|${e.problem}`)).toEqual([
      '3|Categoria GPC|Cella vuota',
      '4|Unità misura contenuto|Cella vuota',
    ]);
  });
});
