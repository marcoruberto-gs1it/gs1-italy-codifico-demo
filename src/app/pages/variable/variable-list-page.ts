import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BREADCRUMB, Crumb, EXPORT, SECTION_HEADERS, STATUS_COLORS, VARIABLE_FORM } from '../../config';
import { VariableRecord } from '../../core/catalog-data';
import { CatalogStore } from '../../core/catalog-store';
import { ExportData } from '../../core/export-data';
import { FilterOverview, OverviewGroup } from '../../ui/filter-overview';
import { Icon } from '../../ui/icon';
import { ListState } from '../../ui/list-state';
import { ExportMenu, ExportMenuItem } from '../../ui/export-menu';
import { PageHeader } from '../../ui/page-header';
import { Toasts } from '../../ui/toast';

const CATEGORY_COLORS = ['#2e5eaa', '#018dbd', '#6b4fbb', '#3f8a2a', '#d98a00', '#7d8c99', '#a8b3bd'];

/**
 * Prodotti a peso variabile (Prodotti › Unità singole): i codici che GS1 Italy ha assegnato e le
 * richieste ancora in verifica. Stessa struttura degli altri elenchi.
 */
@Component({
  selector: 'app-variable-list-page',
  imports: [RouterLink, Icon, PageHeader, FilterOverview, ExportMenu],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './variable-list-page.html',
  styleUrls: ['../products/products-page.css', '../catalog/list.css'],
})
export class VariableListPage {
  private store = inject(CatalogStore);
  private exportData = inject(ExportData);
  private toasts = inject(Toasts);

  /** Menu «Esporta»: l'elenco filtrato in Excel; «Altre opzioni» apre la pagina Esporta. */
  protected readonly exp = EXPORT;
  protected readonly exportItems: ExportMenuItem[] = [{ id: 'variable', label: 'Prodotti a peso variabile', icon: 'scale' }];

  /** "Esporta": l'elenco filtrato in Excel, con le colonne della pagina Esporta. */
  protected exportXlsx(): void {
    const items = this.list.filtered();
    const file = this.exportData.download('prodotti-a-peso-variabile', [this.exportData.variable(items)]);
    this.toasts.show(EXPORT.section(items.length, ['prodotto', 'prodotti'], file));
  }

  protected readonly crumbs: Crumb[] = [BREADCRUMB.home, BREADCRUMB.products, { label: SECTION_HEADERS.variable.title }];
  protected readonly codeTypes = VARIABLE_FORM.codeTypeLabel;
  protected readonly noBrand = VARIABLE_FORM.noBrand;

  protected list = new ListState<VariableRecord>(this.store.variables, {
    search: (v) => `${v.code ?? ''} ${v.name} ${v.category}`,
    value: (v, g) => (g === 'status' ? v.status : g === 'category' ? v.category : g === 'type' ? VARIABLE_FORM.codeTypeLabel[v.codeType] : ''),
    sortBy: { code: (v) => v.code ?? '', name: (v) => v.name, date: (v) => v.date, category: (v) => v.category },
    defaultSort: { key: 'date', dir: -1 },
  });

  protected groups = computed<OverviewGroup[]>(() =>
    this.list.groups([
      {
        id: 'status',
        label: 'Stato',
        items: [
          { value: 'Finalizzato', color: STATUS_COLORS['Finalizzato'] },
          { value: 'In verifica', color: STATUS_COLORS['In verifica'] },
        ],
      },
      {
        id: 'type',
        label: 'Tipo di codice',
        items: [
          { value: 'Con il prezzo', color: '#2e5eaa', icon: 'tag' },
          { value: 'Con il peso', color: '#018dbd', icon: 'scale' },
        ],
      },
      {
        id: 'category',
        label: 'Categoria',
        hideEmpty: true,
        items: VARIABLE_FORM.categories.map((c, i) => ({ value: c, color: CATEGORY_COLORS[i % CATEGORY_COLORS.length] })),
      },
    ]),
  );

  protected date(iso: string): string {
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }
}
