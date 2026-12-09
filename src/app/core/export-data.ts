import { Injectable, inject } from '@angular/core';
import { EXPORT, IMPORTS, ImportId, VARIABLE_FORM } from '../config';
import { Brand, CaseRecord, VariableRecord } from './catalog-data';
import { CatalogStore } from './catalog-store';
import { buildScenario } from './dashboard-data';
import { generatedLinks } from './demo-data';
import { DemoControls } from './demo-controls';
import { DemoStore, generatedLinkId, isActive } from './demo-store';
import { FIXED_PRODUCTS, FixedProductRow } from './fixed-products';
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
  /** Anche i link disattivati (Attivo NO). */
  inactive?: boolean;
  /** Anche i link generati dai servizi di GS1 Italy (Brindo). */
  generated?: boolean;
}

const UNASSIGNED_PER_PREFIX = 1000;
const MARKETS: Record<string, string> = { IT: 'Italia', US: 'Stati Uniti' };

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
 * e reimportare. Il peso variabile non ha modello: ogni codice è una richiesta a GS1 Italy.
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

  fixed(rows: FixedProductRow[] = this.fixedRows(), opts: FixedOptions = {}): Sheet {
    const header = ['GTIN', ...templateColumns('fixed').slice(1), 'Stato', 'Fonte dei dati', 'Link GS1 Digital Link attivi', 'Data modifica'];
    const data = rows.map((r) => {
      const p = this.demo.find(r.gtin);
      const [value, unit] = (p?.netContent ?? '').split(' ');
      return [
        r.gtin,
        r.description,
        p?.brand ?? '',
        value ?? '',
        unit ?? '',
        p?.category ?? '',
        r.markets.map((m) => MARKETS[m] ?? m).join(', '),
        yesNo(r.status === 'Finalizzato'),
        r.status,
        r.source,
        this.activeLinkCount(r.gtin),
        date(r.modified),
      ];
    });
    if (opts.unassigned) {
      for (const gtin of this.unassignedGtins(rows)) data.push([gtin, '', '', '', '', '', '', '', 'Non attribuito', '', '', '']);
    }
    return { name: EXPORT.sheets.fixed, header, rows: data };
  }

  /** Foglio «Dettagli»: i dati della scheda per lingua, per i prodotti che li hanno. */
  details(rows: FixedProductRow[] = this.fixedRows()): Sheet {
    const header = ['GTIN', 'Lingua', 'Marca', 'Sottomarca', 'Tipologia di prodotto', 'Variante prodotto', 'Descrizione prodotto', 'URL dell’immagine', 'Sito web'];
    const data = rows
      .filter((r) => r.description)
      .map((r) => {
        const p = this.demo.find(r.gtin);
        return [r.gtin, 'Italiano', p?.brand ?? '', '', p?.category ?? '', '', p?.salesName || r.description, '', ''];
      });
    return { name: EXPORT.sheets.details, header, rows: data };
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

  /* ---- Link GS1 Digital Link ---- */

  links(gtins: string[] = this.fixedRows().map((r) => r.gtin), opts: LinkOptions = { generated: true }): Sheet {
    const header = [...templateColumns('links'), 'Nome del tipo di link', 'Descrizione prodotto', 'Origine'];
    const description = new Map(this.fixedRows().map((r) => [r.gtin, r.description]));
    const data: (string | number)[][] = [];
    for (const gtin of gtins) {
      const { links, defaultLinkId } = this.demo.linksOf(gtin);
      const p = this.demo.find(gtin);
      const generated = opts.generated && p ? generatedLinks(p) : [];
      // Senza link attivi dell'azienda, il predefinito è il primo link generato sul solo GTIN.
      const onGtin = generated.find((g) => !g.qualifier);
      const def = links.some(isActive) || !onGtin ? defaultLinkId : generatedLinkId(onGtin);
      for (const l of links) {
        if (!isActive(l) && !opts.inactive) continue;
        data.push([gtin, toLinkTypeCode(l.linkType), l.lang, l.url, yesNo(l.id === def), yesNo(isActive(l)), linkTypeLabel(l.linkType), description.get(gtin) ?? '', 'Azienda']);
      }
      for (const g of generated) {
        const origin = g.note ? `${g.service}, ${g.note}` : g.service;
        data.push([gtin, toLinkTypeCode(g.linkType), g.lang, g.url, yesNo(generatedLinkId(g) === def), 'SI', linkTypeLabel(g.linkType), description.get(gtin) ?? '', origin]);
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
    const header = [...templateColumns('cases'), 'Descrizione prodotto contenuto', 'Stato', 'Data modifica'];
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

  variable(items: VariableRecord[] = this.catalog.variables()): Sheet {
    const header = ['Chiave GS1', 'Stato', 'Nome', 'Tipo di codice', 'Categoria', 'Marca', 'Tipo di confezione', 'Quantità indicativa', 'Data'];
    const data = items.map((v) => [
      v.code ?? 'In attesa',
      v.status,
      v.name,
      VARIABLE_FORM.codeTypeLabel[v.codeType],
      v.category,
      v.brand ?? 'Senza marca',
      v.pack,
      v.quantity,
      date(v.date),
    ]);
    return { name: EXPORT.sheets.variable, header, rows: data };
  }

  brands(items: Brand[] = this.catalog.brands()): Sheet {
    const header = [...templateColumns('brands'), 'Prodotti in bozza', 'Prodotti finalizzati'];
    return { name: EXPORT.sheets.brands, header, rows: items.map((b) => [b.name, b.lang, b.drafts, b.finalized]) };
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
