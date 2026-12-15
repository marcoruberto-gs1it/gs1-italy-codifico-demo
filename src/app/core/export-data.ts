import { Injectable, inject } from '@angular/core';
import { DETAIL_COLUMNS, EXPORT, IMPORTS, ImportId } from '../config';
import { Brand, CaseRecord, VariableRecord } from './catalog-data';
import { CatalogStore } from './catalog-store';
import { buildScenario } from './dashboard-data';
import { generatedLinks } from './demo-data';
import { DemoControls } from './demo-controls';
import { DemoStore, generatedLinkId, isActive } from './demo-store';
import { FIXED_PRODUCTS, FixedProductRow, OTHER_LANGUAGES } from './fixed-products';
import {
  CONTENT_UNITS,
  Coded,
  DEFAULT_LANGUAGE,
  NO,
  SIZE_UNITS,
  WEIGHT_UNITS,
  YES,
  codedText,
  findPackaging,
  unitFromDemo,
} from './product-model';
import { GlnRecord } from './gln-data';
import { GlnStore } from './gln-store';
import { checkDigit } from './gs1';
import { linkTypeLabel, toLinkTypeCode } from './vocabulary';
import { Sheet, datedName, downloadXlsx } from './xlsx';

export interface FixedOptions {
  /** Anche i GTIN liberi dei prefissi (per i prefissi a 7 cifre, i primi 1.000). */
  unassigned?: boolean;
}

export interface LinkOptions {
  /** Anche i link generati dai servizi di GS1 Italy (Brindo). I link disattivati non si esportano. */
  generated?: boolean;
}

const UNASSIGNED_PER_PREFIX = 1000;

/** Le colonne del modello di importazione di una sezione. */
function templateColumns(id: ImportId): string[] {
  return IMPORTS[id].templates.find((t) => t.kind === 'template')!.columns;
}

/** Data ISO come la leggono gli utenti: 20/10/2026. */
function date(iso: string): string {
  return iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : '';
}

const yesNo = (v: boolean) => (v ? 'SI' : 'NO');

/**
 * I fogli dell'esportazione in Excel, gli stessi nella pagina Esporta e nelle sezioni.
 * Le prime colonne sono quelle del modello di importazione della sezione, nello stesso ordine;
 * in fondo ci sono le colonne informative (stato, date, conteggi). Così il file si può correggere
 * e reimportare (per il peso variabile, come nuove richieste a GS1 Italy).
 */
@Injectable({ providedIn: 'root' })
export class ExportData {
  private demo = inject(DemoStore);
  private catalog = inject(CatalogStore);
  private glnStore = inject(GlnStore);
  private controls = inject(DemoControls);

  /** Scarica i fogli in un file Excel con la data di oggi nel nome; restituisce il nome del file. */
  download(base: string, sheets: Sheet[]): string {
    const file = datedName(base);
    downloadXlsx(file, sheets);
    return file;
  }

  /** I prodotti dell'elenco, con stato e descrizione aggiornati dallo store per quelli della demo. */
  fixedRows(): FixedProductRow[] {
    return FIXED_PRODUCTS.map((r) => {
      const p = this.demo.find(r.gtin);
      return p ? { ...r, status: p.status, description: p.description, modified: p.modified } : r;
    });
  }

  /* ---- Prodotti a peso fisso ---- */

