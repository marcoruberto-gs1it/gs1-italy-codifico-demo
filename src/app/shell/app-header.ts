import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector, afterNextRender, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { ACTIVE_COMPANY, EXPORT, GLN_SECTION, IMPORT_HUB } from '../config';
import { CatalogStore } from '../core/catalog-store';
import { DemoControls } from '../core/demo-controls';
import { DemoStore } from '../core/demo-store';
import { DashboardLayout } from '../pages/dashboard/dashboard-layout';
import { DismissedBanners } from '../pages/dashboard/dismissed-banners';
import { GlnStore } from '../core/gln-store';
import { Gs1Logo } from '../ui/gs1-logo';
import { Icon } from '../ui/icon';
import { Toasts } from '../ui/toast';

interface MenuItem {
  label: string;
  route?: string;
  /** Intestazione di gruppo (non cliccabile), es. "Unità singole". */
  caption?: boolean;
  /** Voce di creazione, preceduta da "+". */
  create?: boolean;
  /** Voce che apre un sottomenu, seguita da ">". */
  submenu?: boolean;
  /** Le voci del sottomenu; senza, la voce risponde «non inclusa nella demo». */
  children?: MenuItem[];
}

interface NavEntry {
  label: string;
  route?: string;
  items?: MenuItem[];
}

/**
 * Intestazione di Codifico+: barra "Azienda attiva", logo con ricerca e profilo, menu principale.
 * Nella demo funzionano Dashboard, Prodotti e GLN; le altre voci rispondono con un avviso.
 */
/**
 * La voce dei GLN: solo la sigla che gli utenti cercano (1.1), subito dopo la voce indicata in
 * config.ts (1.2: dopo Prodotti).
 */
function insertGln(entries: NavEntry[]): NavEntry[] {
  const gln: NavEntry = {
    label: GLN_SECTION.menuLabel,
    items: [
      { label: GLN_SECTION.listLabel, route: '/gln' },
      { label: GLN_SECTION.createLabel, route: '/gln/nuovo', create: true },
    ],
  };
  const after = entries.findIndex((e) => e.label === GLN_SECTION.menuAfter);
  return after < 0 ? [...entries, gln] : [...entries.slice(0, after + 1), gln, ...entries.slice(after + 1)];
}

@Component({
  selector: 'app-header',
  imports: [Gs1Logo, Icon, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:click)': 'onDocumentClick($event)', '(document:keydown.escape)': 'closeMenus()' },
  templateUrl: './app-header.html',
  styleUrl: './app-header.css',
})
export class AppHeader {
  protected store = inject(DemoStore);
  protected controls = inject(DemoControls);
  protected readonly ac = ACTIVE_COMPANY;
  private glns = inject(GlnStore);
  private catalog = inject(CatalogStore);
  private banners = inject(DismissedBanners);
  private layout = inject(DashboardLayout);
  private toasts = inject(Toasts);
  private router = inject(Router);
  private host = inject(ElementRef<HTMLElement>);
  private injector = inject(Injector);

  protected openMenu = signal<string | null>(null);
  /** Sottomenu aperto dentro un pannello (Strumenti › Codifico). */
  protected openSub = signal<string | null>(null);
  /** Posizione dei pannelli del menu principale (fissa: la barra scorre su tablet e telefono). */
  protected navPos = signal({ top: 0, left: 0 });

