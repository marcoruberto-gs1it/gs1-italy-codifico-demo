import { ChangeDetectionStrategy, Component, ElementRef, inject, signal } from '@angular/core';
import { DemoState, GlnAmount } from '../core/dashboard-data';
import { DemoControls } from '../core/demo-controls';
import { DismissedBanners } from '../pages/dashboard/dismissed-banners';
import { Icon } from './icon';
import { Toasts } from './toast';

interface Choice {
  value: string;
  label: string;
}

interface Group {
  id: string;
  legend: string;
  choices: Choice[];
  /** Nota sotto le scelte, per spiegare cosa cambia. */
  hint?: string;
}

/**
 * Pannello demo, solo nel prototipo: cambia lo stato dei dati per mostrare i casi discussi con i
 * colleghi (primo accesso o utente attivo, uno o molti GLN, completezza bassa o alta, una o più
 * aziende collegate, visite, filtri a destra o in alto) e riapre i box chiusi della home.
 * Un pulsante in basso a sinistra apre il pannello; Esc o un clic fuori lo chiudono.
 */
@Component({
  selector: 'app-demo-panel',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'open.set(false)',
  },
  styles: `
    :host {
      position: fixed;
      left: 16px;
      bottom: 16px;
      z-index: 80;
      font-size: 13px;
    }
    .toggle {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 9px 14px;
      border: 1px solid var(--gs1-blue);
      background: #fff;
      color: var(--gs1-blue);
      font: inherit;
      font-weight: 600;
      box-shadow: 0 6px 18px rgb(0 20 50 / 0.18);
      cursor: pointer;
    }
    .toggle[aria-expanded='true'],
    .toggle:hover {
      background: var(--gs1-blue);
      color: #fff;
    }
    .panel {
      position: absolute;
      left: 0;
      bottom: calc(100% + 10px);
      width: 310px;
      max-height: calc(100vh - 90px);
      overflow: auto;
      background: #fff;
      border: 1px solid var(--border-soft);
      border-top: 3px solid var(--gs1-orange);
      box-shadow: var(--shadow-modal);
      animation: rise 0.16s var(--ease);
    }
    @keyframes rise {
      from {
        opacity: 0;
        transform: translateY(6px);
      }
    }
    .head {
      padding: 12px 16px 10px;
      border-bottom: 1px solid var(--border-soft);
    }
    .head h2 {
      margin: 0;
      color: var(--gs1-blue);
      font-size: 15px;
      font-weight: 600;
    }
    .head p {
      margin: 2px 0 0;
      color: var(--text);
      font-size: 12px;
    }
    fieldset {
      margin: 0;
      padding: 10px 16px 4px;
      border: 0;
    }
    /* Legenda in flusso normale: senza float il browser la mette sul bordo del fieldset. */
    legend {
      float: left;
      width: 100%;
      padding: 0;
      margin-bottom: 6px;
      color: var(--text-strong);
      font-weight: 600;
    }
    .seg {
      clear: both;
      display: grid;
      grid-template-columns: 1fr 1fr;
      border: 1px solid var(--gs1-blue);
    }
    .seg label {
      position: relative;
      display: block;
      padding: 7px 8px;
      color: var(--gs1-blue);
      text-align: center;
      line-height: 1.25;
      cursor: pointer;
    }
    .seg label + label {
      border-left: 1px solid var(--gs1-blue);
    }
    .seg input {
      position: absolute;
      inset: 0;
      margin: 0;
      opacity: 0;
      cursor: pointer;
    }
    .seg label:has(input:checked) {
      background: var(--gs1-blue);
      color: #fff;
      font-weight: 600;
    }
    .seg label:has(input:focus-visible) {
      outline: 2px solid var(--gs1-orange);
      outline-offset: 2px;
    }
    .hint {
      margin: 6px 0 0;
      color: var(--text);
      font-size: 12px;
      line-height: 1.4;
    }
    .foot {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 18px;
      padding: 10px 16px 14px;
    }
    .foot button {
      padding: 0;
      border: 0;
      background: none;
      color: var(--gs1-link);
      font: inherit;
      text-decoration: underline;
      cursor: pointer;
    }
    @media print {
      :host {
        display: none;
      }
    }
  `,
  template: `
    @if (open()) {
      <section class="panel" id="demo-panel" aria-labelledby="demo-panel-title">
        <div class="head">
          <h2 id="demo-panel-title">Pannello demo</h2>
          <p>Cambia lo stato dei dati per vedere i diversi casi. Solo nel prototipo.</p>
        </div>
        @for (g of groups; track g.id) {
          <fieldset>
            <legend>{{ g.legend }}</legend>
            <div class="seg">
              @for (c of g.choices; track c.value) {
                <label>
                  <input
                    type="radio"
                    [name]="'demo-' + g.id"
                    [value]="c.value"
                    [checked]="current(g.id) === c.value"
                    (change)="choose(g.id, c.value)"
                  />
                  {{ c.label }}
                </label>
              }
            </div>
            @if (g.hint) {
              <p class="hint">{{ g.hint }}</p>
            }
          </fieldset>
        }
        <div class="foot">
          <button type="button" (click)="reset()">Torna allo stato iniziale</button>
          <!-- Svuota le preferenze salvate: box di benvenuto e box novità tornano visibili. -->
          <button type="button" (click)="restoreBoxes()">Ripristina box chiusi</button>
        </div>
      </section>
    }
    <button type="button" class="toggle" aria-controls="demo-panel" [attr.aria-expanded]="open()" (click)="open.set(!open())">
      <app-icon name="settings" [size]="16" [stroke]="2" /> Pannello demo
    </button>
  `,
})
export class DemoPanel {
  private controls = inject(DemoControls);
  private banners = inject(DismissedBanners);
  private toasts = inject(Toasts);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected open = signal(false);

