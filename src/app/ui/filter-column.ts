import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { formatNumber } from '../core/format';
import { OverviewGroup, OverviewToggle } from './filter-overview';
import { InfoTip } from './info-tip';

/**
 * Filtri nella colonna a destra dell'elenco, come in Codifico oggi (3.2, variante attuale).
 * Stessi gruppi e stessi conteggi del riepilogo in alto (ui/filter-overview.ts): le due varianti
 * si scambiano dal pannello demo, per valutarle.
 */
@Component({
  selector: 'app-filter-column',
  imports: [InfoTip],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: block;
      padding-left: 12px;
      border-left: 1px solid #e3e5e5;
    }
    .head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      color: #4a4f54;
      font-size: 12px;
    }
    .clear {
      padding: 8px 12px;
      border: 0;
      background: #f4f4f4;
      color: #5f6b75;
      font: inherit;
      font-size: 12px;
      cursor: pointer;
    }
    .clear:not([aria-disabled='true']):hover {
      color: var(--gs1-orange);
    }
    .clear[aria-disabled='true'] {
      color: #9aa4ad;
      cursor: default;
    }
    h2 {
      display: flex;
      align-items: center;
      gap: 4px;
      margin: 24px 0 8px;
      color: var(--text-strong);
      font-size: 13.5px;
      font-weight: 600;
    }
    .new-tag {
      margin-left: 4px;
      padding: 1px 5px;
      border-radius: 3px;
      background: var(--gs1-orange);
      color: #fff;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    /* 4 Niente box dentro box: l'elenco dei valori non ha una cornice propria. */
    ul {
      margin: 0;
      padding: 0;
      list-style: none;
    }
    button.item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      width: 100%;
      padding: 6px 9px;
      border: 0;
      background: none;
      color: #383d42;
      font: inherit;
      font-size: 12.5px;
      text-align: left;
      cursor: pointer;
    }
    button.item:hover {
      background: #f4f7fa;
    }
    button.item[aria-pressed='true'] {
      background: #e6eef8;
      color: var(--gs1-blue);
      font-weight: 600;
    }
    .count {
      min-width: 26px;
      padding: 1px 6px;
      border-radius: 999px;
      background: #5f6b75;
      color: #fff;
      font-size: 10px;
      font-weight: 700;
      text-align: center;
    }
    button.item[aria-pressed='true'] .count {
      background: var(--gs1-blue);
    }
    @media (max-width: 1100px) {
      :host {
        padding-left: 0;
        border-left: 0;
      }
    }
  `,
  template: `
    <aside aria-label="Filtri">
      <div class="head">
        <span>Filtri attivi: {{ activeCount() }}</span>
        <button type="button" class="clear" [attr.aria-disabled]="!activeCount()" (click)="activeCount() && clear.emit()">
          Pulisci tutto
        </button>
      </div>
      @for (g of groups(); track g.id) {
        <h2>
          {{ g.label }}
          @if (g.isNew) {
            <span class="new-tag">Nuovo</span>
          }
          @if (g.info) {
            <app-info [term]="g.info" align="end" />
          }
        </h2>
        <ul>
          @for (i of g.items; track i.value) {
            <li>
              <button
                type="button"
                class="item"
                [attr.aria-pressed]="isOn(g.id, i.value)"
                (click)="toggle.emit({ group: g.id, value: i.value })"
              >
                {{ i.label ?? i.value }}
                <span class="count">{{ fmt(i.count) }}</span>
              </button>
            </li>
          }
        </ul>
      }
    </aside>
  `,
})
export class FilterColumn {
  groups = input.required<OverviewGroup[]>();
  active = input.required<Record<string, string[]>>();

  toggle = output<OverviewToggle>();
  clear = output<void>();

  protected activeCount = computed(() => Object.values(this.active()).reduce((n, v) => n + v.length, 0));

  protected isOn(group: string, value: string): boolean {
    return (this.active()[group] ?? []).includes(value);
  }

  protected fmt(n: number): string {
    return formatNumber(n);
  }
}
