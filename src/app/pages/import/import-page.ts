import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  OnDestroy,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import {
  BREADCRUMB,
  Crumb,
  IMPORT_COMMON,
  IMPORTS,
  ImportId,
  ImportRowError,
  ImportTemplate,
  LINK_COLUMNS,
  LINK_IMPORT,
  PRODUCT_WORKBOOK,
  SECTION_HEADERS,
  VARIABLE_FORM,
} from '../../config';
import { CatalogStore } from '../../core/catalog-store';
import { downloadCsv, readCsv } from '../../core/csv';
import { buildScenario } from '../../core/dashboard-data';
import { DemoControls } from '../../core/demo-controls';
import { DemoStore } from '../../core/demo-store';
import { ExportData } from '../../core/export-data';
import { GlnStore } from '../../core/gln-store';
import { isValidGtin } from '../../core/gs1';
import {
  KnownProduct,
  ProductContext,
  Row,
  SheetCheck,
  checkProductFile,
  contentKey,
  linkTypeRows,
  productModelSheets,
  sampleLinkFile,
  sampleProductFile,
} from '../../core/product-import';
import { CONTENT_UNITS, findCoded, yesNoValue } from '../../core/product-model';
import { fromLinkTypeCode } from '../../core/vocabulary';
import { ReadSheet, Sheet, SheetRow, downloadXlsx, readXlsx } from '../../core/xlsx';
import { Icon, IconName } from '../../ui/icon';
import { GUIDED_FORM } from '../../ui/form/form-parts';
import { ManualLink } from '../../ui/manual-link';
import { PageHeader } from '../../ui/page-header';
import { Toasts } from '../../ui/toast';

type Stage = 'empty' | 'checking' | 'done';

interface CheckResult {
  rows: number;
  /** Righe corrette, che si importano. */
  ok: number;
  errors: ImportRowError[];
  /** Nota sotto il risultato: file di esempio, file .xls che la demo non legge. */
  note?: string;
  /** Modello prodotti e link: il risultato foglio per foglio e le colonne non riconosciute. */
  sheets?: SheetCheck[];
  warnings?: string[];
  /** Sezioni a un foglio: righe corrette di un file letto davvero, con l'intestazione. */
  valid?: string[][];
  header?: string[];
}

/** Indice di una colonna dal suo nome, senza asterisco e senza badare alle maiuscole. */
function column(header: string[], name: string): number {
  return header.findIndex((h) =>
    h.replace('*', '').trim().toLowerCase().startsWith(name.toLowerCase()),
  );
}

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPTED = /\.(xlsx|xls|csv)$/i;

/** Un CSV come foglio: l'intestazione in riga 1. */
function csvSheet(text: string): ReadSheet {
  const { header, rows } = readCsv(text);
  return {
    name: '',
    hidden: false,
    rows: [{ n: 1, cells: header }, ...rows.map((cells, i) => ({ n: i + 2, cells }))],
  };
}

