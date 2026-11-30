import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, signal } from '@angular/core';
import { GLOSSARY, TermId } from '../config';
import { Icon } from './icon';

let nextId = 0;

/**
 * Icona "i" con la spiegazione breve di una sigla (GLN, GTIN, GS1 Digital Link, link type, fonte
 * dati...). È l'unico tooltip informativo dell'interfaccia: i testi stanno nel glossario di
 * config.ts, così si cambiano in un punto solo.
 *
 * - Mouse: compare al passaggio e resta se ci si passa sopra.
 * - Tastiera: compare al focus; Esc lo chiude (WCAG 1.4.13); il testo è legato al pulsante con
 *   aria-describedby, quindi gli screen reader lo leggono.
 * - Touch: un tocco apre e chiude; un tocco fuori lo chiude.
 */
@Component({
  selector: 'app-info',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.below]': "place() === 'below'",
    '[class.end]': "align() === 'end'",
    '[class.start]': "align() === 'start'",
    '(mouseenter)': 'hover.set(true); dismissed.set(false)',
    '(mouseleave)': 'hover.set(false)',
    '(keydown.escape)': 'dismiss()',
    '(document:pointerdown)': 'onOutside($event)',
  },
  styles: `
    :host {
      position: relative;
      display: inline-flex;
      align-items: center;
      vertical-align: middle;
      font-weight: 400;
      text-transform: none;
      letter-spacing: normal;
    }
    button {
      display: inline-grid;
      place-items: center;
      width: 24px;
      height: 24px;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: none;
      color: var(--gs1-link);
      cursor: help;
    }
    button:hover,
    button[aria-pressed='true'] {
      background: #eef3f9;
    }
    .tip {
      position: absolute;
      left: 50%;
      bottom: calc(100% + 8px);
      z-index: 30;
      width: max-content;
      max-width: 280px;
      padding: 9px 12px;
      background: var(--gs1-blue);
      color: #fff;
      font-size: 12.5px;
      font-weight: 400;
      line-height: 1.45;
      text-align: left;
      white-space: normal;
      transform: translateX(-50%);
      box-shadow: 0 6px 18px rgb(0 20 50 / 0.2);
    }
    .tip[hidden] {
      display: none;
    }
    .tip strong {
      display: block;
      margin-bottom: 2px;
      font-weight: 700;
    }
    .tip ul {
      margin: 4px 0 0;
      padding-left: 16px;
    }
    .tip li + li {
      margin-top: 3px;
    }
    .tip::after {
      content: '';
      position: absolute;
      top: 100%;
      left: 50%;
      border: 6px solid transparent;
      border-top-color: var(--gs1-blue);
      transform: translateX(-50%);
    }
    :host(.below) .tip {
      top: calc(100% + 8px);
      bottom: auto;
    }
    :host(.below) .tip::after {
      top: auto;
      bottom: 100%;
      border-top-color: transparent;
      border-bottom-color: var(--gs1-blue);
    }
    :host(.end) .tip {
      left: auto;
      right: -6px;
      transform: none;
    }
    :host(.end) .tip::after {
      left: auto;
      right: 12px;
      transform: none;
    }
    :host(.start) .tip {
      left: -6px;
      transform: none;
    }
    :host(.start) .tip::after {
      left: 12px;
      transform: none;
    }
  `,
  template: `
    <button
      type="button"
      [attr.aria-label]="entry().question"
      [attr.aria-describedby]="id"
      [attr.aria-pressed]="pinned()"
      (click)="toggle()"
      (focus)="focused.set(true); dismissed.set(false)"
      (blur)="focused.set(false)"
    >
      <app-icon name="info" [size]="size()" [stroke]="2" />
    </button>
    <span class="tip" role="tooltip" [id]="id" [hidden]="!open()">
      <strong>{{ entry().term }}</strong>
      {{ entry().text }}
      @if (entry().lines; as lines) {
        <ul>
          @for (l of lines; track l) {
            <li>{{ l }}</li>
          }
        </ul>
      }
    </span>
  `,
})
export class InfoTip {
  /** La voce del glossario (config.ts). */
  term = input.required<TermId>();
  /** Dove si apre: sopra (predefinito) o sotto, per gli elementi vicini al menu. */
  place = input<'above' | 'below'>('above');
  /** Allineamento: al centro, oppure verso destra o sinistra vicino ai bordi della pagina. */
  align = input<'center' | 'start' | 'end'>('center');
  size = input(15);

  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly id = `info-tip-${++nextId}`;
  protected entry = computed(() => GLOSSARY[this.term()]);

  protected hover = signal(false);
  protected focused = signal(false);
  /** Aperto con un clic o un tocco: resta finché non si tocca di nuovo o fuori. */
  protected pinned = signal(false);
  /** Chiuso con Esc o con un tocco: resta chiuso finché il puntatore o il focus non tornano. */
  protected dismissed = signal(false);

  protected open = computed(() => !this.dismissed() && (this.hover() || this.focused() || this.pinned()));

  /** Un clic (o un tocco) fissa il tooltip aperto; il successivo lo chiude. */
  protected toggle(): void {
    if (this.pinned()) {
      this.pinned.set(false);
      this.dismissed.set(true);
    } else {
      this.pinned.set(true);
      this.dismissed.set(false);
    }
  }

  protected dismiss(): void {
    this.pinned.set(false);
    this.dismissed.set(true);
  }

  protected onOutside(event: PointerEvent): void {
    if (this.pinned() && !this.host.nativeElement.contains(event.target as Node)) this.pinned.set(false);
  }
}
