import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BREADCRUMB, Crumb, SECTION_HEADERS, STATUS_COLORS } from '../../config';
import { CaseRecord, caseLines } from '../../core/catalog-data';
import { CatalogStore } from '../../core/catalog-store';
import { DemoControls } from '../../core/demo-controls';
import { FilterColumn } from '../../ui/filter-column';
import { FilterOverview, OverviewGroup } from '../../ui/filter-overview';
import { Icon } from '../../ui/icon';
import { ListState } from '../../ui/list-state';
import { PageHeader } from '../../ui/page-header';
import { Toasts } from '../../ui/toast';

/**
 * Imballi (Prodotti › Aggregati › Imballi): cartoni, fardelli e pallet con il loro GTIN. Omogenei
 * (un solo prodotto, GTIN-14) e misti (prodotti diversi, GTIN-13). Stessa struttura degli altri
 * elenchi: intestazione standard, ricerca, filtri a destra o in alto, tabella, pagine.
 */
@Component({
  selector: 'app-cases-page',
  imports: [RouterLink, Icon, PageHeader, FilterColumn, FilterOverview],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cases-page.html',
  styleUrls: ['../products/products-page.css', '../catalog/list.css'],
})
export class CasesPage {
  private store = inject(CatalogStore);
  private controls = inject(DemoControls);
  private toasts = inject(Toasts);

  protected readonly crumbs: Crumb[] = [BREADCRUMB.home, BREADCRUMB.products, { label: SECTION_HEADERS.cases.title }];
  protected filterPlace = computed(() => this.controls.state().filters);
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

  protected notInDemo(): void {
    this.toasts.show('Funzione non inclusa nella demo', 'info');
  }
}

function kindLabel(c: CaseRecord): string {
  return c.kind === 'omogeneo' ? 'Omogeneo' : 'Misto';
}
