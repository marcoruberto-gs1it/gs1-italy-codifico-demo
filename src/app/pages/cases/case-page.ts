import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BREADCRUMB, Crumb } from '../../config';
import { CatalogStore } from '../../core/catalog-store';
import { DemoStore } from '../../core/demo-store';
import { Icon } from '../../ui/icon';
import { PageHeader } from '../../ui/page-header';
import { Toasts } from '../../ui/toast';

/**
 * Scheda di un imballo: codice, contenuto, peso e dimensioni, paesi di vendita. Intestazione
 * standard (2.7) con il breadcrumb (2.8); card piatte, senza riquadri annidati (4).
 */
@Component({
  selector: 'app-case-page',
  imports: [RouterLink, Icon, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: '../catalog/catalog.css',
  template: `
    @if (record(); as c) {
      <app-page-header section="caseSheet" [crumbs]="crumbs" [heading]="(c.gtin.length === 14 ? 'GTIN-14 ' : 'GTIN-13 ') + c.gtin">
        <span titleExtra class="status-badge" [class]="'status-badge ' + c.status.toLowerCase()">{{ c.status }}</span>
        <p subtitle class="subtitle">Imballo {{ c.kind }} · {{ summary() }}</p>
        <div actions class="head-actions">
          @if (c.status === 'Bozza') {
            <a class="btn btn-primary" [routerLink]="['/imballi', c.gtin, 'modifica']">Completa e finalizza</a>
          } @else {
            <button type="button" class="btn btn-primary" (click)="barcode()">Genera barcode</button>
          }
        </div>
      </app-page-header>

      <div class="layout">
        <section class="sheet" aria-labelledby="sum-title">
          <h2 id="sum-title" class="sheet-title">Riepilogo imballo</h2>

          <div class="group">
            <h3>Codice</h3>
            <dl class="kv">
              <dt>GTIN</dt>
              <dd class="code">{{ c.gtin }} ({{ c.gtin.length === 14 ? 'GTIN-14' : 'GTIN-13' }})</dd>
              <dt>Tipo</dt>
              <dd>{{ c.kind === 'omogeneo' ? 'Omogeneo: un solo prodotto' : 'Misto: prodotti diversi' }}</dd>
              <dt>Ultima modifica</dt>
              <dd>{{ date(c.modified) }}</dd>
            </dl>
          </div>

          <div class="group">
            <h3>Contenuto</h3>
            <table class="contents">
              <thead>
                <tr>
                  <th scope="col">GTIN</th>
                  <th scope="col">Descrizione</th>
                  <th scope="col" class="num">Quantità</th>
                </tr>
              </thead>
              <tbody>
                @for (x of c.contents; track x.gtin) {
                  <tr>
                    <td class="code">
                      @if (isDemo(x.gtin)) {
                        <a [routerLink]="['/prodotti', x.gtin, 'base']">{{ x.gtin }}</a>
                      } @else {
                        {{ x.gtin }}
                      }
                    </td>
                    <td>{{ x.description }}</td>
                    <td class="num">{{ x.quantity }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="group">
            <h3>Peso e dimensioni</h3>
            <dl class="kv">
              <dt>Peso netto</dt>
              <dd>{{ c.netWeight || '—' }}</dd>
              <dt>Peso lordo</dt>
              <dd>{{ c.grossWeight || '—' }}</dd>
              <dt>Profondità × larghezza × altezza</dt>
              <dd>{{ c.dimensions || '—' }}</dd>
            </dl>
          </div>

          <div class="group">
            <h3>Paesi di vendita</h3>
            <p class="side-text">{{ countries() }}</p>
          </div>
        </section>

        <aside class="side-col" aria-label="Il codice dell’imballo">
          <section class="sheet" aria-labelledby="code-title">
            <h2 id="code-title" class="sheet-title">Com’è fatto il codice</h2>
            @if (c.kind === 'omogeneo') {
              <p class="side-text">
                Un imballo omogeneo ha un GTIN-14: una cifra indicatore (da 1 a 8), il GTIN del prodotto contenuto senza la sua
                cifra di controllo e una nuova cifra di controllo.
              </p>
            } @else {
              <p class="side-text">
                Un imballo misto contiene prodotti diversi: ha un GTIN-13 suo, assegnato dal prefisso della tua azienda come per un
                prodotto.
              </p>
            }
            <a class="side-link" routerLink="/imballi">Tutti gli imballi <app-icon name="arrow-right" [size]="14" [stroke]="2" /></a>
          </section>
        </aside>
      </div>
    } @else {
      <app-page-header section="caseSheet" [crumbs]="crumbs" />
      <div class="not-found">
        <p>Questo imballo non c’è, oppure l’indirizzo non è corretto.</p>
        <a class="side-link" routerLink="/imballi">Torna agli imballi <app-icon name="arrow-right" [size]="14" [stroke]="2" /></a>
      </div>
    }
  `,
})
export class CasePage {
  /** Dalla rotta /imballi/:gtin. */
  gtin = input.required<string>();

  private store = inject(CatalogStore);
  private demo = inject(DemoStore);
  private toasts = inject(Toasts);

  protected record = computed(() => this.store.caseOf(this.gtin()));
  protected readonly crumbs: Crumb[] = [BREADCRUMB.home, BREADCRUMB.products, BREADCRUMB.cases, { label: BREADCRUMB.caseSheet }];

  protected summary = computed(() => {
    const c = this.record();
    if (!c) return '';
    return c.kind === 'omogeneo'
      ? `${c.contents[0].quantity} × ${c.contents[0].description}`
      : `${c.contents.length} prodotti, ${c.contents.reduce((n, x) => n + x.quantity, 0)} unità`;
  });

  protected countries = computed(() => {
    const m = this.record()?.markets ?? [];
    const names: Record<string, string> = { IT: 'Italia', US: 'Stati Uniti', FR: 'Francia', DE: 'Germania', ES: 'Spagna' };
    return m.length ? m.map((x) => names[x] ?? x).join(', ') : 'Non indicati';
  });

  protected isDemo(gtin: string): boolean {
    return this.demo.has(gtin);
  }

  protected barcode(): void {
    this.toasts.show('Nella demo il barcode dell’imballo non si genera: prova dalla scheda di un prodotto', 'info');
  }

  protected date(iso: string): string {
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }
}
