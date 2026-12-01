import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { BREADCRUMB, Crumb } from '../../config';
import { CatalogStore } from '../../core/catalog-store';
import { formatNumber } from '../../core/format';
import { Icon } from '../../ui/icon';
import { PageHeader } from '../../ui/page-header';

/** Scheda di una marca: riepilogo e utilizzi, con l'intestazione standard (2.7) e il breadcrumb (2.8). */
@Component({
  selector: 'app-brand-page',
  imports: [RouterLink, Icon, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: '../catalog/catalog.css',
  template: `
    @if (brand(); as b) {
      <app-page-header section="brandSheet" [crumbs]="crumbs" [heading]="b.name">
        <p subtitle class="subtitle">Marca registrata in {{ b.lang.toLowerCase() }}</p>
        <div actions class="head-actions">
          <button type="button" class="btn btn-secondary" (click)="duplicate()">Duplica</button>
          <a class="btn btn-secondary" [routerLink]="['/marche', b.id, 'modifica']">
            <app-icon name="pencil" [size]="15" [stroke]="2" /> Modifica
          </a>
        </div>
      </app-page-header>

      <div class="layout">
        <section class="sheet" aria-labelledby="sum-title">
          <h2 id="sum-title" class="sheet-title">Riepilogo</h2>
          <div class="group">
            <dl class="kv">
              <dt>Marca</dt>
              <dd>{{ b.name }}</dd>
              <dt>Lingua</dt>
              <dd>{{ b.lang }}</dd>
              <dt>Registrata il</dt>
              <dd>{{ date(b.created) }}</dd>
            </dl>
          </div>
        </section>

        <section class="sheet" aria-labelledby="use-title">
          <h2 id="use-title" class="sheet-title">Dove la usi</h2>
          @if (b.drafts + b.finalized) {
            <p class="side-text">
              In {{ plural(b.finalized, 'prodotto finalizzato', 'prodotti finalizzati') }} e
              {{ plural(b.drafts, 'prodotto in bozza', 'prodotti in bozza') }}.
            </p>
            <a class="side-link" routerLink="/prodotti">Vedi i prodotti a peso fisso <app-icon name="arrow-right" [size]="14" [stroke]="2" /></a>
          } @else {
            <p class="side-text">Non la usi ancora: la scegli quando crei un prodotto.</p>
            <a class="side-link" routerLink="/prodotti/nuovo">Nuovo prodotto <app-icon name="arrow-right" [size]="14" [stroke]="2" /></a>
          }
        </section>
      </div>
    } @else {
      <app-page-header section="brandSheet" [crumbs]="crumbs" />
      <div class="not-found">
        <p>Questa marca non c’è più, oppure l’indirizzo non è corretto.</p>
        <a class="side-link" routerLink="/marche">Torna alle marche <app-icon name="arrow-right" [size]="14" [stroke]="2" /></a>
      </div>
    }
  `,
})
export class BrandPage {
  /** Dalla rotta /marche/:id. */
  id = input.required<string>();

  private store = inject(CatalogStore);
  private router = inject(Router);

  protected brand = computed(() => this.store.brand(this.id()));
  protected readonly crumbs: Crumb[] = [BREADCRUMB.home, BREADCRUMB.products, BREADCRUMB.brands, { label: BREADCRUMB.brandSheet }];

  protected duplicate(): void {
    const b = this.brand();
    if (b) void this.router.navigate(['/marche/nuova'], { state: { name: b.name, lang: b.lang } });
  }

  protected date(iso: string): string {
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }

  protected plural(n: number, one: string, many: string): string {
    return `${formatNumber(n)} ${n === 1 ? one : many}`;
  }
}
