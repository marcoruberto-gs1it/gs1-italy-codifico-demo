import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { BREADCRUMB, Crumb, EXPORT, ExportContent, ExportId, SECTION_HEADERS } from '../../config';
import { CatalogStore } from '../../core/catalog-store';
import { ExportData } from '../../core/export-data';
import { GlnStore } from '../../core/gln-store';
import { Sheet, datedName, downloadXlsx } from '../../core/xlsx';
import { Icon } from '../../ui/icon';
import { GUIDED_FORM } from '../../ui/form/form-parts';
import { PageHeader } from '../../ui/page-header';
import { Toasts } from '../../ui/toast';

const IDS: ExportId[] = EXPORT.contents.map((c) => c.id);

/**
 * Strumenti › Codifico › Esporta: un solo file Excel con i contenuti scelti, un foglio ciascuno.
 * Così l'utente sceglie se scaricare i prodotti, i link GS1 Digital Link o entrambi in fogli
 * separati, e può aggiungere imballi, peso variabile, marche e GLN. Percorso guidato come i moduli
 * (4): cosa esportare, cosa includere; a destra il file (fogli e righe) con il pulsante, sempre
 * visibile. Sotto, i codici a barre e i QR code in un file ZIP (in Codifico si preparano e si
 * scaricano dall'Area di Download).
 *
 * ?contenuti=fixed,links preseleziona i contenuti (dal menu «Esporta» dell'elenco prodotti e
 * dall'Accesso rapido della dashboard).
 */
@Component({
  selector: 'app-export-page',
  imports: [Icon, PageHeader, ...GUIDED_FORM],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './export-page.html',
  styleUrls: ['../catalog/catalog.css', './export-page.css'],
})
export class ExportPage {
  /** Dall'indirizzo: contenuti già scelti, separati da virgola. */
  contenuti = input<string>();

  private data = inject(ExportData);
  private catalog = inject(CatalogStore);
  private glns = inject(GlnStore);
  private toasts = inject(Toasts);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private injector = inject(Injector);

  protected readonly e = EXPORT;
  protected readonly crumbs: Crumb[] = [
    BREADCRUMB.home,
    BREADCRUMB.tools,
    { label: SECTION_HEADERS.exportHub.title },
  ];
  protected readonly fileName = datedName(EXPORT.file);

  /** Contenuti scelti dall'utente; null finché non tocca nulla (vale la preselezione). */
  private picked = signal<ExportId[] | null>(null);
  protected selected = computed(() => {
    const chosen = this.picked();
    if (chosen) return new Set(chosen);
    const fromUrl = (this.contenuti() ?? '')
      .split(',')
      .filter((id): id is ExportId => (IDS as string[]).includes(id));
    return new Set<ExportId>(fromUrl.length ? fromUrl : ['fixed']);
  });
  protected allSelected = computed(() => IDS.every((id) => this.selected().has(id)));

  /* Opzioni */
  protected details = signal(false);
  protected unassigned = signal(false);
  /** I link disattivati non si esportano mai; i link generati dai servizi a scelta. */
  protected generatedLinks = signal(true);

  protected submitted = signal(false);
  protected errorItems = computed(() =>
    this.submitted() && !this.selected().size
      ? [{ field: 'exp-fixed', label: 'Contenuti', message: EXPORT.none }]
      : [],
  );

  /** I fogli del file, nell'ordine dei contenuti; «Dettagli» subito dopo i prodotti. */
  protected sheets = computed<{ sheet: Sheet; text: string }[]>(() => {
    const s = this.selected();
    const out: { sheet: Sheet; text: string }[] = [];
    const text = (id: ExportId) => EXPORT.contents.find((c) => c.id === id)!.text;
    if (s.has('fixed')) {
      out.push({
        sheet: this.data.fixed(undefined, { unassigned: this.unassigned() }),
        text: text('fixed'),
      });
      if (this.details())
        out.push({ sheet: this.data.details(), text: EXPORT.options.details.text });
    }
    if (s.has('links'))
      out.push({
        sheet: this.data.links(undefined, { generated: this.generatedLinks() }),
        text: text('links'),
      });
    if (s.has('cases')) out.push({ sheet: this.data.cases(), text: text('cases') });
    if (s.has('variable')) out.push({ sheet: this.data.variable(), text: text('variable') });
    if (s.has('brands')) out.push({ sheet: this.data.brands(), text: text('brands') });
    if (s.has('gln')) out.push({ sheet: this.data.glns(), text: text('gln') });
    return out;
  });

  protected totalRows = computed(() => this.sheets().reduce((n, x) => n + x.sheet.rows.length, 0));

  /** Quanti elementi ha ogni contenuto, sulla card. */
  protected count(c: ExportContent): string {
    const n = {
      fixed: () => this.data.fixedRows().length,
      links: () => this.data.links(undefined, { generated: true }).rows.length,
      cases: () => this.catalog.cases().length,
      variable: () => this.catalog.variables().length,
      brands: () => this.catalog.brands().length,
      gln: () => this.glns.all().length,
    }[c.id]();
    return `${n.toLocaleString('it-IT')} ${n === 1 ? c.noun[0] : c.noun[1]}`;
  }

  protected toggle(id: ExportId): void {
    const next = new Set(this.selected());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.picked.set(IDS.filter((x) => next.has(x)));
  }

  protected toggleAll(): void {
    this.picked.set(this.allSelected() ? [] : [...IDS]);
  }

  protected rows(n: number): string {
    return n.toLocaleString('it-IT');
  }

  protected download(): void {
    this.submitted.set(true);
    if (this.errorItems().length) {
      afterNextRender(
        () => this.host.nativeElement.querySelector<HTMLElement>('#form-errors')?.focus(),
        { injector: this.injector },
      );
      return;
    }
    downloadXlsx(
      this.fileName,
      this.sheets().map((x) => x.sheet),
    );
    this.toasts.show(EXPORT.done(this.sheets().length, this.totalRows()));
  }

  protected focusFirst(): void {
    this.host.nativeElement.querySelector<HTMLElement>('#exp-fixed')?.focus();
  }

  /* ---- Codici a barre e QR code in ZIP ---- */

  protected zipKind = signal<'barcode' | 'qr'>('barcode');
  protected zipFormat = signal<'EPS' | 'PDF'>('EPS');
  protected zipReadable = signal(true);
  protected zipBrindo = signal(false);

  protected prepareZip(): void {
    this.toasts.show(EXPORT.zip.demo, 'info');
  }
}
