import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BREADCRUMB, Crumb, EXPORT, SECTION_HEADERS, STATUS_COLORS } from '../../config';
import { CaseRecord, caseLines } from '../../core/catalog-data';
import { CatalogStore } from '../../core/catalog-store';
import { ExportData } from '../../core/export-data';
import { FilterOverview, OverviewGroup } from '../../ui/filter-overview';
import { Icon } from '../../ui/icon';
import { ListState } from '../../ui/list-state';
import { ExportMenu, ExportMenuItem } from '../../ui/export-menu';
import { PageHeader } from '../../ui/page-header';
import { Toasts } from '../../ui/toast';

/**
 * Imballi (Prodotti › Aggregati › Imballi): cartoni, fardelli e pallet con il loro GTIN. Omogenei
 * (un solo prodotto, GTIN-14) e misti (prodotti diversi, GTIN-13). Stessa struttura degli altri
 * elenchi: intestazione standard, ricerca, filtri in alto come card, tabella, pagine.
 */
@Component({
  selector: 'app-cases-page',
  imports: [RouterLink, Icon, PageHeader, FilterOverview, ExportMenu],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cases-page.html',
  styleUrls: ['../products/products-page.css', '../catalog/list.css'],
})
export class CasesPage {
  private store = inject(CatalogStore);
  private toasts = inject(Toasts);
  private exportData = inject(ExportData);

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

  /** Menu «Esporta»: l'elenco filtrato in Excel; «Altre opzioni» apre la pagina Esporta. */
  protected readonly exp = EXPORT;
  protected readonly exportItems: ExportMenuItem[] = [{ id: 'cases', label: 'Imballi', icon: 'package' }];

  /** "Esporta": l'elenco filtrato in Excel, con le colonne della pagina Esporta. */
  protected exportXlsx(): void {
    const items = this.list.filtered();
    const file = this.exportData.download('imballi', [this.exportData.cases(items)]);
    this.toasts.show(EXPORT.section(items.length, ['imballo', 'imballi'], file));
  }
}

function kindLabel(c: CaseRecord): string {
  return c.kind === 'omogeneo' ? 'Omogeneo' : 'Misto';
}