  /**
   * Foglio «Prodotti»: le 30 colonne del modello prodotti, con i dati della lingua principale,
   * poi le colonne informative. Per i prodotti fuori dalla demo ci sono solo i dati dell'elenco.
   */
  fixed(rows: FixedProductRow[] = this.fixedRows(), opts: FixedOptions = {}): Sheet {
    const columns = templateColumns('fixed');
    const header = [
      'GTIN',
      ...columns.slice(1),
      'Stato',
      'Fonte dei dati',
      'GS1 Digital Link (link attivi)',
      'Data modifica',
    ];
    const data = rows.map((r) => {
      const p = this.demo.find(r.gtin);
      const s = p?.summary;
      const unit = (list: Coded[], u?: string) => {
        const c = u ? unitFromDemo(list, u) : undefined;
        return c ? codedText(c) : '';
      };
      const values: Record<string, string> = {
        'Categoria GPC': s?.gpcCode ?? '',
        Contenuto: s?.netContentValue ?? '',
        'Unità misura contenuto': unit(CONTENT_UNITS, s?.netContentUnit),
        Lingua: s?.language ?? (r.description ? DEFAULT_LANGUAGE : ''),
        Marca: p?.brand ?? '',
        Sottomarca: s?.subBrand ?? '',
        'Tipologia di prodotto': s?.productType ?? '',
        'Variante prodotto': s?.productVariant ?? '',
        'Descrizione prodotto': r.description,
        'Sito web': s?.site ?? '',
        'Peso netto': s?.netWeight?.value ?? '',
        'Peso lordo': s?.grossWeight?.value ?? '',
        'Unità misura peso': unit(WEIGHT_UNITS, (s?.netWeight ?? s?.grossWeight)?.unit),
        Profondità: s?.depth?.value ?? '',
        Larghezza: s?.width?.value ?? '',
        Altezza: s?.height?.value ?? '',
        'Unità misura dimensioni': unit(SIZE_UNITS, (s?.depth ?? s?.width ?? s?.height)?.unit),
        'Tipo confezione': s ? (findPackaging(s.packagingType) ?? s.packagingType) : '',
        'Paesi di vendita': r.markets.join(','),
        Finalizzato: r.status === 'Finalizzato' ? YES : NO,
        'Stato GTIN': r.status === 'Cancellato' ? 'inactive' : 'active',
      };
      return [
        r.gtin,
        ...columns.slice(1).map((c) => values[c.replace('*', '')] ?? ''),
        r.status,
        r.source,
        this.activeLinkCount(r.gtin),
        date(r.modified),
      ];
    });
    if (opts.unassigned) {
      for (const gtin of this.unassignedGtins(rows))
        data.push([gtin, ...columns.slice(1).map(() => ''), 'Non attribuito', '', '', '']);
    }
    return { name: EXPORT.sheets.fixed, header, rows: data };
  }

  /**
   * Foglio «Dettagli per lingua»: i dati della scheda nelle lingue oltre a quella principale, che
   * sta nel foglio «Prodotti». Così il file si reimporta senza righe doppie.
   */
  details(rows: FixedProductRow[] = this.fixedRows()): Sheet {
    const gtins = new Set(rows.map((r) => r.gtin));
    const data = OTHER_LANGUAGES.filter((d) => gtins.has(d.gtin)).map((d) => [
      d.gtin,
      d.lang,
      d.brand,
      d.subBrand ?? '',
      d.productType,
      d.variant ?? '',
      d.description,
      '',
      d.site ?? '',
    ]);
    return { name: EXPORT.sheets.details, header: [...DETAIL_COLUMNS], rows: data };
  }

  /**
   * I dati che l'azienda ha già, nel formato del modello prodotti («Parti dai tuoi codici»):
   * prodotti, altre lingue e link attivi dell'azienda; solo i fogli che hanno righe.
   */
  productWorkbook(): Sheet[] {
    return [this.fixed(), this.details(), this.links(undefined, { generated: false })].filter(
      (s, i) => i === 0 || s.rows.length,
    );
  }

  /**
   * GTIN liberi dei prefissi per i prodotti, in ordine: per i prefissi a 7 cifre i primi 1.000
   * (come in Codifico), per gli altri tutti quelli del prefisso.
   */
  unassignedGtins(rows: FixedProductRow[] = this.fixedRows()): string[] {
    const used = new Set([...rows.map((r) => r.gtin), ...this.catalog.cases().map((c) => c.gtin)]);
    const prefixes = buildScenario(this.controls.state()).prefixes.filter((p) => p.use === 'gtin');
    const out: string[] = [];
    for (const { code } of prefixes) {
      const refDigits = 12 - code.length;
      const limit = code.length === 7 ? UNASSIGNED_PER_PREFIX : 10 ** refDigits;
      let found = 0;
      for (let ref = 0; ref < 10 ** refDigits && found < limit; ref++) {
        const body = code + String(ref).padStart(refDigits, '0');
        const gtin = body + checkDigit(body);
        if (used.has(gtin)) continue;
        out.push(gtin);
        found++;
      }
    }
    return out;
  }

  /* ---- GS1 Digital Link ---- */

