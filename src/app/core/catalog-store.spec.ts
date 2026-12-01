import { TestBed } from '@angular/core/testing';
import { CatalogStore } from './catalog-store';
import { SEED_BRANDS, SEED_CASES, SEED_VARIABLES } from './catalog-data';
import { DEFAULT_STATE } from './dashboard-data';
import { DemoControls } from './demo-controls';
import { DEMO_PRODUCTS } from './demo-data';
import { isValidGtin } from './gs1';

/** Marche, imballi e prodotti a peso variabile della demo: dati coerenti e regole dei moduli. */
describe('CatalogStore', () => {
  let store: CatalogStore;
  let controls: DemoControls;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({});
    store = TestBed.inject(CatalogStore);
    controls = TestBed.inject(DemoControls);
    controls.state.set(DEFAULT_STATE);
    store.reset();
  });

  it('utente attivo: i dati di esempio; primo accesso: elenchi vuoti', () => {
    expect(store.brands()).toHaveLength(SEED_BRANDS.length);
    expect(store.cases()).toHaveLength(SEED_CASES.length);
    expect(store.variables()).toHaveLength(SEED_VARIABLES.length);
    controls.set('access', 'primo');
    expect(store.brands()).toHaveLength(0);
    expect(store.cases()).toHaveLength(0);
    expect(store.variables()).toHaveLength(0);
  });

  it('una marca che differisce solo per maiuscole e minuscole non è nuova, in un’altra lingua sì', () => {
    expect(store.brandExists('pastificio gs1', 'Italiano')?.name).toBe('Pastificio GS1');
    expect(store.brandExists('  PASTIFICIO GS1 ', 'Italiano')).toBeDefined();
    expect(store.brandExists('pastificio gs1', 'Inglese')).toBeUndefined();
    const b = store.brands().find((x) => x.name === 'Pastificio GS1')!;
    expect(store.brandExists('Pastificio GS1', 'Italiano', b.id)).toBeUndefined();
  });

  it('nuova marca in cima all’elenco; la modifica di una marca di esempio resta salvata', () => {
    const b = store.addBrand('Nuova Linea', 'Italiano');
    expect(store.brands()[0].id).toBe(b.id);
    store.updateBrand('b2', { name: 'Pastificio GS1 Bio' });
    expect(store.brand('b2')?.name).toBe('Pastificio GS1 Bio');
  });

  it('imballi: GTIN validi, omogenei a 14 cifre dal prodotto contenuto, misti a 13', () => {
    for (const c of store.cases()) {
      expect(isValidGtin(c.gtin)).toBe(true);
      if (c.kind === 'omogeneo') {
        expect(c.gtin).toHaveLength(14);
        expect(c.gtin.slice(1, 13)).toBe(c.contents[0].gtin.slice(0, 12));
      } else {
        expect(c.gtin).toHaveLength(13);
        expect(c.contents.length).toBeGreaterThan(1);
      }
    }
  });

  it('gli imballi omogenei sono quelli delle schede prodotto', () => {
    const packs = DEMO_PRODUCTS.flatMap((p) => p.packs.map((x) => x.gtin));
    const homogeneous = store.cases().filter((c) => c.kind === 'omogeneo').map((c) => c.gtin);
    expect(homogeneous.sort()).toEqual(packs.sort());
  });

  it('nuovo imballo misto: GTIN-13 valido e libero', () => {
    const gtin = store.nextMixedGtin();
    expect(gtin).toHaveLength(13);
    expect(isValidGtin(gtin)).toBe(true);
    expect(store.caseOf(gtin)).toBeUndefined();
  });

  it('finalizzare un imballo in bozza di esempio lo aggiorna senza duplicarlo', () => {
    const draft = store.cases().find((c) => c.status === 'Bozza')!;
    const before = store.cases().length;
    store.saveCase({ ...draft, status: 'Finalizzato' });
    expect(store.cases()).toHaveLength(before);
    expect(store.caseOf(draft.gtin)?.status).toBe('Finalizzato');
  });

  it('richiesta di peso variabile: in verifica, senza codice finché GS1 Italy non lo assegna', () => {
    const v = store.addVariable({ codeType: 'peso', name: 'Prova', category: 'Pesce', brand: null, pack: 'Busta', quantity: '' });
    expect(v.status).toBe('In verifica');
    expect(v.code).toBeNull();
    expect(store.variable(v.id)?.name).toBe('Prova');
  });

  it('i codici a peso variabile assegnati hanno 7 cifre e iniziano con 2', () => {
    for (const v of store.variables().filter((x) => x.code)) expect(v.code).toMatch(/^2\d{6}$/);
  });
});
