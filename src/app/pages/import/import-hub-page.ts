import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BREADCRUMB, Crumb, EXPORT, IMPORT_HUB, SECTION_HEADERS } from '../../config';
import { Icon } from '../../ui/icon';
import { PageHeader } from '../../ui/page-header';

/**
 * Strumenti › Codifico › Importa: tutte le importazioni da file in un punto, una card ciascuna.
 * Ogni card porta alla pagina di importazione della sezione (modelli, regole, controllo).
 */
@Component({
  selector: 'app-import-hub-page',
  imports: [Icon, PageHeader, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: block;
      padding: 0 15px 40px;
    }
    .hub {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .item {
      display: flex;
      flex-direction: column;
      gap: 8px;
      height: 100%;
      padding: 20px 20px 22px;
      border: 1px solid var(--border);
      background: #fff;
    }
    .icon {
      display: grid;
      place-items: center;
      width: 42px;
      height: 42px;
      border-radius: 50%;
      background: #eef3f9;
      color: var(--gs1-blue);
    }
    h2 {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin: 4px 0 0;
      color: var(--gs1-blue);
      font-size: 16px;
      font-weight: 600;
    }
    .tag-new {
      padding: 1px 6px;
      border-radius: 3px;
      background: var(--gs1-orange);
      color: #fff;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    p {
      margin: 0;
      font-size: 14px;
    }
    .item .btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      align-self: flex-start;
      margin-top: auto;
      text-decoration: none;
    }
    .item p + .btn {
      margin-top: auto;
    }
    .notes {
      display: grid;
      gap: 8px;
      max-width: 860px;
      margin: 20px 0 0;
      padding: 0;
      list-style: none;
      font-size: 14px;
    }
    .notes li {
      display: grid;
      grid-template-columns: 18px minmax(0, 1fr);
      gap: 10px;
    }
    .notes app-icon {
      margin-top: 2px;
      color: var(--gs1-blue);
    }
    @media (max-width: 1000px) {
      .hub {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }
    @media (max-width: 600px) {
      .hub {
        grid-template-columns: minmax(0, 1fr);
      }
    }
  `,
  template: `
    <app-page-header section="importHub" [crumbs]="crumbs" />

    <ul class="hub">
      @for (i of h.items; track i.id) {
        <li>
          <section class="item" [attr.aria-labelledby]="'hub-' + i.id">
            <span class="icon"><app-icon [name]="i.icon" [size]="22" [stroke]="1.9" /></span>
            <h2 [id]="'hub-' + i.id">
              {{ i.title }}
              @if (i.isNew) {
                <span class="tag-new">Nuovo</span>
              }
            </h2>
            <p>{{ i.text }}</p>
            <a class="btn btn-secondary" [routerLink]="i.route" [attr.aria-describedby]="'hub-' + i.id">
              <app-icon name="upload" [size]="15" [stroke]="2" /> {{ h.action }}
            </a>
          </section>
        </li>
      }
    </ul>

    <ul class="notes">
      <li><app-icon name="info" [size]="18" [stroke]="1.9" /> <span>{{ h.variableNote }}</span></li>
      <li>
        <app-icon name="download" [size]="18" [stroke]="1.9" />
        <span><a [routerLink]="exportRoute">{{ h.exportLink }}</a></span>
      </li>
    </ul>
  `,
})
export class ImportHubPage {
  protected readonly h = IMPORT_HUB;
  protected readonly exportRoute = EXPORT.route;
  protected readonly crumbs: Crumb[] = [BREADCRUMB.home, BREADCRUMB.tools, { label: SECTION_HEADERS.importHub.title }];
}
