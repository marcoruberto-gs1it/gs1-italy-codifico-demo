import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { BREADCRUMB, Crumb, SECTION_HEADERS } from '../../config';
import { Brand } from '../../core/catalog-data';
import { CatalogStore } from '../../core/catalog-store';
import { DemoControls } from '../../core/demo-controls';
import { formatNumber } from '../../core/format';
import { FilterColumn } from '../../ui/filter-column';
import { FilterOverview, OverviewGroup } from '../../ui/filter-overview';
import { Icon } from '../../ui/icon';
import { ListState } from '../../ui/list-state';
import { PageHeader } from '../../ui/page-header';

/**
 * Marche (Prodotti › Le tue marche): l'elenco delle marche dell'azienda, con quanti prodotti le
 * usano. Stessa struttura di Prodotti a peso fisso: intestazione standard, ricerca, filtri a destra
 * o in alto (pannello demo), tabella, pagine.
 */
@Component({
  selector: 'app-brands-page',
  imports: [RouterLink, Icon, PageHeader, FilterColumn, FilterOverview],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './brands-page.html',
  styleUrls: ['../products/products-page.css', '../catalog/list.css'],
})
export class BrandsPage {
  private store = inject(CatalogStore);
  private controls = inject(DemoControls);
  private router = inject(Router);

  protected readonly crumbs: Crumb[] = [BREADCRUMB.home, BREADCRUMB.products, { label: SECTION_HEADERS.brands.title }];
  protected filterPlace = computed(() => this.controls.state().filters);

  protected list = new ListState<Brand>(this.store.brands, {
    search: (b) => b.name,
    value: (b, g) => (g === 'lang' ? b.lang : ''),
    sortBy: { name: (b) => b.name.toLocaleLowerCase('it'), lang: (b) => b.lang },
    defaultSort: { key: 'name', dir: 1 },
  });

  protected groups = computed<OverviewGroup[]>(() =>
    this.list.groups([
      {
        id: 'lang',
        label: 'Lingua',
        hideEmpty: true,
        items: [
          { value: 'Italiano', color: '#2e5eaa' },
          { value: 'Inglese', color: '#018dbd' },
          { value: 'Francese', color: '#6b4fbb' },
          { value: 'Tedesco', color: '#7d8c99' },
          { value: 'Spagnolo', color: '#d98a00' },
        ],
      },
    ]),
  );

  /** "Duplica": la stessa marca, da registrare per esempio in un'altra lingua. */
  protected duplicate(b: Brand): void {
    void this.router.navigate(['/marche/nuova'], { state: { name: b.name, lang: b.lang } });
  }

  protected num(n: number): string {
    return formatNumber(n);
  }
}
