import { ChangeDetectionStrategy, Component, ElementRef, Injector, OnDestroy, afterNextRender, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { BREADCRUMB, Crumb, IMPORT_COMMON, IMPORTS, ImportId, ImportRowError, ImportTemplate, SECTION_HEADERS } from '../../config';
import { CatalogStore } from '../../core/catalog-store';
import { downloadCsv, readCsv } from '../../core/csv';
import { buildScenario } from '../../core/dashboard-data';
import { DemoControls } from '../../core/demo-controls';
import { DemoStore } from '../../core/demo-store';
import { GlnStore } from '../../core/gln-store';
import { isValidGtin } from '../../core/gs1';
import { Icon } from '../../ui/icon';
import { GUIDED_FORM } from '../../ui/form/form-parts';
import { ManualLink } from '../../ui/manual-link';
import { PageHeader } from '../../ui/page-header';
import { Toasts } from '../../ui/toast';

type Stage = 'empty' | 'checking' | 'done';

interface CheckResult {
  rows: number;
  errors: ImportRowError[];
  /** Risultato di esempio (file Excel o "Prova con un file di esempio"). */
  example: boolean;
  /** Righe corrette di un CSV letto davvero. */
  valid?: string[][];
}

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPTED = /\.(xlsx|xls|csv)$/i;

/**
 * Importazione massiva, la stessa per Prodotti a peso fisso, Imballi, Marche e GLN (rotte
 * …/importa, con la sezione nei dati della rotta). Percorso guidato in tre passi, con i componenti
 * dei moduli (4): scarica il modello, compila il file, caricalo e controlla. Il controllo legge
 * davvero i file CSV; per i file Excel, che nella demo non vengono letti, mostra un esempio.
 * Si importano solo le righe corrette; per le altre c'è il report degli errori.
 */
@Component({
  selector: 'app-import-page',
  imports: [Icon, PageHeader, ManualLink, ...GUIDED_FORM],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './import-page.html',
  styleUrls: ['../catalog/catalog.css', './import-page.css'],
})
export class ImportPage implements OnDestroy {
  /** Dai dati della rotta: quale sezione si importa. */
  importId = input.required<ImportId>();

  private catalog = inject(CatalogStore);
  private demo = inject(DemoStore);
  private glns = inject(GlnStore);
  private controls = inject(DemoControls);
  private router = inject(Router);
  private toasts = inject(Toasts);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private injector = inject(Injector);

  protected readonly c = IMPORT_COMMON;
  protected cfg = computed(() => IMPORTS[this.importId()]);
  protected header = computed(() => SECTION_HEADERS[this.cfg().section]);

  protected crumbs = computed<Crumb[]>(() => {
    const parent: Record<ImportId, Crumb[]> = {
      fixed: [BREADCRUMB.products, BREADCRUMB.fixed],
      cases: [BREADCRUMB.products, BREADCRUMB.cases],
      brands: [BREADCRUMB.products, BREADCRUMB.brands],
      gln: [BREADCRUMB.gln],
    };
    return [BREADCRUMB.home, ...parent[this.importId()], { label: 'Importa' }];
  });

  protected file = signal<File | null>(null);
  protected stage = signal<Stage>('empty');
  protected result = signal<CheckResult | null>(null);
  protected fileError = signal('');
  protected dragging = signal(false);
  protected submitted = signal(false);
  private timer: ReturnType<typeof setTimeout> | null = null;

  protected okRows = computed(() => {
    const r = this.result();
    return r ? r.rows - new Set(r.errors.map((e) => e.row)).size : 0;
  });

  protected primaryLabel = computed(() => IMPORT_COMMON.primary(this.stage() === 'done' ? this.okRows() : 0, this.cfg().noun));

  protected errorItems = computed(() => {
    if (!this.submitted()) return [];
    if (this.fileError()) return [{ field: 'file', label: 'File', message: this.fileError() }];
    if (!this.file() && !this.result()) return [{ field: 'file', label: 'File', message: IMPORT_COMMON.missing }];
    if (this.stage() === 'done' && !this.okRows()) return [{ field: 'file', label: 'File', message: IMPORT_COMMON.nothing }];
    return [];
  });

  /* ---- Passo 1: modelli ---- */

  /** Le colonne del modello della sezione (le usa anche l'esportazione dei dati esistenti). */
  private columns = computed(() => this.cfg().templates.find((t) => t.kind === 'template')!.columns);

  protected download(t: ImportTemplate): void {
    const columns = t.columns.length ? t.columns : this.columns();
    const rows = t.kind === 'export' ? this.existingRows() : [];
    downloadCsv(t.file, columns, rows);
    this.toasts.show(t.kind === 'export' ? `Scaricato ${t.file}: ${rows.length} righe` : `Scaricato ${t.file}`);
  }

  /** I dati che l'azienda ha già, nelle colonne del modello. */
  private existingRows(): (string | number)[][] {
    switch (this.importId()) {
      case 'fixed':
        return buildScenario(this.controls.state()).catalog.map((p) => {
          const d = this.demo.find(p.gtin);
          const [value, unit] = (d?.netContent ?? '').split(' ');
          return [p.gtin, p.description, d?.brand ?? '', value ?? '', unit ?? '', d?.category ?? '', 'Italia', p.status === 'Finalizzato' ? 'SI' : 'NO'];
        });
      case 'cases':
        return this.catalog.cases().flatMap((c) =>
          c.contents.map((x) => [c.gtin, c.kind, x.gtin, x.quantity, c.netWeight ?? '', c.grossWeight ?? '', c.dimensions ?? '', c.markets.join(' '), c.status === 'Finalizzato' ? 'SI' : 'NO']),
        );
      case 'brands':
        return this.catalog.brands().map((b) => [b.name, b.lang]);
      case 'gln':
        return this.glns
          .all()
          .map((g) => [g.type, g.name, g.parent ?? '', g.address?.street ?? '', g.address?.zip ?? '', g.address?.city ?? '', g.address?.province ?? '', g.address?.country ?? '', g.registry === 'Non pubblicato' ? 'NO' : 'SI']);
    }
  }

  /* ---- Passo 3: file e controllo ---- */

  protected onFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const f = input.files?.[0];
    input.value = '';
    if (f) this.accept(f);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    const f = event.dataTransfer?.files?.[0];
    if (f) this.accept(f);
  }

  protected onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  /** "Prova con un file di esempio": il controllo di esempio della sezione, senza file. */
  protected useSample(): void {
    this.fileError.set('');
    this.file.set(new File(['esempio'], `esempio-${this.cfg().templates[1]?.file ?? 'import.csv'}`.replace('.csv', '.xlsx')));
    this.check(() => ({ rows: this.cfg().sample.rows, errors: this.cfg().sample.errors, example: true }));
  }

  protected removeFile(): void {
    this.cancelTimer();
    this.file.set(null);
    this.result.set(null);
    this.stage.set('empty');
    this.fileError.set('');
  }

  private accept(f: File): void {
    this.fileError.set('');
    if (!ACCEPTED.test(f.name)) {
      this.fileError.set(IMPORT_COMMON.wrongType);
      return;
    }
    if (f.size > MAX_BYTES) {
      this.fileError.set(IMPORT_COMMON.tooBig);
      return;
    }
    this.file.set(f);
    if (/\.csv$/i.test(f.name)) {
      void f.text().then((text) => this.check(() => this.validateCsv(text)));
    } else {
      this.check(() => ({ rows: this.cfg().sample.rows, errors: this.cfg().sample.errors, example: true }));
    }
  }

  /** Mostra "controllo in corso" per un attimo, poi il risultato (il controllo vero è sul server). */
  private check(run: () => CheckResult): void {
    this.cancelTimer();
    this.result.set(null);
    this.stage.set('checking');
    const res = run();
    this.checkingRows.set(res.rows);
    this.timer = setTimeout(() => {
      this.result.set(res);
      this.stage.set('done');
      this.submitted.set(false);
    }, 900);
  }

  protected checkingRows = signal(0);

  /** Controllo vero dei file CSV: colonne obbligatorie, GTIN, marche già registrate. */
  private validateCsv(text: string): CheckResult {
    const { header, rows } = readCsv(text);
    const errors: ImportRowError[] = [];
    const valid: string[][] = [];
    const required = header.map((h, i) => ({ h, i })).filter((x) => x.h.trim().endsWith('*'));
    rows.forEach((r, k) => {
      const row = k + 2;
      const before = errors.length;
      const empty = required.find((x) => !(r[x.i] ?? '').trim());
      if (empty) {
        errors.push({ row, column: empty.h.replace('*', ''), problem: 'Cella vuota', fix: 'La colonna è obbligatoria: compilala' });
        return;
      }
      const gtinCol = header.findIndex((h) => /^GTIN/i.test(h));
      const gtin = gtinCol >= 0 ? (r[gtinCol] ?? '').trim() : '';
      if (gtin && !isValidGtin(gtin)) {
        errors.push({ row, column: header[gtinCol].replace('*', ''), problem: `GTIN non valido (${gtin})`, fix: 'Controlla le cifre e la cifra di controllo' });
      }
      if (this.importId() === 'brands' && r[0]) {
        const twin = this.catalog.brandExists(r[0], r[1] || 'Italiano');
        if (twin) errors.push({ row, column: 'Marca', problem: `Esiste già («${twin.name}»)`, fix: 'Togli la riga: maiuscole e minuscole non fanno una marca nuova' });
      }
      if (errors.length === before) valid.push(r);
    });
    return { rows: rows.length, errors, example: false, valid };
  }

  protected downloadReport(): void {
    const r = this.result();
    if (!r) return;
    downloadCsv(
      'report-errori-importazione.csv',
      ['Riga', 'Colonna', 'Problema', 'Come correggere'],
      r.errors.map((e) => [e.row, e.column, e.problem, e.fix]),
    );
  }

  protected focusFile(): void {
    this.host.nativeElement.querySelector<HTMLElement>('#imp-file')?.focus();
  }

  protected size(bytes: number): string {
    return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
  }

  /* ---- Azione ---- */

  protected submit(): void {
    this.submitted.set(true);
    if (this.errorItems().length || this.stage() !== 'done') {
      afterNextRender(() => this.host.nativeElement.querySelector<HTMLElement>('#form-errors')?.focus(), { injector: this.injector });
      return;
    }
    const r = this.result()!;
    // Le marche di un CSV vero si aggiungono davvero all'elenco; per il resto la demo non cambia i dati.
    if (this.importId() === 'brands' && r.valid?.length) {
      r.valid.forEach(([name, lang]) => this.catalog.addBrand(name, lang || 'Italiano'));
      this.toasts.show(`${r.valid.length} ${r.valid.length === 1 ? 'marca registrata' : 'marche registrate'}: le trovi nell’elenco`);
    } else {
      this.toasts.show(this.cfg().done(this.okRows()));
    }
    void this.router.navigateByUrl(this.cfg().back);
  }

  private cancelTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
  }

  ngOnDestroy(): void {
    this.cancelTimer();
  }

}
