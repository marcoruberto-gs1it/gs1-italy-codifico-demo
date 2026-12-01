import { Signal, WritableSignal, computed, signal } from '@angular/core';
import { TermId } from '../config';
import { OverviewGroup, OverviewItem } from './filter-overview';

export interface ListConfig<T> {
  /** Testo in cui cerca la casella "Cerca". */
  search: (row: T) => string;
  /** Valore della riga per un gruppo di filtri (es. lo stato). */
  value: (row: T, group: string) => string;
  /** Valori per l'ordinamento, per colonna. */
  sortBy?: Record<string, (row: T) => string>;
  defaultSort?: { key: string; dir: 1 | -1 };
}

export interface GroupDef {
  id: string;
  label: string;
  info?: TermId;
  isNew?: boolean;
  items: Omit<OverviewItem, 'count'>[];
  /** Nasconde i valori senza righe (es. una fonte da cui non arriva nulla). */
  hideEmpty?: boolean;
}

/**
 * Stato di un elenco (Marche, Imballi, Prodotti a peso variabile): ricerca, filtri, ordinamento e
 * pagine, con lo stesso comportamento di Prodotti a peso fisso e GLN. I filtri si mostrano con
 * app-filter-column (a destra) o app-filter-overview (in alto), secondo il pannello demo.
 */
export class ListState<T> {
  readonly query = signal('');
  readonly page = signal(0);
  readonly pageSize = signal(10);
  readonly filters = signal<Record<string, string[]>>({});
  readonly sort: WritableSignal<{ key: string; dir: 1 | -1 } | null>;

  constructor(
    private rows: Signal<T[]>,
    private cfg: ListConfig<T>,
  ) {
    this.sort = signal(cfg.defaultSort ?? null);
  }

  readonly total = computed(() => this.rows().length);

  readonly filtered = computed(() => {
    const q = this.query().trim().toLowerCase();
    const f = this.filters();
    const s = this.sort();
    const rows = this.rows()
      .filter((r) => !q || this.cfg.search(r).toLowerCase().includes(q))
      .filter((r) => Object.entries(f).every(([g, values]) => !values.length || values.includes(this.cfg.value(r, g))));
    const by = s && this.cfg.sortBy?.[s.key];
    return by ? [...rows].sort((a, b) => by(a).localeCompare(by(b), 'it', { numeric: true }) * s.dir) : rows;
  });

  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize())));

  readonly visible = computed(() => {
    const start = Math.min(this.page(), this.pageCount() - 1) * this.pageSize();
    return this.filtered().slice(start, start + this.pageSize());
  });

  /** "Elementi da X a Y di Z". */
  readonly range = computed(() => {
    const n = this.filtered().length;
    const from = n ? Math.min(this.page(), this.pageCount() - 1) * this.pageSize() + 1 : 0;
    return { from, to: Math.min(from - 1 + this.pageSize(), n), of: n };
  });

  readonly pages = computed(() => Array.from({ length: this.pageCount() }, (_, i) => i));

  /** Gruppi di filtri con i conteggi sull'intero elenco. */
  groups(defs: GroupDef[]): OverviewGroup[] {
    return defs.map((d) => ({
      id: d.id,
      label: d.label,
      info: d.info,
      isNew: d.isNew,
      items: d.items
        .map((i) => ({ ...i, count: this.rows().filter((r) => this.cfg.value(r, d.id) === i.value).length }))
        .filter((i) => !d.hideEmpty || i.count > 0 || this.isOn(d.id, i.value)),
    }));
  }

  isOn(group: string, value: string): boolean {
    return (this.filters()[group] ?? []).includes(value);
  }

  toggle(group: string, value: string): void {
    this.filters.update((f) => {
      const list = f[group] ?? [];
      return { ...f, [group]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] };
    });
    this.page.set(0);
  }

  clear(): void {
    this.filters.set({});
    this.page.set(0);
  }

  setQuery(value: string): void {
    this.query.set(value);
    this.page.set(0);
  }

  setPageSize(value: string): void {
    this.pageSize.set(Number(value));
    this.page.set(0);
  }

  sortOn(key: string): void {
    this.sort.update((s) => (s?.key === key ? { key, dir: s.dir === 1 ? -1 : 1 } : { key, dir: 1 }));
  }

  sortIcon(key: string): string {
    const s = this.sort();
    return s?.key !== key ? '' : s.dir === 1 ? 'asc' : 'desc';
  }
}
