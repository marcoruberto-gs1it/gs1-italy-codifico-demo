import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { MANUALS, ManualId, TUTORIAL_ACCESS } from '../config';
import { Icon } from './icon';
import { Toasts } from './toast';

/**
 * Link alla guida breve di una sezione (2.5, 2.6), con l'icona del libro. Le guide sono in
 * config.ts (MANUALS): se la guida c'è si apre (o si scarica, se è un PDF), altrimenti un avviso
 * dice che è in preparazione.
 */
@Component({
  selector: 'app-manual-link',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: inline-flex;
    }
    a,
    button {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 0;
      border: 0;
      background: none;
      color: var(--gs1-link);
      font: inherit;
      font-size: 14px;
      font-weight: 600;
      text-align: left;
      text-decoration: underline;
      text-underline-offset: 3px;
      cursor: pointer;
    }
    a:hover,
    button:hover {
      color: var(--gs1-blue);
    }
  `,
  template: `
    @if (manual().href; as href) {
      <a [href]="href" [attr.download]="manual().download ?? null">
        <app-icon name="book" [size]="16" [stroke]="2" />
        {{ manual().title }}<span class="visually-hidden"> (PDF)</span>
      </a>
    } @else {
      <button type="button" (click)="soon()">
        <app-icon name="book" [size]="16" [stroke]="2" />
        {{ manual().title }}
      </button>
    }
  `,
})
export class ManualLink {
  /** La guida, da MANUALS in config.ts. */
  id = input.required<ManualId>();

  private toasts = inject(Toasts);
  protected manual = computed(() => MANUALS[this.id()]);

  protected soon(): void {
    this.toasts.show(TUTORIAL_ACCESS.manualSoon, 'info');
  }
}
