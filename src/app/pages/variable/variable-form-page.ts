import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BREADCRUMB, Crumb, VARIABLE_FORM } from '../../config';
import { VariableCodeType } from '../../core/catalog-data';
import { CatalogStore } from '../../core/catalog-store';
import { Icon } from '../../ui/icon';
import { GUIDED_FORM } from '../../ui/form/form-parts';
import { PageHeader } from '../../ui/page-header';
import { Toasts } from '../../ui/toast';

type Field = 'type' | 'name' | 'category';

/**
 * Nuovo prodotto a peso variabile, con il percorso guidato (4): prima le regole d'uso, poi il tipo
 * di codice (con il prezzo o con il peso), la descrizione e il codice, che assegna GS1 Italy dopo
 * la verifica. È una richiesta: niente bozza.
 */
@Component({
  selector: 'app-variable-form-page',
  imports: [Icon, PageHeader, ...GUIDED_FORM],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['../catalog/catalog.css', '../catalog/form.css'],
  template: `
    <app-page-header section="variableNew" [crumbs]="crumbs" />

    <form class="guided-form form-box" novalidate (submit)="$event.preventDefault(); submit()">
      <section class="rules" aria-labelledby="rules-title">
        <app-icon name="info" [size]="20" [stroke]="1.9" />
        <div>
          <h2 id="rules-title">{{ f.rulesTitle }}</h2>
          <ul>
            @for (r of f.rules; track r) {
              <li>{{ r }}</li>
            }
          </ul>
          <p>
            {{ f.casesNote }}
            <button type="button" (click)="recommendation()">{{ f.casesLink }}</button>
          </p>
        </div>
      </section>

      <app-error-summary [errors]="errorItems()" (pick)="focusField($event)" />

      <app-form-step [n]="1" legend="Che tipo di codice ti serve?" [invalid]="!!errors().type">
        <app-choice-cards name="code-type" [options]="f.codeTypes" [value]="codeType()" (changed)="codeType.set($any($event))" />
        @if (errors().type) {
          <p class="field-error"><app-icon name="alert-circle" [size]="14" [stroke]="2" /> {{ errors().type }}</p>
        }
      </app-form-step>

      @if (codeType()) {
        <app-form-step [n]="2" legend="Descrivi il prodotto">
          <div class="field">
            <label for="v-name">Nome del prodotto <span class="req" aria-hidden="true">*</span></label>
            <p class="field-hint" id="h-name">Come lo trova il cliente sullo scaffale, per esempio «Bocconcini di manzo».</p>
            <input
              id="v-name"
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
          <div class="field">
            <label for="v-category">Categoria <span class="req" aria-hidden="true">*</span></label>
            <span class="select">
              <select
                id="v-category"
                [attr.aria-invalid]="!!errors().category"
                [attr.aria-describedby]="errors().category ? 'e-category' : null"
                (change)="category.set($any($event.target).value)"
              >
                <option value="" [selected]="!category()">Scegli una categoria</option>
                @for (c of f.categories; track c) {
                  <option [value]="c" [selected]="category() === c">{{ c }}</option>
                }
              </select>
            </span>
            @if (errors().category) {
              <p class="field-error" id="e-category"><app-icon name="alert-circle" [size]="14" [stroke]="2" /> {{ errors().category }}</p>
            }
          </div>
          <div class="field">
            <label for="v-brand">Marca</label>
            <span class="select">
              <select id="v-brand" (change)="brand.set($any($event.target).value)">
                <option value="" [selected]="!brand()">{{ f.noBrand }}</option>
                @for (b of brands(); track b) {
                  <option [value]="b" [selected]="brand() === b">{{ b }}</option>
                }
              </select>
            </span>
          </div>
          <div class="field-row two">
            <div class="field">
              <label for="v-pack">Tipo di confezione</label>
              <span class="select">
                <select id="v-pack" (change)="pack.set($any($event.target).value)">
                  @for (p of f.packs; track p) {
                    <option [value]="p" [selected]="pack() === p">{{ p }}</option>
                  }
                </select>
              </span>
            </div>
            <div class="field">
              <label for="v-qty">Quantità indicativa <span class="opt">(facoltativa)</span></label>
              <input id="v-qty" type="text" placeholder="300 g" [value]="quantity()" (input)="quantity.set($any($event.target).value)" />
            </div>
          </div>
        </app-form-step>

        <app-form-step [n]="3" legend="Codice">
          <div class="code-box">
            <span class="code-label">Codice assegnato da GS1 Italy</span>
            <span class="hint">
              Dopo l’invio GS1 Italy verifica la richiesta e assegna la chiave GS1. Intanto la trovi nell’elenco con lo stato «In
              verifica».
            </span>
          </div>
        </app-form-step>
      }

      <app-form-actions cancelLink="/peso-variabile" primaryLabel="Invia la richiesta" />
    </form>
  `,
})
export class VariableFormPage {
  private store = inject(CatalogStore);
  private router = inject(Router);
  private toasts = inject(Toasts);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private injector = inject(Injector);

  protected readonly f = VARIABLE_FORM;
  protected readonly crumbs: Crumb[] = [BREADCRUMB.home, BREADCRUMB.products, BREADCRUMB.variable, { label: 'Nuovo prodotto' }];

  protected codeType = signal<VariableCodeType | null>(null);
  protected name = signal('');
  protected category = signal('');
  protected brand = signal('');
  protected pack = signal<string>(VARIABLE_FORM.packs[0]);
  protected quantity = signal('');
  protected submitted = signal(false);

  /** Le marche dell'azienda, in italiano. */
  protected brands = computed(() => this.store.brands().filter((b) => b.lang === 'Italiano').map((b) => b.name));

  private readonly labels: Record<Field, string> = { type: 'Tipo di codice', name: 'Nome del prodotto', category: 'Categoria' };

  private validate(): Partial<Record<Field, string>> {
    if (!this.codeType()) return { type: 'Scegli che tipo di codice ti serve.' };
    const e: Partial<Record<Field, string>> = {};
    if (!this.name().trim()) e.name = 'Scrivi il nome del prodotto.';
    if (!this.category()) e.category = 'Scegli la categoria: serve a GS1 Italy per assegnare il codice giusto.';
    return e;
  }

  protected errors = computed(() => (this.submitted() ? this.validate() : {}));
  protected errorItems = computed(() =>
    (Object.entries(this.errors()) as [Field, string][]).map(([field, message]) => ({ field, label: this.labels[field], message })),
  );

  protected focusField(field: string): void {
    const sel = field === 'type' ? 'input[name="code-type"]' : `#v-${field}`;
    this.host.nativeElement.querySelector<HTMLElement>(sel)?.focus();
  }

  protected recommendation(): void {
    this.toasts.show('La raccomandazione per gli imballi a peso variabile non è inclusa nella demo', 'info');
  }

  protected submit(): void {
    this.submitted.set(true);
    if (Object.keys(this.validate()).length) {
      afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>('#form-errors')?.focus(), { injector: this.injector });
      return;
    }
    const v = this.store.addVariable({
      codeType: this.codeType()!,
      name: this.name().trim(),
      category: this.category(),
      brand: this.brand() || null,
      pack: this.pack(),
      quantity: this.quantity().trim(),
    });
    this.toasts.show(`Richiesta inviata a GS1 Italy per «${v.name}»: la segui nell’elenco, con lo stato In verifica`);
    void this.router.navigate(['/peso-variabile', v.id]);
  }
}
