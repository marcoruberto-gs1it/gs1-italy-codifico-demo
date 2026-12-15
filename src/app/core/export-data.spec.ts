import { TestBed } from '@angular/core/testing';
import { IMPORTS, ImportId, PRODUCT_COLUMNS } from '../config';
import { CatalogStore } from './catalog-store';
import { DemoStore } from './demo-store';
import { ExportData } from './export-data';
import { isValidGtin } from './gs1';
import { checkProductFile } from './product-import';
import { ReadSheet } from './xlsx';

const template = (id: ImportId) =>
  IMPORTS[id].templates.find((t) => t.kind === 'template')!.columns;

describe('ExportData', () => {
  let data: ExportData;
  let store: DemoStore;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({});
    data = TestBed.inject(ExportData);
    store = TestBed.inject(DemoStore);
    store.reset();
  });

  it('le prime colonne di ogni foglio sono quelle del modello di importazione', () => {
    expect(data.links().header.slice(0, template('links').length)).toEqual(template('links'));
    expect(data.cases().header.slice(0, template('cases').length)).toEqual(template('cases'));
    expect(data.brands().header.slice(0, template('brands').length)).toEqual(template('brands'));
    expect(data.glns().header.slice(1, template('gln').length + 1)).toEqual(template('gln'));
    expect(data.variable().header.slice(0, template('variable').length)).toEqual(
      template('variable'),
    );
    expect(data.fixed().header.slice(1, template('fixed').length)).toEqual(
      template('fixed').slice(1),
    );
  });

  it('ogni riga ha tante celle quante colonne', () => {
    for (const s of [
      data.fixed(),
      data.details(),
      data.links(),
      data.cases(),
      data.variable(),
      data.brands(),
      data.glns(),
    ]) {
      for (const r of s.rows) expect(r.length).toBe(s.header.length);
    }
  });

  it('GTIN non attribuiti: validi, liberi, al massimo 1.000 per prefisso a 7 cifre', () => {
    const free = data.unassignedGtins();
    const used = new Set(data.fixedRows().map((r) => r.gtin));
    expect(free.length).toBeGreaterThan(0);
    expect(free.every(isValidGtin)).toBe(true);
    expect(free.some((g) => used.has(g))).toBe(false);
    const perPrefix = new Map<string, number>();
    for (const g of free) perPrefix.set(g.slice(0, 7), (perPrefix.get(g.slice(0, 7)) ?? 0) + 1);
    for (const n of perPrefix.values()) expect(n).toBeLessThanOrEqual(1000);
    expect(data.fixed(undefined, { unassigned: true }).rows.length).toBe(
      data.fixedRows().length + free.length,
    );
  });

  it('link: solo quelli attivi dell’azienda e, a richiesta, quelli generati', () => {
    const gtin = '8032089002028';
    const a = store.addLinkTo(gtin, {
      linkType: 'pip',
      lang: 'it',
      url: 'https://esempio.example/pip',
    });
    store.addLinkTo(gtin, {
      linkType: 'recipeInfo',
      lang: 'it',
      url: 'https://esempio.example/ricette',
      active: false,
    });
    const onlyActive = data.links([gtin], { generated: false });
    expect(onlyActive.rows).toHaveLength(1);
    expect(onlyActive.rows[0].slice(0, 6)).toEqual([
      gtin,
      'gs1:pip',
      'it',
      'https://esempio.example/pip',
      'Sì',
      'Sì',
    ]);
    expect(store.linksOf(gtin).defaultLinkId).toBe(a.id);
    // Il vino ha le annate Brindo: compaiono solo se richieste, con l'origine.
    const wine = '8000000000934';
    expect(data.links([wine], { generated: false }).rows).toHaveLength(0);
    const brindo = data.links([wine], { generated: true }).rows;
    expect(brindo.length).toBeGreaterThan(0);
    expect(String(brindo[0][8])).toContain('Brindo');
  });

  it('«Parti dai tuoi codici»: lo stesso file del modello prodotti, che si reimporta con fogli e colonne riconosciuti', () => {
    const sheets = data.productWorkbook();
    expect(sheets.map((s) => s.name)).toEqual(['Prodotti', 'Dettagli per lingua']);
    expect(sheets[0].header.slice(0, PRODUCT_COLUMNS.length)).toEqual([
      'GTIN',
      ...PRODUCT_COLUMNS.slice(1),
    ]);
    const pasta = sheets[0].rows.find((r) => r[0] === '8032089002028')!;
    const cell = (name: string) => pasta[sheets[0].header.indexOf(name)];
    expect([
      cell('Contenuto*'),
      cell('Unità misura contenuto*'),
      cell('Lingua'),
      cell('Unità misura peso'),
      cell('Paesi di vendita'),
      cell('Finalizzato'),
    ]).toEqual(['500', 'GRM (Grammi)', 'Italiano', 'KGM (Kilogrammi)', 'IT,US', 'Sì']);
    const asRead: ReadSheet[] = sheets.map((s) => ({
      name: s.name,
      hidden: false,
      rows: [s.header, ...s.rows].map((cells, i) => ({ n: i + 1, cells: cells.map(String) })),
    }));
    const products = new Map(
      data
        .fixedRows()
        .map((r) => [r.gtin, { finalized: r.status === 'Finalizzato', language: 'Italiano' }]),
    );
    const check = checkProductFile(asRead, {
      products,
      prefixes: ['8032089', '8000000'],
      brands: TestBed.inject(CatalogStore)
        .brands()
        .map((b) => b.name),
      cases: new Set(),
    });
    expect(check.warnings).toEqual([]);
    // Per i prodotti che ci sono già, le celle vuote (la categoria GPC che manca) lasciano i dati com'erano.
    expect(check.errors).toEqual([]);
    expect(check.sheets.map((s) => s.status)).toEqual(['read', 'read']);
    // Nel foglio Dettagli per lingua solo le altre lingue: nessuna riga ripete quella principale.
    expect(check.sheets[1].ok).toBe(check.sheets[1].rows);
  });
});
