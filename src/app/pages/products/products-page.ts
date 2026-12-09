import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { BREADCRUMB, COMPLETENESS, Crumb, DATA_SOURCES, DATA_SOURCES_VARIANT, EXPORT, LINK_IMPORT, SECTION_HEADERS } from '../../config';
import { ExportData } from '../../core/export-data';
import { ATTRIBUTE_LABELS, AttributeId } from '../../core/dashboard-data';
import { generatedLinks } from '../../core/demo-data';
import { DemoControls } from '../../core/demo-controls';
import { DemoStore } from '../../core/demo-store';
import { DataSource, FIXED_PRODUCTS, FixedProductRow } from '../../core/fixed-products';
import { FilterOverview, OverviewGroup } from '../../ui/filter-overview';
import { Icon } from '../../ui/icon';
import { InfoTip } from '../../ui/info-tip';
import { PageHeader } from '../../ui/page-header';
import { ProductActionsMenu } from '../../ui/product-actions-menu';
import { Toasts } from '../../ui/toast';
import { TutorialModal } from '../../ui/tutorial';

const DEMO_ONLY = 'Nella demo sono consultabili i prodotti con l’etichetta “Demo”';

type Source = DataSource;

interface Row extends FixedProductRow {
  /** Dati della scheda non compilati (per i link "Aggiungi immagini" della dashboard). */
  missing: AttributeId[];
}

/**
 * Dati mancanti di esempio, ricavati dalla riga: i paesi di vendita mancano se non c'è un mercato,
 * la descrizione se è vuota; immagini, GPC, contenuto e marca mancano a rotazione.
 */
function missingFor(r: Omit<Row, 'missing'>, i: number): AttributeId[] {
  const m: AttributeId[] = [];
  if (i % 5 !== 0) m.push('image');
  if (!r.markets.length) m.push('countries');
  if (!r.description) m.push('description');
  if (i % 3 === 0) m.push('gpc');
  if (i % 4 === 1) m.push('content');
  if (i % 7 === 3) m.push('brand');
  return m;
}

const isAttribute = (v: string | null): v is AttributeId => !!v && v in ATTRIBUTE_LABELS;

type SortKey = 'gtin' | 'status' | 'description' | 'modified';
type FilterGroup = 'type' | 'status' | 'source' | 'dl';

/**
 * "Prodotti a peso fisso" (Prodotti › Unità singole), sul modello della pagina di Codifico+.
 * Elenco con ricerca, ordinamento, paginazione e filtri a destra; la novità del GS1 Digital
 * Link compare come etichetta nello stato, come filtro e nel menu ⌄ di ogni riga.
 * I prodotti sono di esempio, tutti su prefissi GS1 Italy.
 */
