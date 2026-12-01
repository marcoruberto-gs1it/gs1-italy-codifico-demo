import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BREADCRUMB, Crumb, PRODUCT_FORM, ProductKind } from '../../config';
import { DemoStore } from '../../core/demo-store';
import { checkDigit } from '../../core/gs1';
import { Icon } from '../../ui/icon';
import { GUIDED_FORM } from '../../ui/form/form-parts';
import { PageHeader } from '../../ui/page-header';
import { Toasts } from '../../ui/toast';

type Field = 'kind' | 'description' | 'content' | 'contained' | 'quantity' | 'category';

/** Prefisso GS1 Italy per gli esempi, da cui Codifico assegna i GTIN nella demo. */
const PREFIX = '8032089';
/** Numero del prossimo GTIN libero nella demo (5 cifre dopo il prefisso). */
const NEXT_ITEM = '00901';

const MARKET_COUNTRY: Record<string, string> = { IT: 'Italia', US: 'Stati Uniti' };

/**
 * 4 Nuovo prodotto e bozza da completare, con il percorso guidato dei GLN e gli stessi componenti
 * (ui/form): prima si sceglie cosa codificare (peso fisso, imballo, peso variabile), poi
 * compaiono solo i campi di quel tipo; il codice lo assegna Codifico (o GS1 Italy per il peso
 * variabile); una sola azione principale. Nella demo il prodotto non si aggiunge all'elenco.
 */
@Component({
  selector: 'app-product-form-page',
  imports: [NgTemplateOutlet, Icon, PageHeader, ...GUIDED_FORM],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './product-form-page.html',
  styleUrls: ['../product/product-page.css', '../places/place-page.css', './product-form-page.css'],
})
export class ProductFormPage {
  /** Dalla rotta /prodotti/:gtin/modifica; assente per un prodotto nuovo. */
  gtin = input<string>();
  /** ?tipo=peso-fisso|imballo|peso-variabile: arriva con il tipo già scelto. */
  tipo = input<string>();

  private store = inject(DemoStore);
  private router = inject(Router);
  private toasts = inject(Toasts);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private injector = inject(Injector);

  protected readonly f = PRODUCT_FORM;
  protected readonly kinds = PRODUCT_FORM.kinds;

  protected kind = signal<ProductKind | null>(null);
  protected brand = signal<string>(PRODUCT_FORM.brands[0]);
  protected description = signal('');
  protected content = signal('');
  protected unit = signal<string>('g');
  protected countries = signal<string[]>(['Italia']);
  protected contained = signal('');
  protected quantity = signal('');
  protected packType = signal<string>(PRODUCT_FORM.packTypes[0]);
  protected category = signal('');
  protected notes = signal('');
  protected submitted = signal(false);
  private wantsFull = signal(true);

  protected editing = computed(() => !!this.gtin());
  protected kindInfo = computed(() => this.kinds.find((k) => k.value === this.kind()) ?? null);

  /** Breadcrumb (2.8). */
  protected crumbs = computed<Crumb[]>(() =>
    this.editing()
      ? [BREADCRUMB.home, BREADCRUMB.products, BREADCRUMB.fixed, { label: BREADCRUMB.edit }]
      : [BREADCRUMB.home, BREADCRUMB.products, { label: 'Nuovo prodotto' }],
  );

  /** Prodotti finalizzati che un imballo può contenere. */
  protected containable = computed(() => this.store.products.filter((p) => p.status === 'Finalizzato'));

  /**
   * Il codice che verrà assegnato. Peso fisso: prefisso, numero libero, cifra di controllo.
   * Imballo: GTIN-14 con l'indicatore successivo a quelli già usati per quel prodotto.
   */
  protected code = computed(() => {
    if (this.editing()) return this.gtin()!;
    if (this.kind() === 'fixed') return PREFIX + NEXT_ITEM + checkDigit(PREFIX + NEXT_ITEM);
    if (this.kind() === 'case') {
      const p = this.store.find(this.contained());
      if (!p) return null;
      const indicator = Math.min(p.packs.length + 1, 8);
      const base = indicator + p.gtin.slice(0, 12);
      return base + checkDigit(base);
    }
    return null;
  });

