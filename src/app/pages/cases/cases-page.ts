import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BREADCRUMB, Crumb, SECTION_HEADERS, STATUS_COLORS } from '../../config';
import { CaseRecord, caseLines } from '../../core/catalog-data';
import { CatalogStore } from '../../core/catalog-store';
import { downloadCsv } from '../../core/csv';
import { FilterOverview, OverviewGroup } from '../../ui/filter-overview';
import { Icon } from '../../ui/icon';
import { ListState } from '../../ui/list-state';
import { PageHeader } from '../../ui/page-header';
import { Toasts } from '../../ui/toast';

/**
 * Imballi (Prodotti › Aggregati › Imballi): cartoni, fardelli e pallet con il loro GTIN. Omogenei
 * (un solo prodotto, GTIN-14) e misti (prodotti diversi, GTIN-13). Stessa struttura degli altri
 * elenchi: intestazione standard, ricerca, filtri in alto come card, tabella, pagine.
 */
@Component({
  selector: 'app-cases-page',
  imports: [RouterLink, Icon, PageHeader, FilterOverview],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cases-page.html',
  styleUrls: ['../products/products-page.css', '../catalog/list.css'],
})
export class CasesPage {
  private store = inject(CatalogStore);
  private toasts = inject(Toasts);

  protected readonly crumbs: Crumb[] = [BREADCRUMB.home, BREADCRUMB.products, { label: SECTION_HEADERS.cases.title }];
  protected readonly lines = caseLines;

  protected list = new ListState<CaseRecord>(this.store.cases, {
    search: (c) => `${c.gtin} ${caseLines(c).join(' ')}`,
    value: (c, g) => (g === 'status' ? c.status : g === 'kind' ? kindLabel(c) : ''),
    sortBy: { gtin: (c) => c.gtin, modified: (c) => c.modified, status: (c) => c.status },
    defaultSort: { key: 'modified', dir: -1 },
  });

  protected groups = computed<OverviewGroup[]>(() =>
    this.list.groups([
      {
        id: 'status',
        label: 'Stato',
        items: [
          { value: 'Finalizzato', color: STATUS_COLORS['Finalizzato'] },
          { value: 'Bozza', color: STATUS_COLORS['Bozza'] },
        ],
      },
      {
        id: 'kind',
        label: 'Tipo',
        items: [
          { value: 'Omogeneo', color: '#2e5eaa', icon: 'package' },
          { value: 'Misto', color: '#018dbd', icon: 'layers' },
        ],
      },
    ]),
  );

  protected kind(c: CaseRecord): string {
    return kindLabel(c);
  }

  protected date(iso: string): string {
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }

  /** "Esporta": l'elenco filtrato, una riga per prodotto contenuto. */
  protected exportCsv(): void {
    downloadCsv(
      'imballi.csv',
      ['Codice imballo', 'Tipo', 'Stato', 'GTIN prodotto contenuto', 'Descrizione', 'Quantità', 'Data modifica'],
      this.list.filtered().flatMap((c) => c.contents.map((x) => [c.gtin, kindLabel(c), c.status, x.gtin, x.description, x.quantity, this.date(c.modified)])),
    );
    this.toasts.show('Esportato imballi.csv');
  }
}

function kindLabel(c: CaseRecord): string {
  return c.kind === 'omogeneo' ? 'Omogeneo' : 'Misto';
}
