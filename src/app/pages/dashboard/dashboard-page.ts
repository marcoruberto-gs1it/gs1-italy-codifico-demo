import { NgTemplateOutlet } from '@angular/common';
import { formatNumber } from '../../core/format';
import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  BoxId,
  COMPLETENESS,
  DASHBOARD_LAYOUT,
  DL_NEWS,
  GLN_DASHBOARD,
  GLN_SECTION,
  MANUALS,
  MICROCOPY,
  ManualId,
  TUTORIAL_ACCESS,
  WELCOME,
  WelcomeAction,
} from '../../config';
import { DemoControls } from '../../core/demo-controls';
import { GLN_TYPE_INFO } from '../../core/gln-data';
import { GlnStore } from '../../core/gln-store';
import { Meter, Part, SegmentedBar, Sparkline, VIZ } from '../../ui/charts';
import { HelpPanel } from '../../ui/help-panel';
import { InfoTip } from '../../ui/info-tip';
import { Icon } from '../../ui/icon';
import { ProductActionsMenu } from '../../ui/product-actions-menu';
import { Tip } from '../../ui/tip';
import { Toasts } from '../../ui/toast';
import { TUTORIAL, TutorialModal } from '../../ui/tutorial';
import { DashboardLayout } from './dashboard-layout';
import { DismissedBanners } from './dismissed-banners';
import { CatalogRow, DashboardModel } from './dashboard-model';
import { LinkProductDialog } from './link-product-dialog';

type RecentTab = 'fixed' | 'variable' | 'gln';
type RequestTab = 'changes' | 'variable';

const DEMO_ONLY = 'Nella demo sono consultabili i prodotti con l’etichetta “Demo”';

/**
 * Dashboard di Codifico+ ("Benvenuto in Codifico"). Risponde a due domande, in quest'ordine:
 * "a che punto sono?" (riga di stato: Prodotti, Digital Link, GLN) e "cosa faccio adesso?"
 * (un'azione per blocco). Dall'alto: intestazione con la Guida, un annuncio alla volta, la riga
 * di stato, gli ultimi codici registrati; a lato l'azienda, l'accesso rapido e le risorse.
 * I numeri vengono da DashboardModel; lo stato dei dati dal pannello demo (o da ?scenario=a|b|c).
 */
@Component({
  selector: 'app-dashboard-page',
  imports: [
    NgTemplateOutlet,
    RouterLink,
    Icon,
    Tip,
    InfoTip,
    ProductActionsMenu,
    TutorialModal,
    HelpPanel,
    LinkProductDialog,
    SegmentedBar,
    Meter,
    Sparkline,
  ],
  providers: [DashboardModel],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.css',
})
export class DashboardPage {
  protected m = inject(DashboardModel);
  private toasts = inject(Toasts);
  private places = inject(GlnStore);
  private router = inject(Router);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private injector = inject(Injector);

  protected readonly t = TUTORIAL;
  protected readonly glnInfo = GLN_TYPE_INFO;
  protected readonly glnSection = GLN_SECTION;
  protected readonly glnDash = GLN_DASHBOARD;
  protected readonly lt = DASHBOARD_LAYOUT;
  protected readonly cq = COMPLETENESS;
  protected readonly w = WELCOME;
  protected readonly ta = TUTORIAL_ACCESS;
  protected readonly mc = MICROCOPY;
  protected readonly manuals = MANUALS;
  protected readonly manualIds = Object.keys(MANUALS) as ManualId[];
  /** Legenda delle soglie, ricavata da config.ts: cambia da sola se cambiano le soglie. */
  protected readonly qLegend = [
    { level: 'low', text: `${COMPLETENESS.levels.low.label}: sotto il ${COMPLETENESS.low * 100}%` },
    { level: 'mid', text: `${COMPLETENESS.levels.mid.label}: dal ${COMPLETENESS.low * 100}% al ${COMPLETENESS.high * 100 - 1}%` },
    { level: 'high', text: `${COMPLETENESS.levels.high.label}: dal ${COMPLETENESS.high * 100}%` },
  ] as const;
  protected layout = inject(DashboardLayout);

  protected helpOpen = signal(false);
  protected tutorialOpen = signal(false);
  protected pickerOpen = signal(false);
  protected howOpen = signal(false);
  protected tab = signal<RecentTab>('fixed');
  protected reqTab = signal<RequestTab>('changes');

