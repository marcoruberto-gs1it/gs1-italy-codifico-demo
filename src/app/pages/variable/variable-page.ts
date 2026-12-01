import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BREADCRUMB, Crumb, VARIABLE_FORM } from '../../config';
import { CatalogStore } from '../../core/catalog-store';
import { Icon } from '../../ui/icon';
import { PageHeader } from '../../ui/page-header';

/** Scheda di un prodotto a peso variabile: codice e descrizione, o lo stato della richiesta. */
@Component({
  selector: 'app-variable-page',
  imports: [RouterLink, Icon, PageHeader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: '../catalog/catalog.css',
  template: `
    @if (record(); as v) {
      <app-page-header section="variableSheet" [crumbs]="crumbs" [heading]="v.code ? 'Peso variabile ' + v.code : 'Richiesta di codice'">
        <span titleExtra class="status-badge" [class]="'status-badge ' + (v.status === 'In verifica' ? 'in-verifica' : 'finalizzato')">
          {{ v.status }}
        </span>
        <p subtitle class="subtitle">{{ v.name }}</p>
      </app-page-header>

      @if (!v.code) {
        <div class="notice" role="status">
          <app-icon name="clock" [size]="18" [stroke]="2" />
          <p>
            <strong>Richiesta in verifica.</strong> GS1 Italy controlla i dati e assegna il codice: lo trovi qui e nell’elenco dei
            prodotti a peso variabile.
          </p>
        </div>
      }

      <div class="layout">
        <section class="sheet" aria-labelledby="sum-title">
          <h2 id="sum-title" class="sheet-title">Riepilogo prodotto</h2>
          <div class="group">
            <h3>Codice</h3>
            <dl class="kv">
              <dt>Chiave GS1</dt>
              <dd class="code">{{ v.code ?? 'In attesa di assegnazione' }}</dd>
              <dt>Tipo di codice</dt>
              <dd>{{ codeTypes[v.codeType] }}</dd>
              <dt>{{ v.code ? 'Data di rilascio' : 'Richiesta il' }}</dt>
              <dd>{{ date(v.date) }}</dd>
              <dt>Categoria</dt>
              <dd>{{ v.category }}</dd>
            </dl>
          </div>
          <div class="group">
            <h3>Descrizione</h3>
            <dl class="kv">
              <dt>Nome</dt>
              <dd>{{ v.name }}</dd>
              <dt>Marca</dt>
              <dd>{{ v.brand ?? noBrand }}</dd>
              <dt>Tipo di confezione</dt>
              <dd>{{ v.pack }}</dd>
              <dt>Quantità indicativa</dt>
              <dd>{{ v.quantity || '—' }}</dd>
            </dl>
          </div>
        </section>

        <aside class="side-col" aria-label="Come si usa il codice">
          <section class="sheet" aria-labelledby="use-title">
            <h2 id="use-title" class="sheet-title">Come si usa</h2>
            <p class="side-text">
              {{ v.codeType === 'prezzo'
                ? 'Codice con il prezzo: per i prodotti porzionati e prezzati, venduti a libero servizio e letti alla barriera casse della GDO.'
                : 'Codice con il peso: per i prodotti letti alla barriera casse del canale Cash & Carry.' }}
            </p>
            <p class="side-text">È una soluzione nazionale: il codice non si usa per i prodotti venduti in altri paesi.</p>
            <a class="side-link" routerLink="/peso-variabile">Tutti i prodotti a peso variabile <app-icon name="arrow-right" [size]="14" [stroke]="2" /></a>
          </section>
        </aside>
      </div>
    } @else {
      <app-page-header section="variableSheet" [crumbs]="crumbs" />
      <div class="not-found">
        <p>Questo prodotto non c’è, oppure l’indirizzo non è corretto.</p>
        <a class="side-link" routerLink="/peso-variabile">Torna ai prodotti a peso variabile <app-icon name="arrow-right" [size]="14" [stroke]="2" /></a>
      </div>
    }
  `,
})
export class VariablePage {
  /** Dalla rotta /peso-variabile/:id. */
  id = input.required<string>();

  private store = inject(CatalogStore);

  protected record = computed(() => this.store.variable(this.id()));
  protected readonly codeTypes = VARIABLE_FORM.codeTypeLabel;
  protected readonly noBrand = VARIABLE_FORM.noBrand;
  protected readonly crumbs: Crumb[] = [BREADCRUMB.home, BREADCRUMB.products, BREADCRUMB.variable, { label: BREADCRUMB.variableSheet }];

  protected date(iso: string): string {
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  }
}
