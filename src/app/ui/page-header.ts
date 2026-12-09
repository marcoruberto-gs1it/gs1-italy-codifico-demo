import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BREADCRUMB, Crumb, ManualId, SECTION_HEADERS, SectionId } from '../config';
import { ManualLink } from './manual-link';

/**
 * Intestazione standard di ogni sezione e di ogni scheda (2.7): breadcrumb (2.8), titolo, sotto un
 * testo che spiega la sezione e il link al suo manuale. Titolo, testo e manuale vengono da config.ts
 * (SECTION_HEADERS); la pagina può cambiarli con `heading`, `description` e `manual`.
 *
 * Contenuti proiettati, tutti facoltativi:
 * - `[titleExtra]`: accanto al titolo (tooltip "i", etichetta Bozza);
 * - `[subtitle]`: riga sotto il titolo (es. la descrizione del prodotto);
 * - `[descExtra]`: in coda al testo (es. "Cosa sono e a cosa servono?");
 * - `[actions]`: i pulsanti a destra.
 */
@Component({
  selector: 'app-page-header',
  imports: [RouterLink, ManualLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: block;
      padding: 18px 0 20px;
    }
    .crumbs ol {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 6px;
      margin: 0 0 10px;
      padding: 0;
      list-style: none;
      color: var(--muted);
      font-size: 13px;
    }
    .crumbs li {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .crumbs a {
      color: var(--gs1-link);
      text-decoration: none;
    }
    .crumbs a:hover {
      color: var(--gs1-blue);
      text-decoration: underline;
    }
    .crumbs [aria-current] {
      color: var(--text-strong);
      font-weight: 500;
    }
    .head {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 16px 28px;
    }
    .identity {
      flex: 1 1 520px;
      min-width: 0;
    }
    h1 {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 10px;
      margin: 0;
      color: var(--gs1-blue);
      font-size: 38px;
      font-weight: 400;
      line-height: 1.2;
      letter-spacing: -0.01em;
    }
    .desc {
      max-width: 860px;
      margin: 10px 0 0;
      color: var(--text);
      font-size: 15px;
      line-height: 1.55;
    }
    .manual {
      margin: 8px 0 0;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    .actions:empty {
      display: none;
    }
    @media (max-width: 900px) {
      h1 {
        font-size: 28px;
      }
    }
  `,
  template: `
    @if (crumbs().length) {
      <nav class="crumbs" [attr.aria-label]="bc.ariaLabel">
        <ol>
          @for (c of crumbs(); track $index; let last = $last) {
            <li>
              @if (last || !c.link) {
                <span [attr.aria-current]="last ? 'page' : null">{{ c.label }}</span>
              } @else {
                <a [routerLink]="c.link">{{ c.label }}</a>
              }
              @if (!last) {
                <span aria-hidden="true">›</span>
              }
            </li>
          }
        </ol>
      </nav>
    }
    <div class="head">
      <div class="identity">
        <h1>
          {{ title() }}
          <ng-content select="[titleExtra]" />
        </h1>
        <ng-content select="[subtitle]" />
        <p class="desc">
          {{ text() }}
          <ng-content select="[descExtra]" />
        </p>
        @if (manualId(); as m) {
          <p class="manual"><app-manual-link [id]="m" /></p>
        }
      </div>
      <div class="actions"><ng-content select="[actions]" /></div>
    </div>
  `,
})
export class PageHeader {
  /** La sezione o la scheda: titolo, testo e manuale predefiniti. */
  section = input.required<SectionId>();
  /** Titolo diverso da quello della sezione (es. il GTIN nella scheda prodotto). */
  heading = input<string>();
  /** Testo diverso da quello della sezione. */
  description = input<string>();
  /** Manuale diverso da quello della sezione (es. il Digital Link nella sua tab). */
  manual = input<ManualId>();
  /** Breadcrumb (2.8): dalla Dashboard alla pagina corrente, che è l'ultimo livello. */
  crumbs = input<Crumb[]>([]);

  protected readonly bc = BREADCRUMB;

  protected title = computed(() => this.heading() ?? SECTION_HEADERS[this.section()].title);
  protected text = computed(() => this.description() ?? SECTION_HEADERS[this.section()].description);
  protected manualId = computed(() => this.manual() ?? SECTION_HEADERS[this.section()].manual);
}