/**
 * Importazione massiva, la stessa per Prodotti a peso fisso, Imballi, Marche, GLN, link GS1
 * Digital Link e peso variabile (rotte …/importa, con la sezione nei dati della rotta). Percorso
 * guidato in tre passi, con i componenti dei moduli (4): scarica il modello, compila il file,
 * caricalo e controlla. Il controllo legge davvero i file .xlsx e .csv; i .xls mostrano un esempio.
 * I prodotti usano un solo modello a più fogli (PRODUCT_WORKBOOK): Codifico riconosce fogli e
 * colonne dal nome e non considera i fogli vuoti. Si importano solo le righe corrette.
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
  private exportData = inject(ExportData);
  private controls = inject(DemoControls);
  private router = inject(Router);
  private toasts = inject(Toasts);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private injector = inject(Injector);

  protected readonly c = IMPORT_COMMON;
  protected readonly summary = PRODUCT_WORKBOOK.summary;
  protected cfg = computed(() => IMPORTS[this.importId()]);
  protected header = computed(() => SECTION_HEADERS[this.cfg().section]);
  /** Passo 2: la regola comune, poi quelle della sezione. */
  protected tips = computed<string[]>(() => [...IMPORT_COMMON.tips, ...this.cfg().tips]);
  /** Prodotti e link usano il controllo del modello prodotti. */
  private workbook = computed(() => this.importId() === 'fixed' || this.importId() === 'links');

  protected crumbs = computed<Crumb[]>(() => {
    const parent: Record<ImportId, Crumb[]> = {
      fixed: [BREADCRUMB.products, BREADCRUMB.fixed],
      cases: [BREADCRUMB.products, BREADCRUMB.cases],
      brands: [BREADCRUMB.products, BREADCRUMB.brands],
      gln: [BREADCRUMB.gln],
      links: [BREADCRUMB.products, BREADCRUMB.fixed],
      variable: [BREADCRUMB.products, BREADCRUMB.variable],
    };
    return [
      BREADCRUMB.home,
      ...parent[this.importId()],
      { label: this.importId() === 'links' ? 'Importa GS1 Digital Link' : 'Importa' },
    ];
  });

  protected file = signal<File | null>(null);
  protected stage = signal<Stage>('empty');
  protected result = signal<CheckResult | null>(null);
  protected fileError = signal('');
  protected dragging = signal(false);
  protected submitted = signal(false);
  private timer: ReturnType<typeof setTimeout> | null = null;

  protected okRows = computed(() => this.result()?.ok ?? 0);

  /** «Importa 22 prodotti»; con più fogli «Importa 68 righe»; «Importa 40 link». */
  protected primaryLabel = computed(() => {
    const r = this.stage() === 'done' ? this.result() : null;
    const n = r?.ok ?? 0;
    const read = r?.sheets?.filter((s) => s.status === 'read' && s.ok) ?? [];
    if (this.importId() === 'fixed' && read.some((s) => s.id !== 'products'))
      return PRODUCT_WORKBOOK.primary(n);
    return IMPORT_COMMON.primary(n, this.cfg().noun);
  });

  /** Nella tabella degli errori la colonna «Foglio» solo se il file ne ha più di uno. */
  protected withSheet = computed(() => (this.result()?.errors ?? []).some((e) => e.sheet));

  protected errorItems = computed(() => {
    if (!this.submitted()) return [];
    if (this.fileError()) return [{ field: 'file', label: 'File', message: this.fileError() }];
    if (!this.file() && !this.result())
      return [{ field: 'file', label: 'File', message: IMPORT_COMMON.missing }];
    if (this.stage() === 'done' && !this.okRows())
      return [{ field: 'file', label: 'File', message: IMPORT_COMMON.nothing }];
    return [];
  });

  /* ---- Passo 1: modelli ---- */

  /** Le colonne del modello della sezione (le usa anche l'esportazione dei dati esistenti). */
  private columns = computed(
    () => this.cfg().templates.find((t) => t.kind === 'template')!.columns,
  );

  protected download(t: ImportTemplate): void {
    let sheets: Sheet[] | null = null;
    if (t.workbook) {
      sheets = t.kind === 'export' ? this.exportData.productWorkbook() : productModelSheets();
    } else if (t.linkTypes) {
      const links: Sheet =
        t.kind === 'export'
          ? this.exportData.links(undefined, { generated: false })
          : { name: t.sheet ?? 'GS1 Digital Link', header: [...LINK_COLUMNS], rows: [] };
      const { name, header, note } = PRODUCT_WORKBOOK.linkTypes;
      sheets = [links, { name, header: [...header], rows: linkTypeRows(), note }];
    }
    if (sheets) {
      downloadXlsx(t.file, sheets);
      const n =
        t.kind === 'export'
          ? sheets
              .filter((s) => s.name !== PRODUCT_WORKBOOK.linkTypes.name)
              .reduce((k, s) => k + s.rows.length, 0)
          : 0;
      this.toasts.show(
        t.kind === 'export' ? `Scaricato ${t.file}: ${n} righe` : `Scaricato ${t.file}`,
      );
      return;
    }
    const columns = t.columns.length ? t.columns : this.columns();
    const rows = t.kind === 'export' ? this.existingRows() : [];
    downloadCsv(t.file, columns, rows);
    this.toasts.show(
      t.kind === 'export' ? `Scaricato ${t.file}: ${rows.length} righe` : `Scaricato ${t.file}`,
    );
  }

  /** I dati che l'azienda ha già, nelle colonne del modello (sezioni con il modello CSV). */
  private existingRows(): (string | number)[][] {
    switch (this.importId()) {
      case 'cases':
        return this.catalog
          .cases()
          .flatMap((c) =>
            c.contents.map((x) => [
              c.gtin,
              c.kind,
              x.gtin,
              x.quantity,
              c.netWeight ?? '',
              c.grossWeight ?? '',
              c.dimensions ?? '',
              c.markets.join(' '),
              c.status === 'Finalizzato' ? 'SI' : 'NO',
            ]),
          );
      case 'brands':
        return this.catalog.brands().map((b) => [b.name, b.lang]);
      case 'gln':
        return this.glns
          .all()
          .map((g) => [
            g.type,
            g.name,
            g.parent ?? '',
            g.address?.street ?? '',
            g.address?.zip ?? '',
            g.address?.city ?? '',
            g.address?.province ?? '',
            g.address?.country ?? '',
            g.registry === 'Non pubblicato' ? 'NO' : 'SI',
          ]);
      case 'variable':
        return this.catalog
          .variables()
          .map((v) => [v.name, v.codeType, v.category, v.brand ?? '', v.pack, v.quantity]);
      default:
        return [];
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

  /** "Prova con un file di esempio": per prodotti e link un file vero, controllato; per le altre sezioni un esempio. */
  protected useSample(): void {
    this.fileError.set('');
    const id = this.importId();
    if (this.workbook()) {
      this.file.set(
        new File(
          ['esempio'],
          id === 'fixed' ? 'esempio-modello-prodotti.xlsx' : 'esempio-gs1-digital-link.xlsx',
        ),
      );
      this.check({
        ...this.checkWorkbook(id === 'fixed' ? sampleProductFile() : sampleLinkFile()),
        note: IMPORT_COMMON.sampleNote,
      });
      return;
    }
    this.file.set(
      new File(
        ['esempio'],
        `esempio-${this.cfg().templates[1]?.file ?? 'import.csv'}`.replace('.csv', '.xlsx'),
      ),
    );
    this.check(this.example(IMPORT_COMMON.sampleNote));
  }

  /** Il controllo d'esempio della sezione (config.sample). */
  private example(note: string): CheckResult {
    const { rows, errors } = this.cfg().sample;
    return {
      rows,
      ok: rows - new Set(errors.map((e) => `${e.sheet}|${e.row}`)).size,
      errors,
      note,
    };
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
      void f.text().then((text) => this.check(this.checkSheets([csvSheet(text)])));
    } else if (/\.xlsx$/i.test(f.name)) {
      void f
        .arrayBuffer()
        .then((buf) => readXlsx(new Uint8Array(buf)))
        .then((sheets) => this.check(this.checkSheets(sheets)))
        .catch(() => {
          this.file.set(null);
          this.fileError.set(IMPORT_COMMON.unreadable);
        });
    } else {
      this.check(this.example(IMPORT_COMMON.xlsNote));
    }
  }

  /** Mostra "controllo in corso" per un attimo, poi il risultato (il controllo vero è sul server). */
  private check(res: CheckResult): void {
    this.cancelTimer();
    this.result.set(null);
    this.stage.set('checking');
    this.checkingRows.set(res.rows);
    this.timer = setTimeout(() => {
      this.result.set(res);
      this.stage.set('done');
      this.submitted.set(false);
    }, 900);
  }

  protected checkingRows = signal(0);

  private checkSheets(sheets: ReadSheet[]): CheckResult {
    if (this.workbook()) return this.checkWorkbook(sheets);
    // Le altre sezioni hanno un foglio: il primo con dati (il CSV, o la prima linguetta del file Excel).
    const sheet = sheets.find((s) => !s.hidden && s.rows.length);
    if (!sheet) return { rows: 0, ok: 0, errors: [] };
    // L'intestazione è la prima riga con almeno due celle (sopra può esserci una nota).
    const h = Math.max(
      0,
      sheet.rows.findIndex((r) => r.cells.filter(Boolean).length >= 2),
    );
    return this.validateTable(sheet.rows[h].cells, sheet.rows.slice(h + 1));
  }

  /** Modello prodotti (e pagina dei soli link): controllo foglio per foglio. */
  private checkWorkbook(sheets: ReadSheet[]): CheckResult {
    const w = checkProductFile(
      sheets,
      this.productContext(),
      this.importId() === 'links' ? ['links'] : undefined,
    );
    const read = w.sheets.filter((s) => s.status === 'read');
    return {
      rows: read.reduce((n, s) => n + s.rows, 0),
      ok: read.reduce((n, s) => n + s.ok, 0),
      errors: w.errors,
      sheets: w.sheets,
      warnings: w.warnings,
    };
  }

  /** Cosa sa Codifico dell'azienda: prodotti (con lingua e contenuto principali), prefissi, marche, imballi. */
  private productContext(): ProductContext {
    const scenario = buildScenario(this.controls.state());
    const products = new Map<string, KnownProduct>();
    const add = (gtin: string, status: string) => {
      const d = this.demo.find(gtin);
      const unit = d ? findCoded(CONTENT_UNITS, d.summary.netContentUnit) : undefined;
      products.set(gtin, {
        finalized: (d?.status ?? status) === 'Finalizzato',
        language: d?.summary.language,
        content: d && unit ? contentKey(d.summary.netContentValue, unit.code) : undefined,
      });
    };
    for (const p of scenario.catalog) add(p.gtin, p.status);
    // L'elenco Prodotti a peso fisso (anche i prodotti fuori dal catalogo della dashboard), se l'azienda ha già codici.
    if (scenario.catalog.length)
      for (const r of this.exportData.fixedRows()) if (!products.has(r.gtin)) add(r.gtin, r.status);
    return {
      products,
      prefixes: scenario.prefixes.filter((p) => p.use === 'gtin').map((p) => p.code),
      brands: this.catalog.brands().map((b) => b.name),
      cases: new Set(this.catalog.cases().map((c) => c.gtin)),
    };
  }

  /** Sezioni a un foglio: colonne obbligatorie, GTIN, marche già registrate, richieste a peso variabile. */
  private validateTable(header: string[], rows: SheetRow[]): CheckResult {
    const errors: ImportRowError[] = [];
    const valid: string[][] = [];
    const required = header.map((h, i) => ({ h, i })).filter((x) => x.h.trim().endsWith('*'));
    const gtinCol = header.findIndex((h) => /^GTIN/i.test(h));
    for (const { n: row, cells: r } of rows) {
      const before = errors.length;
      const empty = required.find((x) => !(r[x.i] ?? '').trim());
      if (empty) {
        errors.push({
          row,
          column: empty.h.replace('*', ''),
          problem: 'Cella vuota',
          fix: 'La colonna è obbligatoria: compilala',
        });
        continue;
      }
      const gtin = gtinCol >= 0 ? (r[gtinCol] ?? '').trim() : '';
      if (gtin && !isValidGtin(gtin)) {
        errors.push({
          row,
          column: header[gtinCol].replace('*', ''),
          problem: `GTIN non valido (${gtin})`,
          fix: 'Controlla le cifre e la cifra di controllo',
        });
      }
      const cell = (name: string) => (r[column(header, name)] ?? '').trim();
      if (this.importId() === 'brands' && cell('Marca')) {
        const twin = this.catalog.brandExists(cell('Marca'), cell('Lingua') || 'Italiano');
        if (twin)
          errors.push({
            row,
            column: 'Marca',
            problem: `Esiste già («${twin.name}»)`,
            fix: 'Togli la riga: maiuscole e minuscole non fanno una marca nuova',
          });
      }
      if (this.importId() === 'variable' && errors.length === before) {
        const e = this.variableRowError(r, header);
        if (e) errors.push({ row, ...e });
      }
      if (errors.length === before) valid.push(r);
    }
    return { rows: rows.length, ok: valid.length, errors, valid, header };
  }

  /** Una richiesta a peso variabile: tipo di codice, categoria dell'elenco, marca registrata. */
  private variableRowError(r: string[], header: string[]): Omit<ImportRowError, 'row'> | null {
    const cell = (name: string) => (r[column(header, name)] ?? '').trim();
    const type = cell('Tipo di codice').toLowerCase();
    if (!['prezzo', 'peso', 'con il prezzo', 'con il peso'].includes(type)) {
      return {
        column: 'Tipo di codice',
        problem: `Valore non valido («${cell('Tipo di codice')}»)`,
        fix: 'Scrivi prezzo o peso',
      };
    }
    const category = cell('Categoria');
    if (!VARIABLE_FORM.categories.some((c) => c.toLowerCase() === category.toLowerCase())) {
      return {
        column: 'Categoria',
        problem: `Categoria non prevista («${category}»)`,
        fix: 'Usa una categoria dell’elenco, per esempio Gastronomia',
      };
    }
    const brand = cell('Marca');
    if (brand && !this.catalog.brands().some((b) => b.name.toLowerCase() === brand.toLowerCase())) {
      return {
        column: 'Marca',
        problem: `Marca non registrata («${brand}»)`,
        fix: 'Registrala in Marche o lascia la cella vuota',
      };
    }
    return null;
  }

  /** Righe corrette del file del peso variabile: una richiesta ciascuna, «In verifica». */
  private applyVariable(rows: string[][], header: string[]): number {
    for (const r of rows) {
      const cell = (name: string) => (r[column(header, name)] ?? '').trim();
      const category = VARIABLE_FORM.categories.find(
        (c) => c.toLowerCase() === cell('Categoria').toLowerCase(),
      )!;
      const brand =
        this.catalog.brands().find((b) => b.name.toLowerCase() === cell('Marca').toLowerCase())
          ?.name ?? null;
      this.catalog.addVariable({
        name: cell('Nome del prodotto'),
        codeType: cell('Tipo di codice').toLowerCase().includes('peso') ? 'peso' : 'prezzo',
        category,
        brand,
        pack: cell('Tipo di confezione') || VARIABLE_FORM.packs[0],
        quantity: cell('Quantità'),
      });
    }
    return rows.length;
  }

  /**
   * Link corretti: nuovi o aggiornamento di quelli con lo stesso tipo e lingua. Entrano nella demo
   * solo i link dei prodotti della demo (gli altri prodotti non hanno la tab Digital Link).
   */
  private applyLinks(rows: Row[]): { created: number; updated: number } {
    let created = 0;
    let updated = 0;
    for (const r of rows) {
      const gtin = r['GTIN'];
      if (!this.demo.find(gtin)) continue;
      const linkType = fromLinkTypeCode(r['Tipo di link']);
      const lang = r['Lingua'].toLowerCase();
      const url = r['URL'];
      const active = yesNoValue(r['Attivo'] ?? '') !== false;
      const makeDefault = yesNoValue(r['Predefinito'] ?? '') === true;
      const twin = this.demo
        .linksOf(gtin)
        .links.find((l) => l.linkType === linkType && l.lang.toLowerCase() === lang);
      if (twin) {
        this.demo.updateLinkOf(gtin, twin.id, { url, active }, makeDefault && active);
        updated++;
      } else {
        const entry = this.demo.addLinkTo(gtin, { linkType, lang, url, active });
        if (makeDefault && active) this.demo.setDefaultLinkOf(gtin, entry.id);
        created++;
      }
    }
    return { created, updated };
  }

  /* ---- Riepilogo per foglio ---- */

  protected sheetIcon(s: SheetCheck): IconName {
    if (s.status !== 'read') return 'minus-circle';
    return s.ok < s.rows ? 'alert-circle' : 'check-circle';
  }

  protected sheetText(s: SheetCheck): string {
    const t = this.summary;
    switch (s.status) {
      case 'empty':
        return t.empty;
      case 'unknown':
        return t.unknown;
      case 'elsewhere':
        return `${t.rows(s.rows)}. ${t.elsewhere}`;
      case 'read': {
        const main =
          s.ok < s.rows
            ? `${t.rows(s.rows)}: ${t.split(s.ok, s.rows - s.ok)}`
            : `${t.rows(s.rows)} ${t.allOk}`;
        return s.generated ? `${main}. ${t.generated(s.generated)}` : main;
      }
    }
  }

  /** Niente da importare e nessun foglio da importare altrove: il file va rifatto dal modello. */
  protected noSheet = computed(() => {
    const r = this.result();
    return !!r && !r.rows && !r.sheets?.some((s) => s.status === 'elsewhere');
  });

  protected downloadReport(): void {
    const r = this.result();
    if (!r) return;
    const sheet = this.withSheet();
    downloadCsv(
      'report-errori-importazione.csv',
      [...(sheet ? ['Foglio'] : []), 'Riga', 'Colonna', 'Problema', 'Come correggere'],
      r.errors.map((e) => [...(sheet ? [e.sheet ?? ''] : []), e.row, e.column, e.problem, e.fix]),
    );
  }

  protected focusFile(): void {
    this.host.nativeElement.querySelector<HTMLElement>('#imp-file')?.focus();
  }

  protected size(bytes: number): string {
    return bytes < 1024 * 1024
      ? `${Math.max(1, Math.round(bytes / 1024))} KB`
      : `${(bytes / 1024 / 1024).toFixed(1).replace('.', ',')} MB`;
  }

  /* ---- Azione ---- */

  protected submit(): void {
    this.submitted.set(true);
    if (this.errorItems().length || this.stage() !== 'done') {
      afterNextRender(
        () => this.host.nativeElement.querySelector<HTMLElement>('#form-errors')?.focus(),
        { injector: this.injector },
      );
      return;
    }
    const r = this.result()!;
    const id = this.importId();
    // Link, marche e richieste a peso variabile entrano davvero nella demo; per il resto la demo non cambia i dati.
    if (r.sheets) {
      const read = r.sheets.filter((s) => s.status === 'read' && s.ok);
      const links = read.filter((s) => s.id === 'links').flatMap((s) => s.valid);
      const applied = this.applyLinks(links);
      if (id === 'links') {
        this.toasts.show(LINK_IMPORT.done(links.length - applied.updated, applied.updated));
      } else {
        const parts = read.map((s) => {
          const def = PRODUCT_WORKBOOK.sheets.find((d) => d.id === s.id)!;
          return `${s.ok.toLocaleString('it-IT')} ${s.ok === 1 ? def.noun[0] : def.noun[1]}`;
        });
        this.toasts.show(PRODUCT_WORKBOOK.done(parts, applied.created + applied.updated > 0));
      }
    } else if (id === 'variable' && r.valid?.length && r.header) {
      const n = this.applyVariable(r.valid, r.header);
      this.toasts.show(
        `${n} ${n === 1 ? 'richiesta inviata' : 'richieste inviate'} a GS1 Italy: le trovi nell’elenco «In verifica»`,
      );
    } else if (id === 'brands' && r.valid?.length && r.header) {
      const h = r.header;
      for (const row of r.valid) {
        const cell = (name: string) => (row[column(h, name)] ?? '').trim();
        this.catalog.addBrand(cell('Marca'), cell('Lingua') || 'Italiano');
      }
      this.toasts.show(
        `${r.valid.length} ${r.valid.length === 1 ? 'marca registrata' : 'marche registrate'}: le trovi nell’elenco`,
      );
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
