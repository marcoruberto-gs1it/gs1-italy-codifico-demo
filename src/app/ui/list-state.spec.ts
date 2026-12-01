import { signal } from '@angular/core';
import { ListState } from './list-state';

interface Row {
  name: string;
  status: string;
  date: string;
}

const ROWS: Row[] = Array.from({ length: 23 }, (_, i) => ({
  name: `Riga ${i + 1}`,
  status: i % 3 === 0 ? 'Bozza' : 'Finalizzato',
  date: `2026-01-${String(i + 1).padStart(2, '0')}`,
}));

/** Ricerca, filtri, ordinamento e pagine degli elenchi Marche, Imballi e Peso variabile. */
describe('ListState', () => {
  const make = () =>
    new ListState<Row>(signal(ROWS), {
      search: (r) => r.name,
      value: (r, g) => (g === 'status' ? r.status : ''),
      sortBy: { date: (r) => r.date, name: (r) => r.name },
      defaultSort: { key: 'date', dir: -1 },
    });

  it('ordina per data, dalla più recente, e divide in pagine da 10', () => {
    const l = make();
    expect(l.visible()[0].name).toBe('Riga 23');
    expect(l.pageCount()).toBe(3);
    expect(l.range()).toEqual({ from: 1, to: 10, of: 23 });
    l.page.set(2);
    expect(l.range()).toEqual({ from: 21, to: 23, of: 23 });
  });

  it('ricerca e filtri riportano alla prima pagina', () => {
    const l = make();
    l.page.set(2);
    l.setQuery('riga 1');
    expect(l.page()).toBe(0);
    expect(l.filtered().every((r) => r.name.startsWith('Riga 1'))).toBe(true);
    l.setQuery('');
    l.toggle('status', 'Bozza');
    expect(l.filtered().every((r) => r.status === 'Bozza')).toBe(true);
    l.toggle('status', 'Bozza');
    expect(l.filtered()).toHaveLength(23);
  });

  it('i conteggi dei filtri sono sull’intero elenco; i valori vuoti si possono nascondere', () => {
    const l = make();
    const [g] = l.groups([
      {
        id: 'status',
        label: 'Stato',
        hideEmpty: true,
        items: [
          { value: 'Finalizzato', color: '#000' },
          { value: 'Bozza', color: '#000' },
          { value: 'Cancellato', color: '#000' },
        ],
      },
    ]);
    expect(g.items.map((i) => [i.value, i.count])).toEqual([
      ['Finalizzato', 15],
      ['Bozza', 8],
    ]);
  });

  it('un secondo clic sulla stessa colonna inverte l’ordine', () => {
    const l = make();
    l.sortOn('name');
    expect(l.sortIcon('name')).toBe('asc');
    l.sortOn('name');
    expect(l.sortIcon('name')).toBe('desc');
  });
});
