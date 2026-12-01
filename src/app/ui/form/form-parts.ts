import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon, IconName } from '../icon';

/*
 * 4 Componenti del percorso guidato di creazione e modifica, gli stessi in tutte le sezioni:
 * passo numerato, schede per scegliere il tipo, riepilogo degli errori, barra delle azioni.
 * Gli stili sono in guided-form.css (globale, limitato a .guided-form): il modulo che li usa è un
 * <form class="guided-form">.
 */

/** Un passo del percorso: fieldset con il numero e la domanda come legenda (senza numero se è l'unico passo). */
@Component({
  selector: 'app-form-step',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: block' },
  template: `
    <fieldset class="step" [attr.aria-invalid]="invalid() || null">
      <legend>
        @if (n()) {
          <span class="step-n" aria-hidden="true">{{ n() }}</span>
        }
        {{ legend() }}
      </legend>
      <ng-content />
    </fieldset>
  `,
})
export class FormStep {
  n = input<number>();
  legend = input.required<string>();
  invalid = input(false);
}

export interface ChoiceOption {
  value: string;
  icon: IconName;
  title: string;
  text: string;
  examples?: readonly string[];
}

/**
 * Scelta del tipo con schede: radio nativi (frecce, spazio e lettori di schermo funzionano da
 * soli), icona, nome, spiegazione ed esempi. Dopo la scelta compaiono solo i campi di quel tipo.
 */
@Component({
  selector: 'app-choice-cards',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { style: 'display: block' },
  template: `
    <div class="type-grid" [style.--cols]="columns()">
      @for (o of options(); track o.value) {
        <label class="type-card" [class.on]="value() === o.value">
          <input type="radio" [name]="name()" [value]="o.value" [checked]="value() === o.value" (change)="changed.emit(o.value)" />
          <app-icon [name]="o.icon" [size]="24" [stroke]="1.7" />
          <strong>{{ o.title }}</strong>
          <span>{{ o.text }}</span>
          @if (o.examples?.length) {
            <span class="ex">Per esempio: {{ o.examples!.join(', ') }}</span>
          }
        </label>
      }
    </div>
  `,
})
export class ChoiceCards {
  /** Nome del gruppo di radio: lo stesso nome in più gruppi fa una sola scelta. */
  name = input.required<string>();
  options = input.required<readonly ChoiceOption[]>();
  value = input<string | null>(null);
  columns = input(2);
  changed = output<string>();
}

export interface FormError {
  field: string;
  label: string;
  message: string;
}

/** Riepilogo degli errori in cima al modulo: riceve il focus dopo l'invio, link a ogni campo. */
@Component({
  selector: 'app-error-summary',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (errors().length) {
      <div class="error-summary" id="form-errors" tabindex="-1" role="alert" aria-labelledby="err-title">
        <h2 id="err-title">Controlla {{ errors().length === 1 ? 'questo campo' : 'questi ' + errors().length + ' campi' }}</h2>
        <ul>
          @for (e of errors(); track e.field) {
            <li>
              <a href="#" (click)="$event.preventDefault(); pick.emit(e.field)">{{ e.label }}: {{ e.message }}</a>
            </li>
          }
        </ul>
      </div>
    }
  `,
})
export class ErrorSummary {
  errors = input.required<FormError[]>();
  /** Il campo scelto dal riepilogo: la pagina ci porta il focus. */
  pick = output<string>();
}

/** Barra delle azioni: Annulla, la bozza (se c'è) e una sola azione principale. */
@Component({
  selector: 'app-form-actions',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="actions">
      <a class="btn-text" [routerLink]="cancelLink()">Annulla</a>
      @if (draftLabel(); as label) {
        <button type="button" class="btn btn-secondary" (click)="draft.emit()">{{ label }}</button>
      }
      <button type="submit" class="btn btn-primary">{{ primaryLabel() }}</button>
    </div>
  `,
})
export class FormActions {
  cancelLink = input.required<string | string[]>();
  /** Assente: niente bozza (es. una richiesta da inviare). */
  draftLabel = input<string>();
  primaryLabel = input.required<string>();
  draft = output<void>();
}

export const GUIDED_FORM = [FormStep, ChoiceCards, ErrorSummary, FormActions] as const;