  constructor() {
    // Un pannello del menu principale si chiude se la pagina o la barra scorrono.
    const close = () => {
      const open = this.openMenu();
      if (open && this.nav.some((e) => e.label === open)) this.openMenu.set(null);
    };
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    });
  }

  /** Le voci di menu di Codifico+ in produzione; i GLN si inseriscono con insertGln. */
  protected readonly nav: NavEntry[] = insertGln([
    { label: 'Dashboard', route: '/dashboard' },
    { label: 'Prefissi' },
    {
      label: 'Prodotti',
      items: [
        { label: 'Unità singole', caption: true },
        { label: 'Prodotti a peso fisso', route: '/prodotti' },
        { label: 'Prodotti a peso variabile', route: '/peso-variabile' },
        { label: 'Aggregati', caption: true },
        { label: 'Imballi', route: '/imballi' },
        { label: 'Marche', caption: true },
        { label: 'Le tue marche', route: '/marche' },
      ],
    },
    {
      label: 'Strumenti',
      items: [
        {
          label: 'Codifico',
          submenu: true,
          children: [
            { label: 'Importa', route: IMPORT_HUB.route },
            { label: 'Esporta', route: EXPORT.route },
            { label: 'Area di Download' },
            { label: 'Le tue immagini' },
          ],
        },
        { label: 'Brindo', submenu: true },
        { label: 'Ecologicamente', submenu: true },
      ],
    },
    {
      label: 'Richieste',
      items: [{ label: 'Visualizza le richieste' }, { label: 'Nuova richiesta', create: true }],
    },
  ]);

  protected toggle(menu: string, event: Event): void {
    event.stopPropagation();
    this.openSub.set(null);
    this.openMenu.update((m) => (m === menu ? null : menu));
  }

  /**
   * Sottomenu: si apre al clic (e da tastiera) o al passaggio del mouse, come in Codifico+.
   * Il clic che arriva subito dopo l'apertura al passaggio del mouse (tocco, mouse) non lo richiude.
   */
  private hoverOpenedAt = 0;

  protected hoverSub(label: string | null): void {
    if (label && this.openSub() !== label) this.hoverOpenedAt = Date.now();
    this.openSub.set(label);
  }

  protected toggleSub(label: string, event: Event): void {
    event.stopPropagation();
    const justOpened = this.openSub() === label && Date.now() - this.hoverOpenedAt < 500;
    if (!justOpened) this.openSub.update((s) => (s === label ? null : label));
  }

  protected closeMenus(): void {
    this.openSub.set(null);
    this.openMenu.set(null);
  }

  /**
   * Pannello del menu principale: sotto la voce, allineato a sinistra; se uscirebbe dallo
   * schermo si sposta a sinistra quanto basta. Le voci non vanno a capo.
   */
  protected toggleNav(menu: string, event: Event): void {
    const r = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.navPos.set({ top: r.bottom, left: r.left });
    this.toggle(menu, event);
    afterNextRender(
      () => {
        const panel = this.host.nativeElement.querySelector('.nav-menu') as HTMLElement | null;
        if (!panel) return;
        const vw = document.documentElement.clientWidth;
        const w = panel.getBoundingClientRect().width;
        if (r.left + w > vw - 8) this.navPos.set({ top: r.bottom, left: Math.max(8, vw - 8 - w) });
      },
      { injector: this.injector },
    );
  }

  protected go(item: MenuItem | NavEntry): void {
    this.closeMenus();
    if (item.route) void this.router.navigateByUrl(item.route);
    else this.notInDemo();
  }

  protected notInDemo(): void {
    this.toasts.show('Sezione non inclusa nella demo', 'info');
  }

  protected switchCompany(name: string): void {
    this.openMenu.set(null);
    if (name === this.controls.activeCompany()) return;
    this.controls.setCompany(name);
    this.toasts.show(ACTIVE_COMPANY.switchedToast(name));
  }

  protected loadSample(): void {
    this.store.loadSample();
    this.openMenu.set(null);
    this.toasts.show('Caricati i link di esempio su tutti i prodotti della demo');
  }

  protected reset(): void {
    this.store.reset();
    this.glns.reset();
    this.catalog.reset();
    // Anche le scelte salvate per utente: annunci chiusi e layout della dashboard.
    this.banners.reset();
    this.layout.reset();
    this.openMenu.set(null);
    this.toasts.show('Demo ripristinata: dati di esempio, box e layout predefiniti');
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.openMenu.set(null);
  }
}
