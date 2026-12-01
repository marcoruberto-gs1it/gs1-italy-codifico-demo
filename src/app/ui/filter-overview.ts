import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { TermId } from '../config';
import { formatNumber } from '../core/format';
import { InfoTip } from './info-tip';
import { Icon, IconName } from './icon';

export interface OverviewItem {
  value: string;
  /** Testo mostrato, se diverso dal valore del filtro (es. il nome della fonte dati). */
  label?: string;
  count: number;
  /** Colore del segmento nella barra e del simbolo nel filtro (lo stesso dei badge in tabella). */
  color: string;
  /** Icona al posto del pallino colorato (es. il tipo di GLN). */
  icon?: IconName;
}

export interface OverviewGroup {
  id: string;
  label: string;
  isNew?: boolean;
  /** Tooltip "i" accanto al nome del gruppo, dal glossario di config.ts (es. la fonte dei dati). */
  info?: TermId;
  items: OverviewItem[];
  /**
   * Segmenti della barra, se diversi dai filtri (es. i tipi di GLN raggruppati per AI).
   * Assente: un segmento per filtro, con lo stesso colore.
   */
  bar?: { label: string; count: number; color: string }[];
}

export interface OverviewToggle {
  group: string;
  value: string;
}

/**
 * Filtri di tutti gli elenchi (Prodotti, Peso variabile, Imballi, Marche, GLN), sempre in alto
 * come card (3.2): una card per gruppo, con una barra sottile che mostra come si distribuiscono gli
 * elementi e i valori come aggregati cliccabili (simbolo, nome, numero) che filtrano la tabella.
 * Sopra le card il totale e, con dei filtri attivi, quanti elementi restano e "Mostra tutti".
 * Con un filtro attivo i segmenti non scelti si attenuano. Le card stanno sullo sfondo della
 * pagina, non dentro un altro riquadro (4).
 */
