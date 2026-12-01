import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BREADCRUMB, CASE_FORM, Crumb } from '../../config';
import { CaseContent, CaseKind, CaseRecord } from '../../core/catalog-data';
import { CatalogStore } from '../../core/catalog-store';
import { DemoStore } from '../../core/demo-store';
import { checkDigit } from '../../core/gs1';
import { Icon } from '../../ui/icon';
import { GUIDED_FORM } from '../../ui/form/form-parts';
import { PageHeader } from '../../ui/page-header';
import { Toasts } from '../../ui/toast';

type Field = 'kind' | 'product' | 'mixed';

interface Row {
  gtin: string;
  quantity: number;
}

const COUNTRY_CODE: Record<string, string> = { Italia: 'IT', Francia: 'FR', Germania: 'DE', Spagna: 'ES', 'Stati Uniti': 'US' };

/**
 * Nuovo imballo e imballo in bozza, con il percorso guidato (4): prima il tipo (omogeneo o misto),
 * poi il contenuto di quel tipo, peso e dimensioni facoltativi, infine il codice che Codifico
 * assegna. Da "Altre azioni › Crea imballo" della scheda prodotto arriva con ?contenuto={gtin}.
 */
@Component({
  selector: 'app-case-form-page',
  imports: [Icon, PageHeader, ...GUIDED_FORM],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './case-form-page.html',
  styleUrls: ['../catalog/catalog.css', '../catalog/form.css'],
})
export class CaseFormPage {
  /** Dalla rotta /imballi/:gtin/modifica; assente per un imballo nuovo. */
  gtin = input<string>();
  /** ?contenuto={gtin}: imballo omogeneo di quel prodotto. */
  contenuto = input<string>();

  private store = inject(CatalogStore);
  private demo = inject(DemoStore);
  private router = inject(Router);
  private toasts = inject(Toasts);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private injector = inject(Injector);

  protected readonly f = CASE_FORM;

  protected kind = signal<CaseKind | null>(null);
  protected product = signal('');
  protected quantity = signal(6);
  protected rows = signal<Row[]>([
    { gtin: '', quantity: 1 },
    { gtin: '', quantity: 1 },
  ]);
  protected netWeight = signal('');
  protected grossWeight = signal('');
  protected weightUnit = signal<string>('kg');
  protected depth = signal('');
  protected width = signal('');
  protected height = signal('');
  protected sizeUnit = signal<string>('cm');
  protected countries = signal<string[]>(['Italia']);
  protected submitted = signal(false);
  private wantsFull = signal(true);

  protected existing = computed(() => (this.gtin() ? this.store.caseOf(this.gtin()!) : undefined));
  protected editing = computed(() => !!this.gtin());

  /** I prodotti che un imballo può contenere: quelli finalizzati. */
  protected products = computed(() => this.demo.products.filter((p) => p.status === 'Finalizzato'));

  protected crumbs = computed<Crumb[]>(() =>
    this.editing()
      ? [BREADCRUMB.home, BREADCRUMB.products, BREADCRUMB.cases, { label: BREADCRUMB.caseSheet, link: ['/imballi', this.gtin()!] }, { label: BREADCRUMB.edit }]
      : [BREADCRUMB.home, BREADCRUMB.products, BREADCRUMB.cases, { label: 'Nuovo imballo' }],
  );

  /**
   * Il codice che verrà assegnato. Omogeneo: GTIN-14 con il primo indicatore libero per quel
   * prodotto. Misto: GTIN-13 dal prefisso dell'azienda.
   */
  protected code = computed(() => {
    if (this.editing()) return this.gtin()!;
    if (this.kind() === 'misto') return this.store.nextMixedGtin();
    if (this.kind() === 'omogeneo' && this.product()) {
      const base12 = this.product().slice(0, 12);
      const used = new Set(this.store.cases().map((c) => c.gtin));
      for (let i = 1; i <= 8; i++) {
        const body = `${i}${base12}`;
        const gtin = body + checkDigit(body);
        if (!used.has(gtin)) return gtin;
      }
    }
    return null;
  });

  constructor() {
    afterNextRender(
      () => {
        const c = this.existing();
        if (c) {
          this.kind.set(c.kind);
          if (c.kind === 'omogeneo') {
            this.product.set(c.contents[0].gtin);
            this.quantity.set(c.contents[0].quantity);
          } else {
            this.rows.set(c.contents.map((x) => ({ gtin: x.gtin, quantity: x.quantity })));
          }
          const names = Object.fromEntries(Object.entries(COUNTRY_CODE).map(([k, v]) => [v, k]));
          this.countries.set(c.markets.map((m) => names[m] ?? m));
        } else if (this.contenuto() && this.demo.has(this.contenuto()!)) {
          this.kind.set('omogeneo');
          this.product.set(this.contenuto()!);
        }
      },
      { injector: this.injector },
    );
  }