  /** Tab delle richieste, con i conteggi nell'etichetta. */
  protected reqTabs = computed(() => [
    { id: 'changes' as const, label: 'Richieste di modifica', count: this.m.changeRequests().length },
    { id: 'variable' as const, label: 'Prodotti a peso variabile', count: this.m.variableRequests().length },
  ]);

  /** La tab GLN resta per chi ha più del GLN di base; per gli altri è nascosta (1.3). */
  protected tabs = computed<{ id: RecentTab; label: string }[]>(() => [
    { id: 'fixed', label: 'Prodotti a peso fisso' },
    { id: 'variable', label: 'Prodotti a peso variabile' },
    ...(this.m.glnSummary().total >= GLN_DASHBOARD.recentTabFrom ? [{ id: 'gln' as const, label: GLN_SECTION.menuLabel }] : []),
  ]);

  /** La tab scelta, se c'è ancora (la tab GLN sparisce quando resta solo il GLN di base). */
  protected currentTab = computed<RecentTab>(() => (this.tabs().some((t) => t.id === this.tab()) ? this.tab() : 'fixed'));

  /** Prodotti per stato, per la barra segmentata della card Prodotti. */
  protected productParts = computed<Part[]>(() => [
    { label: 'Finalizzati', value: this.m.products().total - this.m.products().drafts, color: VIZ.s1 },
    { label: 'In bozza', value: this.m.products().drafts, color: VIZ.s2 },
  ]);

  /** Prodotti finalizzati con e senza Digital Link: stesso grafico della card Prodotti. */
  protected dlParts = computed<Part[]>(() => [
    { label: 'Con Digital Link', value: this.m.dl().withDl, color: VIZ.s1 },
    { label: 'Senza', value: this.m.dl().without, color: VIZ.s2 },
  ]);

  /** Visite per contenuto aperto; "Altri contenuti" in grigio, come resto. */
  protected visitParts = computed<Part[]>(() => {
    const colors = [VIZ.s1, VIZ.s2, VIZ.s3];
    return (this.m.stats()?.byContent ?? []).map((c, i) => ({
      label: c.label,
      value: c.value,
      color: c.other ? VIZ.muted : colors[i % colors.length],
    }));
  });

  /**
   * Box della home chiusi con la X (2.4 benvenuto, 2.5 novità): la scelta resta salvata per utente.
   * Si riaprono da "Mostra di nuovo i box chiusi" nella Guida o da "Ripristina box chiusi" nel
   * pannello demo.
   */
  private dismissed = inject(DismissedBanners);
  protected readonly news = DL_NEWS;
  protected welcomeClosed = computed(() => this.dismissed.ids().includes('welcome'));
  protected newsClosed = computed(() => this.dismissed.ids().includes('dl'));
  protected anyClosed = computed(() => this.welcomeClosed() || this.newsClosed());

  /** 2.4 Box di benvenuto al posto della dashboard: senza GTIN registrati e se l'utente non l'ha chiuso. */
  protected showWelcome = computed(() => this.m.firstAccess() && !this.welcomeClosed());

  constructor() {
    // I vecchi link ?scenario=a|b|c impostano lo stesso stato del pannello demo.
    const controls = inject(DemoControls);
    inject(ActivatedRoute)
      .queryParamMap.pipe(takeUntilDestroyed())
      .subscribe((q) => controls.applyLegacy(q.get('scenario')));
  }

  /* ---- 2.1 Personalizza ---- */

  protected customizing = signal(false);
  /** Messaggio per gli screen reader dopo uno spostamento, una compattazione o un ripristino. */
  protected announce = signal('');

  /** Riquadri con dei contenuti: per esempio Richieste in corso c'è solo se ci sono richieste. */
  protected present = computed<BoxId[]>(() =>
    DASHBOARD_LAYOUT.defaultOrder.filter((id) => {
      if (id === 'requests') return this.m.requests().total > 0;
      if (id === 'dlDetail') return this.m.dl().withDl > 0;
      if (id === 'quality') return this.m.products().total > 0;
      return true;
    }),
  );

  /** Riquadri in pagina, nell'ordine dell'utente. In Personalizza compaiono anche quelli nascosti. */
  protected boxes = computed(() =>
    this.layout
      .state()
      .order.filter((id) => this.present().includes(id) && (this.customizing() || !this.layout.isHidden(id))),
  );

