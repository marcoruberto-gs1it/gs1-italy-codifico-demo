import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BREADCRUMB, Crumb, PRODUCT_FORM } from '../../config';
import { CatalogStore } from '../../core/catalog-store';
import { DemoStore } from '../../core/demo-store';
import { checkDigit } from '../../core/gs1';
import { Icon } from '../../ui/icon';
import { GUIDED_FORM } from '../../ui/form/form-parts';
import { PageHeader } from '../../ui/page-header';
import { Toasts } from '../../ui/toast';

type Field = 'description' | 'content';

/** Prefisso GS1 Italy per gli esempi, da cui Codifico assegna i GTIN nella demo. */
const PREFIX = '8032089';
/** Numero del prossimo GTIN libero nella demo (5 cifre dopo il prefisso). */
const NEXT_ITEM = '00901';

const MARKET_COUNTRY: Record<string, string> = { IT: 'Italia', US: 'Stati Uniti' };

/** I vecchi indirizzi /prodotti/nuovo?tipo=… portano alle sezioni dedicate. */
const LEGACY_TYPES: Record<string, string> = { imballo: '/imballi/nuovo', 'peso-variabile': '/peso-variabile/nuovo' };

/**
 * Nuovo prodotto a peso fisso e bozza da completare, con il percorso guidato e gli stessi
 * componenti degli altri moduli (4). Imballi e prodotti a peso variabile hanno la loro sezione.
 * Da "Altre azioni › Crea variante di prodotto" arriva con ?da={gtin}: i dati del prodotto di
 * partenza sono già inseriti, il GTIN è nuovo. Nella demo il prodotto non si aggiunge all'elenco.
 */
@Component({
  selector: 'app-product-form-page',
  imports: [Icon, PageHeader, ...GUIDED_FORM],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-form-page.html',
  styleUrls: ['../product/product-page.css', '../places/place-page.css', './product-form-page.css'],
})
export class ProductFormPage {
  /** Dalla rotta /prodotti/:gtin/modifica; assente per un prodotto nuovo. */
  gtin = input<string>();
  /** ?da={gtin}: variante di un prodotto esistente. */
  da = input<string>();
  /** ?tipo=…: vecchi indirizzi, reindirizzati alle sezioni Imballi e Peso variabile. */
  tipo = input<string>();

  private store = inject(DemoStore);
  private catalog = inject(CatalogStore);
  private router = inject(Router);
  private toasts = inject(Toasts);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private injector = inject(Injector);

  protected readonly f = PRODUCT_FORM;

  protected brand = signal('');
  protected description = signal('');
  protected content = signal('');
  protected unit = signal<string>('g');
  protected countries = signal<string[]>(['Italia']);
  protected submitted = signal(false);
  private wantsFull = signal(true);

  protected editing = computed(() => !!this.gtin());
  /** Il prodotto di partenza, per una variante. */
  protected origin = computed(() => (this.da() ? this.store.find(this.da()!) : undefined));

  /** Le marche registrate dall'azienda (sezione Marche). */
  protected brands = computed(() => this.catalog.brands().map((b) => b.name));

  protected crumbs = computed<Crumb[]>(() => [
    BREADCRUMB.home,
    BREADCRUMB.products,
    BREADCRUMB.fixed,
    { label: this.editing() ? BREADCRUMB.edit : this.origin() ? 'Nuova variante' : 'Nuovo prodotto' },
  ]);

  /** Il GTIN che verrà assegnato: prefisso, numero libero, cifra di controllo. */
  protected code = computed(() => (this.editing() ? this.gtin()! : PREFIX + NEXT_ITEM + checkDigit(PREFIX + NEXT_ITEM)));

  constructor() {
    afterNextRender(
      () => {
        const legacy = this.tipo() && LEGACY_TYPES[this.tipo()!];
        if (legacy) {
          void this.router.navigateByUrl(legacy, { replaceUrl: true });
          return;
        }
        this.brand.set(this.brands()[0] ?? '');
        const p = this.origin();
        if (this.editing()) {
          // La bozza arriva dall'elenco con i dati già inseriti (history.state).
          const s = (history.state ?? {}) as { description?: string; markets?: string[] };
          this.description.set(s.description ?? '');
          if (s.markets) this.countries.set(s.markets.map((m) => MARKET_COUNTRY[m] ?? m));
        } else if (p) {
          this.description.set(p.description);
          if (this.brands().includes(p.brand)) this.brand.set(p.brand);
          const [value, unit] = p.netContent.split(' ');
          this.content.set(value ?? '');
          if (unit && (PRODUCT_FORM.units as readonly string[]).includes(unit)) this.unit.set(unit);
        }
      },
      { injector: this.injector },
    );
  }

  protected toggleCountry(country: string, on: boolean): void {
    this.countries.update((list) => (on ? [...list, country] : list.filter((c) => c !== country)));
  }

  /* ---- Validazione ---- */

  protected readonly fieldLabels: Record<Field, string> = { description: 'Descrizione', content: 'Contenuto netto' };

  /** Errori per campo; `full` = per finalizzare (per la bozza basta la descrizione). */
  private validate(full: boolean): Partial<Record<Field, string>> {
    const e: Partial<Record<Field, string>> = {};
    if (!this.description().trim()) e.description = 'Scrivi la descrizione con cui il prodotto si riconosce.';
    if (full && !(Number(this.content().replace(',', '.')) > 0)) e.content = 'Indica il contenuto netto, ad esempio 500.';
    return e;
  }

  protected errors = computed(() => (this.submitted() ? this.validate(this.wantsFull()) : {}));
  protected errorItems = computed(() =>
    (Object.entries(this.errors()) as [Field, string][]).map(([field, message]) => ({ field, label: this.fieldLabels[field], message })),
  );

  protected focusField(field: string): void {
    this.host.nativeElement.querySelector<HTMLElement>(`#p-${field}`)?.focus();
  }

  private check(full: boolean): boolean {
    this.wantsFull.set(full);
    this.submitted.set(true);
    if (Object.keys(this.validate(full)).length) {
      afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>('#form-errors')?.focus(), { injector: this.injector });
      return false;
    }
    return true;
  }

  /* ---- Azioni ---- */

  protected primaryLabel = computed(() => (this.editing() ? 'Finalizza' : 'Crea e finalizza'));

  protected submit(): void {
    if (!this.check(true)) return;
    const name = this.description().trim();
    this.toasts.show(
      this.editing()
        ? `«${name}» finalizzato. Nella demo l’elenco non cambia.`
        : `GTIN ${this.code()} assegnato a «${name}». Nella demo il prodotto non si aggiunge all’elenco.`,
    );
    void this.router.navigate(['/prodotti']);
  }

  protected saveDraft(): void {
    if (!this.check(false)) return;
    this.toasts.show('Bozza salvata. Nella demo l’elenco non cambia.');
    void this.router.navigate(['/prodotti']);
  }
}