@Component({
  selector: 'app-products-page',
  imports: [Icon, InfoTip, PageHeader, ProductActionsMenu, TutorialModal, FilterOverview, RouterLink],
  host: { '(document:click)': 'closeMenus()', '(document:keydown.escape)': 'closeMenus()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './products-page.html',
  styleUrl: './products-page.css',
})
export class ProductsPage {
  /** Menu «Importa»: prodotti a peso fisso o link GS1 Digital Link. */
  protected readonly li = LINK_IMPORT;
  protected importOpen = signal(false);

  protected toggleImport(event: Event): void {
    event.stopPropagation();
    this.exportOpen.set(false);
    this.importOpen.update((v) => !v);
  }

  /** Menu «Esporta»: l'elenco filtrato in Excel, prodotti e link in fogli separati. */
  protected readonly ex = EXPORT;
  protected exportOpen = signal(false);
  private exportData = inject(ExportData);

  protected toggleExport(event: Event): void {
    event.stopPropagation();
    this.importOpen.set(false);
    this.exportOpen.update((v) => !v);
  }

  protected closeMenus(): void {
    this.importOpen.set(false);
    this.exportOpen.set(false);
  }

  protected exportXlsx(what: 'fixed' | 'links' | 'both'): void {
    this.closeMenus();
    const rows = this.filtered();
    const sheets = [];
    if (what !== 'links') sheets.push(this.exportData.fixed(rows));
    if (what !== 'fixed') sheets.push(this.exportData.links(rows.map((r) => r.gtin)));
    const base = { fixed: 'prodotti-a-peso-fisso', links: 'link-gs1-digital-link', both: 'prodotti-e-link' }[what];
    const file = this.exportData.download(base, sheets);
    const links = sheets.find((s) => s.name === EXPORT.sheets.links)?.rows.length ?? 0;
    const parts = [
      what !== 'links' ? `${rows.length} ${rows.length === 1 ? 'prodotto' : 'prodotti'}` : '',
      what !== 'fixed' ? `${links} link` : '',
    ].filter(Boolean);
    this.toasts.show(`Esportati ${parts.join(' e ')} in ${file}`);
  }

  protected store = inject(DemoStore);
  protected tutorialOpen = signal(false);
  protected readonly crumbs: Crumb[] = [BREADCRUMB.home, BREADCRUMB.products, { label: SECTION_HEADERS.fixed.title }];
  /** 3.2 Da valutare: le fonti con il nome del servizio (Allineo), dal pannello demo. */
  protected serviceNames = computed(() => this.controls.state().sources === 'servizio');
  protected sources = computed(() => (this.serviceNames() ? DATA_SOURCES_VARIANT : DATA_SOURCES));
  /** 3.2 Filtri nella colonna a destra (come oggi) o in alto: si sceglie dal pannello demo. */
  private controls = inject(DemoControls);

  /** Prodotti finalizzati senza link attivi: quelli che possono ancora avere il GS1 Digital Link. */
  protected toConfigure = computed(() => this.rows().filter((r) => r.status === 'Finalizzato' && !this.linkCount(r.gtin)).length);

  /** Barra "Novità": finché nessun prodotto ha link e l'utente non l'ha chiusa. */
  protected showNews = computed(
    () => !this.store.discovery().listHintClosed && this.store.productsWithLinks() === 0 && this.toConfigure() > 0,
  );

  /** Filtra l'elenco sui prodotti finalizzati ancora da configurare. */
  protected showToConfigure(): void {
    this.filters.set({ type: [], status: ['Finalizzato'], source: [], dl: ['Da configurare'] });
  }
  private toasts = inject(Toasts);
  private router = inject(Router);

  protected rows = signal<Row[]>(
    this.withDemoProducts(FIXED_PRODUCTS.map((r, i) => ({ ...r, markets: [...r.markets], missing: missingFor(r, i) }))),
  );

  /**
   * Filtro "dato mancante", dalla dashboard (2.2): #/prodotti?manca=image mostra i prodotti senza
   * immagine. Arrivano dall'indirizzo anche ?stato=bozza e ?dl=senza, i link delle card.
   */
  protected missing = signal<AttributeId | null>(null);
  protected readonly attrLabels = ATTRIBUTE_LABELS;
  protected readonly actions = COMPLETENESS.actions;

  constructor() {
    inject(ActivatedRoute)
      .queryParamMap.pipe(takeUntilDestroyed())
      .subscribe((q) => {
        const manca = q.get('manca');
        this.missing.set(isAttribute(manca) ? manca : null);
        const stato = q.get('stato');
        const dl = q.get('dl');
        if (stato || dl) {
          this.filters.set({
            type: [],
            status: stato === 'bozza' ? ['Bozza'] : stato === 'finalizzato' ? ['Finalizzato'] : [],
            source: [],
            dl: dl === 'senza' ? ['Da configurare'] : dl === 'con' ? ['Configurato'] : [],
          });
        }
        this.page.set(0);
      });
  }

  protected clearMissing(): void {
    void this.router.navigate([], { queryParams: { manca: null }, queryParamsHandling: 'merge' });
  }

  protected pageSize = signal(10);
  protected page = signal(0);
  protected query = signal('');
  protected sort = signal<{ key: SortKey; dir: 1 | -1 }>({ key: 'modified', dir: -1 });
  protected filters = signal<Record<FilterGroup, string[]>>({ type: [], status: [], source: [], dl: [] });

  /** I prodotti della demo prendono descrizione, stato e data dallo store. */
  private withDemoProducts(rows: Row[]): Row[] {
    return rows.map((r) => {
      const p = this.store.find(r.gtin);
      return p ? { ...r, status: p.status, description: p.description, modified: p.modified } : r;
    });
  }

  protected isDemo(gtin: string): boolean {
    return this.store.has(gtin);
  }

  /**
   * Link attivi del prodotto: quelli dell'azienda più quelli generati dai servizi (es. le
   * annate Brindo), come in dashboard: anche questi danno al prodotto il GS1 Digital Link.
   */
  protected linkCount(gtin: string): number {
    const p = this.store.find(gtin);
    return this.store.linkCountFor(gtin) + (p ? generatedLinks(p).length : 0);
  }

  private dlState(r: Row): string {
    // Il Digital Link esiste solo per i prodotti finalizzati: bozze e cancellati non contano.
    if (r.status !== 'Finalizzato') return 'Non disponibile';
    return this.linkCount(r.gtin) ? 'Configurato' : 'Da configurare';
  }

  private valueOf(r: Row, group: FilterGroup): string {
    return group === 'type' ? r.type : group === 'status' ? r.status : group === 'source' ? r.source : this.dlState(r);
  }

  /** Righe dopo ricerca e filtri, ordinate. */
  protected filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const f = this.filters();
    const { key, dir } = this.sort();
    return this.rows()
      .filter((r) => !q || r.gtin.includes(q) || r.description.toLowerCase().includes(q))
      .filter((r) => !this.missing() || (r.status !== 'Cancellato' && r.missing.includes(this.missing()!)))
      .filter((r) => (Object.keys(f) as FilterGroup[]).every((g) => !f[g].length || f[g].includes(this.valueOf(r, g))))
      .sort((a, b) => a[key].localeCompare(b[key], 'it') * dir);
  });

  protected pageCount = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize())));
  protected visible = computed(() => {
    const start = Math.min(this.page(), this.pageCount() - 1) * this.pageSize();
    return this.filtered().slice(start, start + this.pageSize());
  });


  /**
   * Riepilogo e filtri in alto, con i conteggi sull'intero elenco. I colori sono quelli dei
   * badge in tabella; "Tipo" non c'è perché tutti i prodotti sono GTIN-13 (un filtro inutile).
   */
  protected overview = computed<OverviewGroup[]>(() => {
    const count = (group: FilterGroup, value: string) => this.rows().filter((r) => this.valueOf(r, group) === value).length;
    const item = (group: FilterGroup, value: string, color: string, icon?: OverviewGroup['items'][number]['icon']) => ({
      value,
      count: count(group, value),
      color,
      icon,
    });
    return [
      {
        id: 'status',
        label: 'Stato',
        items: [item('status', 'Finalizzato', '#6dbb3c'), item('status', 'Bozza', '#0f6fb5'), item('status', 'Cancellato', '#a8b3bd')],
      },
      {
        id: 'dl',
        label: 'GS1 Digital Link',
        isNew: true,
        items: [item('dl', 'Configurato', '#3f8a2a', 'link'), item('dl', 'Da configurare', '#f26334', 'plus')],
      },
      {
        id: 'source',
        label: 'Fonte dei dati',
        info: this.serviceNames() ? 'dataSourceVariant' : 'dataSource',
        // Una fonte compare solo se l'azienda ha prodotti arrivati da lì (o se il filtro è attivo).
        items: [item('source', 'Locale', '#7d8c99'), item('source', 'GDSN', '#d22630'), item('source', 'Immagino', '#f6a623')]
          .map((i) => ({ ...i, label: this.sources()[i.value as Source] }))
          .filter((i) => i.count > 0 || this.isOn('source', i.value)),
      },
    ];
  });

  protected isOn(group: FilterGroup, value: string): boolean {
    return this.filters()[group].includes(value);
  }

  protected toggleFilter(group: FilterGroup, value: string): void {
    this.filters.update((f) => ({
      ...f,
      [group]: f[group].includes(value) ? f[group].filter((v) => v !== value) : [...f[group], value],
    }));
    this.page.set(0);
  }

  protected clearFilters(): void {
    this.filters.set({ type: [], status: [], source: [], dl: [] });
    this.page.set(0);
  }

  protected sortBy(key: SortKey): void {
    this.sort.update((s) => (s.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 }));
  }

  protected sortIcon(key: SortKey): string {
    const s = this.sort();
    return s.key !== key ? '' : s.dir === 1 ? 'asc' : 'desc';
  }

  protected setQuery(value: string): void {
    this.query.set(value);
    this.page.set(0);
  }

  protected setPageSize(value: string): void {
    this.pageSize.set(Number(value));
    this.page.set(0);
  }

  protected date(iso: string): string {
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }

  /** Apre la scheda del prodotto: "Visualizza" e il codice portano alla tab Base, i chip Digital Link alla loro tab. */
  protected open(r: Row, tab: 'base' | 'digital-link' = 'base'): void {
    if (this.store.has(r.gtin)) void this.router.navigate(['/prodotti', r.gtin, tab]);
    else this.toasts.show(DEMO_ONLY, 'info');
  }

  /** "Modifica" su una bozza: il percorso guidato con i dati già inseriti (4). */
  protected edit(r: Row): void {
    void this.router.navigate(['/prodotti', r.gtin, 'modifica'], {
      state: { description: r.description, markets: r.markets },
    });
  }

  protected restore(r: Row): void {
    this.rows.update((rows) => rows.map((x) => (x.gtin === r.gtin ? { ...x, status: 'Bozza' } : x)));
    this.toasts.show(`Prodotto ${r.gtin} ripristinato come bozza`);
  }

  protected remove(r: Row): void {
    this.rows.update((rows) => rows.filter((x) => x.gtin !== r.gtin));
    this.toasts.show(`Prodotto ${r.gtin} eliminato definitivamente`);
  }

  protected notInDemo(): void {
    this.toasts.show('Funzione non inclusa nella demo', 'info');
  }

}