  /** "gln" non è nello stato del pannello: viene da GlnStore (vedi DemoControls). */
  protected readonly groups: Group[] = [
    {
      id: 'access',
      legend: 'Accesso',
      choices: [
        { value: 'primo', label: 'Primo accesso (0 GTIN)' },
        { value: 'attivo', label: 'Utente attivo' },
      ],
    },
    {
      id: 'gln',
      legend: 'GLN dell’azienda',
      choices: [
        { value: 'uno', label: 'Solo quello di base' },
        { value: 'molti', label: 'Molti GLN' },
      ],
    },
    {
      id: 'completeness',
      legend: 'Completezza delle schede',
      choices: [
        { value: 'bassa', label: 'Bassa' },
        { value: 'alta', label: 'Alta' },
      ],
    },
    {
      id: 'companies',
      legend: 'Aziende collegate',
      choices: [
        { value: 'una', label: 'Una' },
        { value: 'piu', label: 'Più aziende' },
      ],
      hint: 'Con più aziende compare «Cambia azienda» nella barra in alto. Nel prototipo cambia il nome dell’azienda attiva, i dati restano quelli di esempio.',
    },
    {
      id: 'visits',
      legend: 'Visite ai contenuti',
      choices: [
        { value: 'dati', label: 'Con i dati' },
        { value: 'in-arrivo', label: 'Dati in arrivo' },
      ],
    },
    {
      id: 'filters',
      legend: 'Filtri di Prodotti e GLN (da valutare)',
      choices: [
        { value: 'destra', label: 'A destra, come oggi' },
        { value: 'alto', label: 'In alto' },
      ],
      hint: 'In alto: aggregati cliccabili che filtrano la tabella, che guadagna spazio; le fonti dei dati hanno il nome del servizio (Allineo, Immagino).',
    },
  ];

  protected current(id: string): string {
    return id === 'gln' ? this.controls.glnAmount() : this.controls.state()[id as keyof DemoState];
  }

  protected choose(id: string, value: string): void {
    if (id === 'gln') this.controls.setGlnAmount(value as GlnAmount);
    else this.controls.set(id as keyof DemoState, value as never);
  }

  protected reset(): void {
    this.controls.reset();
    this.controls.setGlnAmount('molti');
    this.toasts.show('Pannello demo: stato iniziale');
  }

  protected restoreBoxes(): void {
    this.banners.reset();
    this.toasts.show('Box della home ripristinati: benvenuto e novità tornano visibili');
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.open.set(false);
  }
}