  protected chooseKind(value: string): void {
    this.kind.set(value as CaseKind);
    this.submitted.set(false);
  }

  /* ---- Contenuto ---- */

  protected step(delta: number): void {
    this.quantity.update((q) => Math.max(1, q + delta));
  }

  protected setRow(i: number, patch: Partial<Row>): void {
    this.rows.update((rows) => rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  }

  protected stepRow(i: number, delta: number): void {
    this.rows.update((rows) => rows.map((r, j) => (j === i ? { ...r, quantity: Math.max(1, r.quantity + delta) } : r)));
  }

  protected addRow(): void {
    this.rows.update((rows) => [...rows, { gtin: '', quantity: 1 }]);
    afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>(`#c-row-${this.rows().length - 1}`)?.focus(), {
      injector: this.injector,
    });
  }

  protected removeRow(i: number): void {
    this.rows.update((rows) => rows.filter((_, j) => j !== i));
  }

  protected toggleCountry(country: string, on: boolean): void {
    this.countries.update((list) => (on ? [...list, country] : list.filter((c) => c !== country)));
  }

  protected description(gtin: string): string {
    return this.demo.find(gtin)?.description ?? gtin;
  }

  /* ---- Validazione ---- */

  private readonly labels: Record<Field, string> = { kind: 'Tipo', product: 'Prodotto contenuto', mixed: 'Prodotti contenuti' };

  /** Errori per campo; `full` = per finalizzare (per la bozza basta il tipo). */
  private validate(full: boolean): Partial<Record<Field, string>> {
    const k = this.kind();
    if (!k) return { kind: 'Scegli che tipo di imballo devi creare.' };
    if (!full) return {};
    if (k === 'omogeneo' && !this.product()) return { product: 'Scegli il prodotto che l’imballo contiene.' };
    if (k === 'misto') {
      const chosen = this.rows().filter((r) => r.gtin);
      if (chosen.length < 2) return { mixed: 'Un imballo misto contiene almeno due prodotti diversi.' };
      if (new Set(chosen.map((r) => r.gtin)).size !== chosen.length)
        return { mixed: 'Ogni prodotto compare una volta sola: aumenta la quantità invece di ripeterlo.' };
    }
    return {};
  }

  protected errors = computed(() => (this.submitted() ? this.validate(this.wantsFull()) : {}));
  protected errorItems = computed(() =>
    (Object.entries(this.errors()) as [Field, string][]).map(([field, message]) => ({ field, label: this.labels[field], message })),
  );

  protected focusField(field: string): void {
    const sel = field === 'kind' ? 'input[name="case-kind"]' : field === 'product' ? '#c-product' : '#c-row-0';
    this.host.nativeElement.querySelector<HTMLElement>(sel)?.focus();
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

  private record(status: CaseRecord['status']): CaseRecord {
    const contents: CaseContent[] =
      this.kind() === 'omogeneo'
        ? this.product()
          ? [{ gtin: this.product(), description: this.description(this.product()), quantity: this.quantity() }]
          : []
        : this.rows()
            .filter((r) => r.gtin)
            .map((r) => ({ gtin: r.gtin, description: this.description(r.gtin), quantity: r.quantity }));
    const size = [this.depth(), this.width(), this.height()].every((x) => x.trim())
      ? `${this.depth()} × ${this.width()} × ${this.height()} ${this.sizeUnit()}`
      : undefined;
    return {
      gtin: this.code() ?? this.store.nextMixedGtin(),
      kind: this.kind()!,
      status,
      contents,
      modified: new Date().toISOString().slice(0, 10),
      markets: this.countries().map((c) => COUNTRY_CODE[c] ?? c),
      netWeight: this.netWeight().trim() ? `${this.netWeight()} ${this.weightUnit()}` : undefined,
      grossWeight: this.grossWeight().trim() ? `${this.grossWeight()} ${this.weightUnit()}` : undefined,
      dimensions: size,
    };
  }

  protected submit(): void {
    if (!this.check(true)) return;
    const r = this.record('Finalizzato');
    this.store.saveCase(r);
    this.toasts.show(`Imballo ${r.gtin} finalizzato: il barcode è pronto da stampare`);
    void this.router.navigate(['/imballi', r.gtin]);
  }

  protected saveDraft(): void {
    if (!this.check(false)) return;
    const r = this.record('Bozza');
    this.store.saveCase(r);
    this.toasts.show(`Bozza salvata: imballo ${r.gtin}`);
    void this.router.navigate(['/imballi', r.gtin]);
  }
}