  constructor() {
    afterNextRender(
      () => {
        if (this.editing()) {
          // La bozza arriva dall'elenco con i dati già inseriti (history.state).
          const s = (history.state ?? {}) as { description?: string; markets?: string[] };
          this.kind.set('fixed');
          this.description.set(s.description ?? '');
          if (s.markets) this.countries.set(s.markets.map((m) => MARKET_COUNTRY[m] ?? m));
        } else {
          const k = this.kinds.find((x) => x.param === this.tipo());
          if (k) this.kind.set(k.value);
        }
      },
      { injector: this.injector },
    );
  }

  protected chooseKind(value: string): void {
    this.kind.set(value as ProductKind);
    this.submitted.set(false);
  }

  protected toggleCountry(country: string, on: boolean): void {
    this.countries.update((list) => (on ? [...list, country] : list.filter((c) => c !== country)));
  }

  /* ---- Validazione ---- */

  protected readonly fieldLabels: Record<Field, string> = {
    kind: 'Tipo',
    description: 'Descrizione',
    content: 'Contenuto netto',
    contained: 'Prodotto contenuto',
    quantity: 'Quantità',
    category: 'Categoria',
  };

  /** Errori per campo; `full` = per finalizzare o inviare (per la bozza basta la descrizione). */
  private validate(full: boolean): Partial<Record<Field, string>> {
    const k = this.kind();
    if (!k) return { kind: 'Scegli cosa vuoi codificare.' };
    const e: Partial<Record<Field, string>> = {};
    // Stesso ordine dei campi nella pagina.
    if (k === 'case' && full && !this.contained()) e.contained = 'Scegli il prodotto che l’imballo contiene.';
    if (k === 'case' && full && !(Number.isInteger(Number(this.quantity())) && Number(this.quantity()) > 1))
      e.quantity = 'Indica quante unità contiene, almeno 2.';
    if (k === 'variable' && !this.category()) e.category = 'Scegli la categoria del prodotto.';
    if (!this.description().trim()) e.description = 'Scrivi la descrizione con cui il prodotto si riconosce.';
    if (k === 'fixed' && full && !(Number(this.content().replace(',', '.')) > 0))
      e.content = 'Indica il contenuto netto, ad esempio 500.';
    return e;
  }

  protected errors = computed(() => (this.submitted() ? this.validate(this.wantsFull()) : {}));
  protected errorItems = computed(() =>
    (Object.entries(this.errors()) as [Field, string][]).map(([field, message]) => ({ field, label: this.fieldLabels[field], message })),
  );

  protected focusField(field: string): void {
    const el = this.host.nativeElement.querySelector<HTMLElement>(field === 'kind' ? 'input[name="product-kind"]' : `#p-${field}`);
    el?.focus();
  }

  private check(full: boolean): boolean {
    this.wantsFull.set(full);
    this.submitted.set(true);
    if (Object.keys(this.validate(full)).length) {
      afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>('#form-errors')?.focus(), {
        injector: this.injector,
      });
      return false;
    }
    return true;
  }

  /* ---- Azioni ---- */

  protected primaryLabel = computed(() =>
    this.editing() ? 'Finalizza' : this.kind() === 'variable' ? 'Invia la richiesta' : 'Crea e finalizza',
  );

  /** La bozza non c'è per il peso variabile: è una richiesta a GS1 Italy. */
  protected draftLabel = computed(() => (this.kind() === 'variable' ? undefined : 'Salva come bozza'));

  protected submit(): void {
    if (!this.check(true)) return;
    const name = this.description().trim();
    if (this.kind() === 'variable') {
      this.toasts.show(`Richiesta inviata a GS1 Italy per «${name}»: la segui in Richieste in corso`);
      void this.router.navigate(['/dashboard']);
      return;
    }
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
