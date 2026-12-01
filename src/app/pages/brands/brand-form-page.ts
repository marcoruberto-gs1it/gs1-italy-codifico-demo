import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BRAND_FORM, BREADCRUMB, Crumb } from '../../config';
import { CatalogStore } from '../../core/catalog-store';
import { Icon } from '../../ui/icon';
import { GUIDED_FORM } from '../../ui/form/form-parts';
import { PageHeader } from '../../ui/page-header';
import { Toasts } from '../../ui/toast';

type Field = 'name';

/**
 * Nuova marca e modifica di una marca, con i componenti del percorso guidato (4). Un solo passo:
 * lingua e nome. Una marca che differisce solo per maiuscole e minuscole non è una marca nuova.
 * "Duplica" arriva qui con nome e lingua già inseriti (history.state).
 */
@Component({
  selector: 'app-brand-form-page',
  imports: [Icon, PageHeader, ...GUIDED_FORM],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../catalog/catalog.css'],
  template: `
    <app-page-header
      [section]="editing() ? 'brandEdit' : 'brandNew'"
      [crumbs]="crumbs()"
      [heading]="editing() ? 'Modifica marca ' + (existing()?.name ?? '') : undefined"
    />

    <form class="guided-form form-box" novalidate (submit)="$event.preventDefault(); submit()">
      <app-error-summary [errors]="errorItems()" (pick)="focusField()" />

      <app-form-step legend="Come si chiama la marca">
        <div class="field">
          <label for="b-lang">Lingua <span class="req" aria-hidden="true">*</span></label>
          <p class="field-hint" id="h-lang">La lingua in cui è scritta la marca. Per registrarla in un’altra lingua, duplicala.</p>
          <span class="select">
            <select id="b-lang" aria-describedby="h-lang" (change)="lang.set($any($event.target).value)">
              @for (l of f.langs; track l) {
                <option [value]="l" [selected]="lang() === l">{{ l }}</option>
              }
            </select>
          </span>
        </div>

        <div class="field">
          <label for="b-name">Marca <span class="req" aria-hidden="true">*</span></label>
          <p class="field-hint" id="h-name">{{ f.nameHint }}</p>
          <input
            id="b-name"
            type="text"
            autocomplete="off"
            [attr.aria-describedby]="errors().name ? 'h-name e-name' : 'h-name'"
            [attr.aria-invalid]="!!errors().name"
            [value]="name()"
            (input)="name.set($any($event.target).value)"
          />
          @if (errors().name) {
            <p class="field-error" id="e-name"><app-icon name="alert-circle" [size]="14" [stroke]="2" /> {{ errors().name }}</p>
          }
        </div>
      </app-form-step>

      <app-form-actions
        [cancelLink]="editing() ? ['/marche', id()!] : '/marche'"
        [primaryLabel]="editing() ? 'Salva le modifiche' : 'Registra la marca'"
      />
    </form>
  `,
  styles: `
    .form-box {
      background: #fff;
      border: 1px solid var(--border-soft);
    }
    .guided-form .step {
      border-bottom: 0;
    }
  `,
})
export class BrandFormPage {
  /** Dalla rotta /marche/:id/modifica; assente per una marca nuova. */
  id = input<string>();

  private store = inject(CatalogStore);
  private router = inject(Router);
  private toasts = inject(Toasts);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private injector = inject(Injector);

  protected readonly f = BRAND_FORM;
  protected name = signal('');
  protected lang = signal<string>(BRAND_FORM.langs[0]);
  protected submitted = signal(false);

  protected existing = computed(() => (this.id() ? this.store.brand(this.id()!) : undefined));
  protected editing = computed(() => !!this.id());

  protected crumbs = computed<Crumb[]>(() =>
    this.editing()
      ? [BREADCRUMB.home, BREADCRUMB.products, BREADCRUMB.brands, { label: BREADCRUMB.brandSheet, link: ['/marche', this.id()!] }, { label: BREADCRUMB.edit }]
      : [BREADCRUMB.home, BREADCRUMB.products, BREADCRUMB.brands, { label: 'Nuova marca' }],
  );

  constructor() {
    afterNextRender(
      () => {
        const b = this.existing();
        const s = (history.state ?? {}) as { name?: string; lang?: string };
        if (b) {
          this.name.set(b.name);
          this.lang.set(b.lang);
        } else if (s.name) {
          // Da "Duplica": stesso nome, un'altra lingua da scegliere.
          this.name.set(s.name);
          this.lang.set(BRAND_FORM.langs.find((l) => l !== s.lang) ?? BRAND_FORM.langs[0]);
        }
      },
      { injector: this.injector },
    );
  }

  private validate(): Partial<Record<Field, string>> {
    const name = this.name().trim();
    if (!name) return { name: BRAND_FORM.required };
    const twin = this.store.brandExists(name, this.lang(), this.id());
    return twin ? { name: BRAND_FORM.duplicate(twin.name, this.lang()) } : {};
  }

  protected errors = computed(() => (this.submitted() ? this.validate() : {}));
  protected errorItems = computed(() => (this.errors().name ? [{ field: 'name', label: 'Marca', message: this.errors().name! }] : []));

  protected focusField(): void {
    this.host.nativeElement.querySelector<HTMLElement>('#b-name')?.focus();
  }

  protected submit(): void {
    this.submitted.set(true);
    if (Object.keys(this.validate()).length) {
      afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>('#form-errors')?.focus(), { injector: this.injector });
      return;
    }
    const name = this.name().trim();
    if (this.editing()) {
      this.store.updateBrand(this.id()!, { name, lang: this.lang() });
      this.toasts.show(`Marca «${name}» aggiornata`);
      void this.router.navigate(['/marche', this.id()]);
    } else {
      const b = this.store.addBrand(name, this.lang());
      this.toasts.show(`Marca «${name}» registrata`);
      void this.router.navigate(['/marche', b.id]);
    }
  }
}
