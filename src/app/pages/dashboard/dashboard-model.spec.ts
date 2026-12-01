import { TestBed } from '@angular/core/testing';
import { DASHBOARD_LAYOUT, GLN_DASHBOARD, completenessLevel } from '../../config';
import { DEFAULT_STATE, DEMO_COMPANIES, DemoState } from '../../core/dashboard-data';
import { DashboardLayout } from './dashboard-layout';
import { DemoControls } from '../../core/demo-controls';
import { isValidGtin } from '../../core/gs1';
import { DemoStore } from '../../core/demo-store';
import { GlnStore } from '../../core/gln-store';
import { DashboardModel } from './dashboard-model';

/** I numeri della dashboard devono tornare fra card, tab e tooltip in tutti gli stati del pannello demo. */
describe('DashboardModel', () => {
  let model: DashboardModel;
  let store: DemoStore;
  let controls: DemoControls;

  const use = (state: Partial<DemoState>) => controls.state.set({ ...DEFAULT_STATE, ...state });

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: [DashboardModel] });
    model = TestBed.inject(DashboardModel);
    store = TestBed.inject(DemoStore);
    controls = TestBed.inject(DemoControls);
    store.reset();
    TestBed.inject(GlnStore).reset();
    use({});
  });

  it('utente attivo: i numeri del brief', () => {
    const dl = model.dl();
    expect(dl.scope).toBe(161);
    expect(dl.withDl).toBe(42);
    expect(dl.without).toBe(119);
    expect(Math.round(dl.coverage * 100)).toBe(26);
    expect(dl.contents.map((c) => c.count)).toEqual([14, 9, 6]);
    const gln = model.glnSummary();
    expect(gln.byType.reduce((s, t) => s + t.count, 0)).toBe(gln.total);
    expect(gln.byType.find((t) => t.type === 'Azienda')?.count).toBe(1);
    expect(gln.published).toBeLessThanOrEqual(gln.total);
  });

  it('con DL + senza DL = perimetro, e il perimetro è dentro il totale', () => {
    for (const access of ['primo', 'attivo'] as const) {
      use({ access });
      const dl = model.dl();
      const p = model.products();
      expect(dl.withDl + dl.without).toBe(dl.scope);
      expect(dl.scope + p.drafts).toBe(p.total);
    }
  });

  it('i prefissi contano gli stessi codici di card e GLN', () => {
    const used = (kind: 'gtin' | 'gln') =>
      model.prefixes().filter((p) => p.use === kind).reduce((s, p) => s + p.used, 0);
    expect(used('gtin')).toBe(model.products().total);
    expect(used('gln')).toBe(model.glnSummary().total);
  });

  it('i codici sono validi e unici', () => {
    const codes = [...model.catalog().map((c) => c.gtin), ...model.glns().map((g) => g.gln)];
    expect(codes.every(isValidGtin)).toBe(true);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('un link aggiunto a un prodotto demo sposta il conteggio', () => {
    const pasta = model.finalized().find((p) => p.demo && p.linkCount === 0)!;
    store.select(pasta.gtin);
    store.addLink({ linkType: 'allergenInfo', url: 'https://brand.example/allergeni', lang: 'it' });
    expect(model.dl().withDl).toBe(43);
    expect(model.dl().contents[1].count).toBe(10);
  });

  it('completezza: stesso totale dei prodotti, dal meno compilato', () => {
    for (const completeness of ['bassa', 'alta'] as const) {
      use({ completeness });
      const attrs = model.attributes();
      expect(attrs.every((a) => a.total === model.products().total && a.filled <= a.total)).toBe(true);
      expect(attrs.map((a) => a.share)).toEqual([...attrs.map((a) => a.share)].sort((x, y) => x - y));
    }
  });

  it('completezza: soglie 50% e 90% sulla percentuale che l’utente legge', () => {
    expect(completenessLevel(0.49)).toBe('low');
    expect(completenessLevel(0.5)).toBe('mid');
    expect(completenessLevel(0.894)).toBe('mid');
    expect(completenessLevel(0.896)).toBe('high');
    use({ completeness: 'bassa' });
    expect(new Set(model.attributes().map((a) => a.level))).toEqual(new Set(['low', 'mid', 'high']));
    use({ completeness: 'alta' });
    expect(model.attributes().every((a) => a.level === 'high')).toBe(true);
    expect(model.attributesLow()).toBe(0);
  });

  it('richieste: le modifiche riguardano prodotti del catalogo', () => {
    const gtins = new Set(model.catalog().map((c) => c.gtin));
    expect(model.changeRequests().every((r) => gtins.has(r.gtin))).toBe(true);
    expect(model.requests().total).toBe(4);
    expect(model.requests().toComplete).toBe(1);
  });

  it('primo accesso: nessun GTIN registrato, niente richieste né visite', () => {
    use({ access: 'primo' });
    expect(model.firstAccess()).toBe(true);
    expect(model.products().total).toBe(0);
    expect(model.dl().scope).toBe(0);
    expect(model.requests().total).toBe(0);
    expect(model.stats()).toBeNull();
  });

  it('utente attivo: dashboard completa', () => {
    expect(model.firstAccess()).toBe(false);
  });

  it('visite in arrivo: niente dati sulle visite', () => {
    use({ visits: 'in-arrivo' });
    expect(model.stats()).toBeNull();
  });

  it('solo il GLN di base: un GLN, quello dell’azienda', () => {
    controls.setGlnAmount('uno');
    expect(controls.glnAmount()).toBe('uno');
    expect(model.glnSummary().total).toBe(1);
    expect(model.legalEntity()).not.toBeNull();
    controls.setGlnAmount('molti');
    expect(model.glnSummary().total).toBeGreaterThan(1);
  });

  it('i vecchi link ?scenario=a impostano primo accesso e solo il GLN di base', () => {
    controls.applyLegacy('a');
    expect(controls.state().access).toBe('primo');
    expect(controls.glnAmount()).toBe('uno');
  });

  it('i vecchi link ?scenario= non cambiano aziende collegate e nomi delle fonti', () => {
    use({ companies: 'piu', company: DEMO_COMPANIES[1], sources: 'servizio' });
    controls.applyLegacy('b');
    expect(controls.state().companies).toBe('piu');
    expect(controls.activeCompany()).toBe(DEMO_COMPANIES[1]);
    expect(controls.state().sources).toBe('servizio');
  });

  it('2.4 azienda attiva: con una sola azienda è sempre la prima, con più aziende quella scelta', () => {
    expect(model.company()).toBe(DEMO_COMPANIES[0]);
    use({ companies: 'piu' });
    controls.setCompany(DEMO_COMPANIES[2]);
    expect(controls.companies()).toHaveLength(DEMO_COMPANIES.length);
    expect(model.company()).toBe(DEMO_COMPANIES[2]);
    controls.set('companies', 'una');
    expect(controls.companies()).toEqual([DEMO_COMPANIES[0]]);
    expect(model.company()).toBe(DEMO_COMPANIES[0]);
  });

  it('1.2 Altri N GLN creati: solo se ci sono altri GLN oltre a quello di base', () => {
    controls.setGlnAmount('uno');
    expect(model.otherGlns()).toBe(0);
    controls.setGlnAmount('molti');
    expect(model.otherGlns()).toBe(model.glnSummary().total - 1);
    expect(GLN_DASHBOARD.othersText(1)).toBe('Un altro GLN creato');
    expect(GLN_DASHBOARD.othersText(11)).toBe('Altri 11 GLN creati');
    expect(GLN_DASHBOARD.othersText(1250)).toBe('Altri 1.250 GLN creati');
  });

  it('2.1 e 2.2 layout fisso: completezza per prima, un layout salvato non conta', () => {
    expect(DASHBOARD_LAYOUT.customizable).toBe(false);
    expect(DASHBOARD_LAYOUT.defaultOrder[0]).toBe('quality');
    expect(DASHBOARD_LAYOUT.defaultOrder.slice(-2)).toEqual(['requests', 'recent']);
    const layout = TestBed.inject(DashboardLayout);
    expect(layout.state().order).toEqual(DASHBOARD_LAYOUT.defaultOrder);
    expect(layout.changed()).toBe(false);
  });

  it('utente attivo: visite coerenti, il prodotto più visitato ha il Digital Link', () => {
    const s = model.stats()!;
    const top = model.catalog().find((p) => p.gtin === s.topGtin)!;
    expect(top.linkCount).toBeGreaterThan(0);
    expect(s.daily).toHaveLength(30);
    expect(s.daily.reduce((a, b) => a + b, 0)).toBe(s.total);
    expect(s.topScans).toBeLessThanOrEqual(s.total);
    expect(s.byContent.reduce((a, c) => a + c.value, 0)).toBe(s.total);
  });
});
