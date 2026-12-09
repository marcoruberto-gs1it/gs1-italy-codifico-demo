import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, Injector, afterNextRender, inject, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EXPORT, ExportId } from '../config';
import { Icon, IconName } from './icon';

export interface ExportMenuItem {
  id: string;
  label: string;
  icon: IconName;
}

/**
 * «Esporta» nelle sezioni: un menu con quello che la sezione esporta (l'elenco filtrato, in Excel)
 * e sempre «Altre opzioni di esportazione», che apre la pagina Esporta con il contenuto già scelto.
 * Il menu ha posizione fissa, calcolata all'apertura, così resta dentro lo schermo anche sui
 * telefoni; si chiude con Esc, con un clic fuori o se la pagina scorre.
 */
@Component({
  selector: 'app-export-menu',
  imports: [Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:click)': 'onDocumentClick($event)', '(document:keydown.escape)': 'open.set(false)' },
  styles: `
    :host {
      display: inline-block;
    }
    .toggle {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 40px;
      background: #fff;
      color: var(--gs1-orange);
      font-size: 14px;
      box-shadow: inset 0 0 0 1px var(--border);
    }
    .toggle:hover,
    .toggle[aria-expanded='true'] {
      box-shadow: inset 0 0 0 1px var(--gs1-orange);
    }
    .flip {
      transform: rotate(180deg);
    }
    ul {
      position: fixed;
      z-index: 60;
      min-width: 260px;
      max-width: calc(100vw - 16px);
      margin: 0;
      padding: 8px 0;
      list-style: none;
      background: #fff;
      border: 1px solid #e0e2e2;
      box-shadow: 0 12px 30px rgb(0 20 50 / 0.16);
      white-space: nowrap;
    }
    .caption {
      padding: 6px 18px 8px;
      color: var(--muted);
      font-size: 12.5px;
    }
    .sep {
      height: 1px;
      margin: 6px 0;
      background: #e5e8eb;
    }
    button.item,
    a.item {
      display: flex;
      align-items: center;
      gap: 12px;
      width: 100%;
      padding: 11px 18px;
      border: 0;
      background: none;
      color: var(--gs1-blue);
      font: inherit;
      font-size: 14px;
      text-align: left;
      text-decoration: none;
      cursor: pointer;
    }
    .item:hover,
    .item:focus-visible {
      background: #f1f5fa;
    }
  `,
  template: `
    <button
      type="button"
      class="btn toggle"
      aria-haspopup="menu"
      [attr.aria-controls]="menuId"
      [attr.aria-expanded]="open()"
      (click)="toggle($event)"
    >
      <app-icon name="download" [size]="15" [stroke]="2" /> {{ e.menu.label }}
      <app-icon name="chevron-down" [size]="15" [stroke]="2.2" [class.flip]="open()" />
    </button>
    @if (open()) {
      <ul [id]="menuId" role="menu" [attr.aria-label]="e.menu.label" [style.top.px]="pos().top" [style.left.px]="pos().left">
        @if (caption()) {
          <li class="caption" role="presentation">{{ caption() }}</li>
        }
        @for (i of items(); track i.id) {
          <li role="none">
            <button type="button" role="menuitem" class="item" (click)="choose(i.id)">
              <app-icon [name]="i.icon" [size]="18" [stroke]="1.9" /> {{ i.label }}
            </button>
          </li>
        }
        <li class="sep" role="separator"></li>
        <li role="none">
          <a role="menuitem" class="item" [routerLink]="e.route" [queryParams]="{ contenuti: contents() }">
            <app-icon name="settings" [size]="18" [stroke]="1.9" /> {{ e.menu.more }}
          </a>
        </li>
      </ul>
    }
  `,
})
export class ExportMenu {
  /** Le esportazioni della sezione (di solito una). */
  items = input.required<ExportMenuItem[]>();
  /** I contenuti da preselezionare nella pagina Esporta, separati da virgola. */
  contents = input.required<ExportId | string>();
  /** Riga in cima: per esempio «Dell’elenco filtrato · 16 prodotti». */
  caption = input('');
  picked = output<string>();

  protected readonly e = EXPORT;
  protected readonly menuId = `export-menu-${Math.random().toString(36).slice(2, 8)}`;
  protected open = signal(false);
  protected pos = signal({ top: 0, left: 0 });
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private injector = inject(Injector);

  constructor() {
    const close = () => this.open() && this.open.set(false);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    inject(DestroyRef).onDestroy(() => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    });
  }

  protected toggle(event: Event): void {
    event.stopPropagation();
    if (this.open()) {
      this.open.set(false);
      return;
    }
    const r = (event.currentTarget as HTMLElement).getBoundingClientRect();
    this.pos.set({ top: r.bottom + 6, left: r.left });
    this.open.set(true);
    // Se il menu uscirebbe a destra, si sposta a sinistra quanto basta.
    afterNextRender(
      () => {
        const menu = this.host.nativeElement.querySelector('ul');
        if (!menu) return;
        const vw = document.documentElement.clientWidth;
        const w = menu.getBoundingClientRect().width;
        if (r.left + w > vw - 8) this.pos.set({ top: r.bottom + 6, left: Math.max(8, vw - 8 - w) });
      },
      { injector: this.injector },
    );
  }

  protected choose(id: string): void {
    this.open.set(false);
    this.picked.emit(id);
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.open.set(false);
  }
}
