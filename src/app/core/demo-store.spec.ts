import { TestBed } from '@angular/core/testing';
import { DemoStore } from './demo-store';

/** Link di un prodotto qualsiasi, come li usa l'importazione da file. */
describe('DemoStore, link di un prodotto qualsiasi', () => {
  let store: DemoStore;
  const gtin = '8032089002028';

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({});
    store = TestBed.inject(DemoStore);
    store.reset();
  });

  it('il primo link attivo diventa il predefinito; un link si può aggiungere disattivato', () => {
    const off = store.addLinkTo(gtin, { linkType: 'recipeInfo', lang: 'it', url: 'https://esempio.example/ricette', active: false });
    const pip = store.addLinkTo(gtin, { linkType: 'pip', lang: 'it', url: 'https://esempio.example/pip' });
    const { links, defaultLinkId } = store.linksOf(gtin);
    expect(links).toHaveLength(2);
    expect(links.find((l) => l.id === off.id)?.active).toBe(false);
    expect(defaultLinkId).toBe(pip.id);
    expect(store.linkCountFor(gtin)).toBe(1);
  });

  it('aggiornare un link cambia indirizzo e stato; disattivato il predefinito, subentra un link attivo', () => {
    const itLink = store.addLinkTo(gtin, { linkType: 'pip', lang: 'it', url: 'https://esempio.example/it' });
    const en = store.addLinkTo(gtin, { linkType: 'pip', lang: 'en', url: 'https://esempio.example/en' });
    store.updateLinkOf(gtin, en.id, { url: 'https://esempio.example/en-2', active: true }, true);
    expect(store.linksOf(gtin).defaultLinkId).toBe(en.id);
    expect(store.linksOf(gtin).links.find((l) => l.id === en.id)?.url).toBe('https://esempio.example/en-2');
    store.updateLinkOf(gtin, en.id, { url: 'https://esempio.example/en-2', active: false });
    expect(store.linksOf(gtin).defaultLinkId).toBe(itLink.id);
  });

  it('i link di un prodotto non toccano quelli degli altri', () => {
    store.addLinkTo(gtin, { linkType: 'pip', lang: 'it', url: 'https://esempio.example/pip' });
    expect(store.linksOf('8032089000673').links).toHaveLength(0);
  });
});