  protected title(id: BoxId): string {
    return DASHBOARD_LAYOUT.titles[id];
  }

  protected startCustomizing(): void {
    this.customizing.set(true);
    this.announce.set('');
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>('.box-tools button')?.focus(), {
      injector: this.injector,
    });
  }

  /** Primo (dir -1) o ultimo (dir 1) fra i riquadri presenti: lo spostamento non è possibile. */
  protected isEdge(id: BoxId, dir: -1 | 1): boolean {
    const list = this.layout.state().order.filter((b) => this.present().includes(b));
    return dir < 0 ? list[0] === id : list[list.length - 1] === id;
  }

  protected move(id: BoxId, dir: -1 | 1): void {
    const position = this.layout.move(id, dir, this.present());
    if (position === null) return;
    this.announce.set(`${DASHBOARD_LAYOUT.titles[id]}: posizione ${position} di ${this.present().length}`);
    // Il riquadro cambia posto nella pagina: il focus torna sullo stesso comando.
    const tool = dir < 0 ? 'up' : 'down';
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>(`#box-${id} [data-tool="${tool}"]`)?.focus(), {
      injector: this.injector,
    });
  }

  protected toggleCompact(id: BoxId): void {
    this.layout.toggleCompact(id);
    this.announce.set(`${DASHBOARD_LAYOUT.titles[id]}: ${this.layout.isCompact(id) ? 'compattato' : 'espanso'}`);
  }

  protected toggleHidden(id: BoxId): void {
    this.layout.toggleHidden(id);
    this.announce.set(`${DASHBOARD_LAYOUT.titles[id]}: ${this.layout.isHidden(id) ? 'nascosto' : 'di nuovo visibile'}`);
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>(`#box-${id} [data-tool="hide"]`)?.focus(), {
      injector: this.injector,
    });
  }

  protected resetLayout(): void {
    if (!this.layout.changed()) return;
    this.layout.reset();
    this.announce.set('Layout ripristinato: ordine e riquadri predefiniti');
    this.toasts.show('Layout della dashboard ripristinato');
  }

  /* ---- Annunci ---- */

  /** Chiude un box con la X: sparisce, la scelta resta salvata e si riapre dalla Guida. */
  protected closeBox(id: 'welcome' | 'dl'): void {
    this.dismissed.set(id, true);
    this.toasts.show(TUTORIAL_ACCESS.dismissedToast, 'info');
    // Il focus va sui pulsanti Video tutorial e Guida, che restano sempre visibili.
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>('.guide-btn')?.focus(), {
      injector: this.injector,
    });
  }

  protected restoreBoxes(): void {
    this.dismissed.set('welcome', false);
    this.dismissed.set('dl', false);
    this.helpOpen.set(false);
  }

  protected openVideo(): void {
    this.helpOpen.set(false);
    this.tutorialOpen.set(true);
  }

  /** Guida per sezione non ancora disponibile (2.6): nella demo c'è solo quella del Digital Link. */
  protected manualSoon(): void {
    this.toasts.show(TUTORIAL_ACCESS.manualSoon, 'info');
  }

  /** CTA della welcome box (2.4). */
  protected welcomeAction(action: WelcomeAction): void {
    switch (action) {
      case 'video':
        this.openVideo();
        break;
      case 'manual':
        this.helpOpen.set(true);
        break;
      case 'single':
        void this.router.navigate(['/prodotti/nuovo']);
        break;
      case 'import':
        this.toasts.show('Importazione dello storico non inclusa nella demo', 'info');
        break;
    }
  }

  /* ---- Digital Link ---- */

  protected pick(row: CatalogRow): void {
    if (!row.demo) {
      this.toasts.show(DEMO_ONLY, 'info');
      return;
    }
    this.pickerOpen.set(false);
    void this.router.navigate(['/prodotti', row.gtin, 'digital-link']);
  }

  /** "Approfondisci le visite": per ora solo l'avviso che arriverà più avanti. */
  protected visitsComingSoon(): void {
    this.toasts.show(
      'Gli approfondimenti sulle visite (per prodotto, contenuto e periodo) arriveranno in un prossimo rilascio.',
      'info',
    );
  }

  protected trendStart = computed(() => this.dayLabel(-((this.m.stats()?.daily.length ?? 1) - 1)));
  protected trendEnd = computed(() => this.dayLabel(0));

  private dayLabel(offset: number): string {
    const end = this.m.stats()?.end;
    if (!end) return '';
    const d = new Date(end + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + offset);
    return d.toLocaleDateString('it-IT', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  }

  /* ---- Ultimi codici registrati ---- */

  protected onTabKey(event: KeyboardEvent): void {
    const next = this.nextTab(event, this.tabs().map((t) => t.id), this.currentTab());
    if (next) this.selectTab(next, 'tab-', (id) => this.tab.set(id));
  }

  protected onReqTabKey(event: KeyboardEvent): void {
    const next = this.nextTab(event, this.reqTabs().map((t) => t.id), this.reqTab());
    if (next) this.selectTab(next, 'reqtab-', (id) => this.reqTab.set(id));
  }

  /** Frecce, Home e Fine fra le tab (pattern ARIA delle tab con attivazione automatica). */
  private nextTab<T extends string>(event: KeyboardEvent, ids: T[], current: T): T | null {
    const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
    if (!keys.includes(event.key)) return null;
    event.preventDefault();
    const i = ids.indexOf(current);
    const n = ids.length;
    const j = event.key === 'Home' ? 0 : event.key === 'End' ? n - 1 : (i + (event.key === 'ArrowRight' ? 1 : -1) + n) % n;
    return ids[j];
  }

  private selectTab<T extends string>(id: T, prefix: string, set: (id: T) => void): void {
    set(id);
    this.host.nativeElement.querySelector<HTMLElement>(`#${prefix}${id}`)?.focus();
  }

  /** Apre la scheda di un GTIN: solo i prodotti della demo hanno una scheda. */
  protected openGtin(gtin: string): void {
    const row = this.m.catalog().find((c) => c.gtin === gtin);
    if (row) this.openProduct(row);
    else this.toasts.show(DEMO_ONLY, 'info');
  }

  protected openProduct(row: CatalogRow): void {
    if (row.demo) void this.router.navigate(['/prodotti', row.gtin, 'base']);
    else this.toasts.show(DEMO_ONLY, 'info');
  }

  /* ---- Azienda ---- */

  protected async copy(code: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(code);
      this.toasts.show(`Codice GLN ${code} copiato`);
    } catch {
      this.toasts.show('Copia non riuscita: seleziona il codice e copialo a mano', 'warning');
    }
  }

  /* ---- Formati ---- */

  /** Numeri con il punto delle migliaia anche a 4 cifre (3.418), come nei testi di GS1 Italy. */
  protected num(n: number): string {
    return formatNumber(n);
  }

  protected pct(ratio: number): string {
    return `${Math.round(ratio * 100)}%`;
  }

  /** Larghezza di una barra: un valore piccolo ma non nullo resta visibile. */
  protected barWidth(ratio: number): string {
    return ratio > 0 ? `max(3px, ${ratio * 100}%)` : '0';
  }

  protected date(iso: string): string {
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }

  protected dateTime(iso: string): string {
    const [day, time] = iso.split('T');
    return `${this.date(day)} ${time}`;
  }

  protected plural(n: number, one: string, many: string): string {
    return `${this.num(n)} ${n === 1 ? one : many}`;
  }

  protected glnTypeLabel(type: string, n: number): string {
    const forms: Record<string, [string, string]> = {
      Azienda: ['azienda', 'aziende'],
      'Luogo fisso': ['luogo fisso', 'luoghi fissi'],
      'Luogo mobile': ['luogo mobile', 'luoghi mobili'],
      'Reparto o funzione': ['reparto o funzione', 'reparti o funzioni'],
      'Da specificare': ['da specificare', 'da specificare'],
    };
    const [one, many] = forms[type] ?? [type, type];
    return this.plural(n, one, many);
  }

  /** Dalla Guida: apre la pagina dei GLN con l'introduzione "Cosa sono e a cosa servono". */
  protected openPlacesIntro(): void {
    this.places.introClosed.set(false);
    this.helpOpen.set(false);
    void this.router.navigate(['/gln']);
  }

  protected notInDemo(): void {
    this.toasts.show('Sezione non inclusa nella demo', 'info');
  }
}