@Component({
  selector: 'app-filter-overview',
  imports: [Icon, InfoTip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: block;
      margin-bottom: 18px;
    }
    .summary {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 4px 14px;
      margin-bottom: 12px;
      font-size: 14px;
    }
    .summary p {
      margin: 0;
    }
    .total {
      color: var(--gs1-blue);
      font-size: 22px;
      font-weight: 600;
    }
    .noun {
      margin-left: 6px;
      color: var(--text-strong);
      font-weight: 600;
    }
    .hint {
      color: var(--muted);
    }
    .active {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      margin-left: auto !important;
      color: var(--gs1-blue);
      font-weight: 600;
    }
    .clear {
      min-height: 32px;
      padding: 0 12px;
      border: 1px solid var(--gs1-blue);
      background: #fff;
      color: var(--gs1-blue);
      font: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
    }
    .clear:hover {
      background: #eef3f9;
    }
    /* Griglia fissa a tre colonne: le card hanno la stessa larghezza in tutte le sezioni. */
    .cards {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
    }
    @media (max-width: 960px) {
      .cards {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 600px) {
      .cards {
        grid-template-columns: minmax(0, 1fr);
      }
    }
    .filter-card {
      display: flex;
      flex-direction: column;
      padding: 16px 16px 12px;
      background: #fff;
      border: 1px solid var(--border);
    }
    .group-head {
      display: flex;
      align-items: center;
      gap: 6px;
      min-height: 24px;
      margin-bottom: 10px;
    }
    h3 {
      display: flex;
      align-items: center;
      gap: 6px;
      margin: 0;
      color: var(--text-strong);
      font-size: 14px;
      font-weight: 600;
    }
    .new-tag {
      padding: 1px 5px;
      border-radius: 3px;
      background: var(--gs1-orange);
      color: #fff;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    /* Barra segmentata sottile: 8 px, estremi arrotondati, 2 px di stacco tra i segmenti. */
    .bar {
      display: flex;
      gap: 2px;
      height: 8px;
      margin-bottom: 10px;
    }
    .seg {
      min-width: 4px;
      border-radius: 999px;
      transition: opacity 0.2s;
    }
    .seg.dim {
      opacity: 0.22;
    }
    ul {
      display: grid;
      gap: 2px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    /* Ogni valore è un aggregato cliccabile: simbolo, nome, numero; scelto, ha il segno di spunta. */
    button.opt {
      display: grid;
      grid-template-columns: 16px minmax(0, 1fr) auto 16px;
      align-items: center;
      gap: 10px;
      width: 100%;
      min-height: 36px;
      padding: 0 8px;
      border: 0;
      border-radius: 4px;
      background: none;
      color: var(--text-strong);
      font: inherit;
      font-size: 13.5px;
      text-align: left;
      cursor: pointer;
      transition: background-color 0.15s;
    }
    button.opt:hover {
      background: #f1f5fa;
    }
    button.opt[aria-pressed='true'] {
      background: #e6eef8;
      color: var(--gs1-blue);
      font-weight: 600;
      box-shadow: inset 3px 0 0 var(--gs1-blue);
    }
    .sw {
      justify-self: center;
      width: 10px;
      height: 10px;
      border-radius: 50%;
    }
    .n {
      min-width: 26px;
      padding: 1px 7px;
      border-radius: 999px;
      background: #eef1f4;
      color: var(--text-strong);
      font-size: 12px;
      font-weight: 700;
      text-align: center;
      font-variant-numeric: tabular-nums;
    }
    button.opt[aria-pressed='true'] .n {
      background: var(--gs1-blue);
      color: #fff;
    }
    @media (max-width: 640px) {
      .active {
        margin-left: 0 !important;
      }
    }
  `,
  template: `
    <div class="summary">
      <p><span class="total">{{ fmt(total()) }}</span> <span class="noun">{{ noun() }}</span></p>
      <p class="hint">Scegli uno o più valori per filtrare l’elenco.</p>
      <p class="active" role="status">
        @if (activeCount()) {
          {{ activeCount() === 1 ? '1 filtro attivo' : activeCount() + ' filtri attivi' }} · {{ fmt(shown()) }} in elenco
          <button type="button" class="clear" (click)="clear.emit()">Mostra tutti</button>
        }
      </p>
    </div>
    <div class="cards">
      @for (g of groups(); track g.id) {
        <section class="filter-card" role="group" [attr.aria-labelledby]="'ov-' + g.id">
          <div class="group-head">
            <h3 [id]="'ov-' + g.id">
              {{ g.label }}
              @if (g.isNew) {
                <span class="new-tag">Nuovo</span>
              }
            </h3>
            @if (g.info) {
              <app-info [term]="g.info" align="end" />
            }
          </div>
          <div class="bar" aria-hidden="true">
            @for (s of segments(g); track s.label) {
              <span class="seg" [style.flex-grow]="s.count" [style.background]="s.color" [class.dim]="s.dim"></span>
            }
          </div>
          <ul>
            @for (i of g.items; track i.value) {
              <li>
                <button
                  type="button"
                  class="opt"
                  [attr.aria-pressed]="isOn(g.id, i.value)"
                  [attr.aria-label]="g.label + ': ' + (i.label ?? i.value) + ', ' + i.count"
                  (click)="toggle.emit({ group: g.id, value: i.value })"
                >
                  @if (i.icon) {
                    <app-icon [name]="i.icon" [size]="16" [stroke]="2" [style.color]="i.color" />
                  } @else {
                    <span class="sw" [style.background]="i.color"></span>
                  }
                  <span>{{ i.label ?? i.value }}</span>
                  <span class="n">{{ fmt(i.count) }}</span>
                  @if (isOn(g.id, i.value)) {
                    <app-icon name="check" [size]="16" [stroke]="2.6" />
                  } @else {
                    <span></span>
                  }
                </button>
              </li>
            }
          </ul>
        </section>
      }
    </div>
  `,
})
export class FilterOverview {
  groups = input.required<OverviewGroup[]>();
  active = input.required<Record<string, string[]>>();
  /** Totale degli elementi e quanti ne restano con i filtri attivi. */
  total = input.required<number>();
  shown = input.required<number>();
  noun = input.required<string>();

  toggle = output<OverviewToggle>();
  clear = output<void>();

  protected activeCount = computed(() => Object.values(this.active()).reduce((n, v) => n + v.length, 0));

  protected isOn(group: string, value: string): boolean {
    return (this.active()[group] ?? []).includes(value);
  }

  /** Segmenti della barra; con un filtro attivo nel gruppo, quelli non scelti si attenuano. */
  protected segments(g: OverviewGroup) {
    const chosen = this.active()[g.id] ?? [];
    if (g.bar) return g.bar.filter((s) => s.count > 0).map((s) => ({ ...s, dim: false }));
    return g.items
      .filter((i) => i.count > 0)
      .map((i) => ({ label: i.label ?? i.value, count: i.count, color: i.color, dim: chosen.length > 0 && !chosen.includes(i.value) }));
  }

  protected fmt(n: number): string {
    return formatNumber(n);
  }
}