  links(
    gtins: string[] = this.fixedRows().map((r) => r.gtin),
    opts: LinkOptions = { generated: true },
  ): Sheet {
    const header = [
      ...templateColumns('links'),
      'Nome del tipo di link',
      'Descrizione prodotto',
      'Origine',
    ];
    const description = new Map(this.fixedRows().map((r) => [r.gtin, r.description]));
    const data: (string | number)[][] = [];
    for (const gtin of gtins) {
      const { links, defaultLinkId } = this.demo.linksOf(gtin);
      const p = this.demo.find(gtin);
      const generated = opts.generated && p ? generatedLinks(p) : [];
      // Senza link attivi dell'azienda, il predefinito è il primo link generato sul solo GTIN.
      const onGtin = generated.find((g) => !g.qualifier);
      const def = links.some(isActive) || !onGtin ? defaultLinkId : generatedLinkId(onGtin);
      for (const l of links.filter(isActive)) {
        data.push([
          gtin,
          toLinkTypeCode(l.linkType),
          l.lang,
          l.url,
          l.id === def ? YES : NO,
          YES,
          linkTypeLabel(l.linkType),
          description.get(gtin) ?? '',
          'Azienda',
        ]);
      }
      for (const g of generated) {
        const origin = g.note ? `${g.service}, ${g.note}` : g.service;
        data.push([
          gtin,
          toLinkTypeCode(g.linkType),
          g.lang,
          g.url,
          generatedLinkId(g) === def ? YES : NO,
          YES,
          linkTypeLabel(g.linkType),
          description.get(gtin) ?? '',
          origin,
        ]);
      }
    }
    return { name: EXPORT.sheets.links, header, rows: data };
  }

  /** Link attivi del prodotto, dell'azienda e generati dai servizi (come nell'elenco prodotti). */
  activeLinkCount(gtin: string): number {
    const p = this.demo.find(gtin);
    return this.demo.linkCountFor(gtin) + (p ? generatedLinks(p).length : 0);
  }

  /* ---- Imballi, peso variabile, marche, GLN ---- */

  /** Una riga per prodotto contenuto, come nel modello: gli imballi misti hanno più righe. */
  cases(items: CaseRecord[] = this.catalog.cases()): Sheet {
    const header = [
      ...templateColumns('cases'),
      'Descrizione prodotto contenuto',
      'Stato',
      'Data modifica',
    ];
    const data = items.flatMap((c) =>
      c.contents.map((x) => [
        c.gtin,
        c.kind,
        x.gtin,
        x.quantity,
        c.netWeight ?? '',
        c.grossWeight ?? '',
        c.dimensions ?? '',
        c.markets.join(', '),
        yesNo(c.status === 'Finalizzato'),
        x.description,
        c.status,
        date(c.modified),
      ]),
    );
    return { name: EXPORT.sheets.cases, header, rows: data };
  }

  /** Come il modello delle richieste, poi chiave GS1, stato e data. */
  variable(items: VariableRecord[] = this.catalog.variables()): Sheet {
    const header = [...templateColumns('variable'), 'Chiave GS1', 'Stato', 'Data'];
    const data = items.map((v) => [
      v.name,
      v.codeType,
      v.category,
      v.brand ?? '',
      v.pack,
      v.quantity,
      v.code ?? 'In attesa',
      v.status,
      date(v.date),
    ]);
    return { name: EXPORT.sheets.variable, header, rows: data };
  }

  brands(items: Brand[] = this.catalog.brands()): Sheet {
    const header = [...templateColumns('brands'), 'Prodotti in bozza', 'Prodotti finalizzati'];
    return {
      name: EXPORT.sheets.brands,
      header,
      rows: items.map((b) => [b.name, b.lang, b.drafts, b.finalized]),
    };
  }

  glns(items: GlnRecord[] = this.glnStore.all()): Sheet {
    const header = ['GLN', ...templateColumns('gln'), 'Stato', 'Registro GS1', 'Data modifica'];
    const data = items.map((g) => [
      g.gln,
      g.type,
      g.name,
      g.parent ?? '',
      g.address?.street ?? '',
      g.address?.zip ?? '',
      g.address?.city ?? '',
      g.address?.province ?? '',
      g.address?.country ?? '',
      yesNo(g.registry !== 'Non pubblicato'),
      g.status,
      g.registry,
      date(g.modified),
    ]);
    return { name: EXPORT.sheets.gln, header, rows: data };
  }
}
