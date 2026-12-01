import { Injectable, computed, inject } from '@angular/core';
import { generatedLinks } from '../../core/demo-data';
import { DemoStore } from '../../core/demo-store';
import { CatalogItem, Gln, buildScenario } from '../../core/dashboard-data';
import { CatalogStore } from '../../core/catalog-store';
import { DemoControls } from '../../core/demo-controls';
import { GLN_TYPES, GlnType } from '../../core/gln-data';
import { GlnStore } from '../../core/gln-store';
import { linkTypeLabel } from '../../core/vocabulary';
import { WELCOME, completenessLevel } from '../../config';

/** Un prodotto del catalogo con il suo stato Digital Link, già calcolato. */
export interface CatalogRow extends CatalogItem {
  /** Link attivi: dell'azienda più quelli generati dai servizi (es. Brindo). 0 = senza DL. */
  linkCount: number;
  /** Tipologie dei link attivi, senza ripetizioni. */
  types: string[];
  /** Etichette per il tooltip, es. "Pagina informativa di prodotto (Brindo)". */
  typeLabels: string[];
}

/** Gli indicatori "Contenuti collegati" della card Digital Link. */
const CONTENT_INDICATORS = [
  { type: 'sustainabilityInfo', label: 'Sostenibilità' },
  { type: 'allergenInfo', label: 'Allergeni' },
  { type: 'instructions', label: 'Istruzioni d’uso' },
] as const;

const SUMMARY_TYPES: GlnType[] = [...GLN_TYPES, 'Da specificare'];

/**
 * Tutti i numeri della dashboard, ricavati dallo scenario e dallo store della demo.
 * Regole Digital Link: il perimetro sono i prodotti a peso fisso finalizzati; un prodotto ha il
 * DL se ha almeno un link attivo, compresi quelli generati da un servizio come Brindo; non ci
 * sono stati intermedi, quindi con DL + senza DL = perimetro.
 */
@Injectable()
export class DashboardModel {
  private store = inject(DemoStore);
  private places = inject(GlnStore);
  private controls = inject(DemoControls);
  private catalogStore = inject(CatalogStore);

  /** I dati della dashboard nello stato scelto dal pannello demo. */
  readonly scenario = computed(() => buildScenario(this.controls.state()));
  /** L'azienda attiva (2.4): il nome nel titolo e in La tua azienda. */
  readonly company = computed(() => this.controls.activeCompany());

  /** Catalogo con lo stato DL: per i prodotti demo dallo store, per gli altri dai mock. */
  readonly catalog = computed<CatalogRow[]>(() =>
    this.scenario().catalog.map((item) => {
      if (!item.demo) {
        return { ...item, linkCount: item.linkTypes.length, types: item.linkTypes, typeLabels: item.linkTypes.map(linkTypeLabel) };
      }
      const product = this.store.find(item.gtin)!;
      const own = this.store.activeLinksFor(item.gtin);
      const services = generatedLinks(product);
      const types = [...new Set([...own.map((l) => l.linkType), ...services.map((g) => g.linkType)])];
      const typeLabels = [
        ...new Set([
          ...own.map((l) => linkTypeLabel(l.linkType)),
          ...services.map((g) => `${linkTypeLabel(g.linkType)} (${g.service})`),
        ]),
      ];
      return { ...item, linkCount: own.length + services.length, types, typeLabels };
    }),
  );

  /* ---- Prodotti ---- */

  readonly products = computed(() => {
    const all = this.catalog();
    const capacity = this.scenario()
      .prefixes.filter((p) => p.use === 'gtin')
      .reduce((s, p) => s + p.capacity, 0);
    return {
      total: all.length,
      drafts: all.filter((p) => p.status === 'Bozza').length,
      capacity,
      saturation: capacity ? all.length / capacity : 0,
    };
  });

  /** Primo accesso (2.3): nessun GTIN registrato, la home mostra benvenuto e primi passi. */
  readonly firstAccess = computed(() => this.products().total < WELCOME.fullDashboardFrom);

  /* ---- Digital Link ---- */

  /** Il perimetro: prodotti a peso fisso finalizzati, dal più recente. */
  readonly finalized = computed(() =>
    this.catalog()
      .filter((p) => p.status === 'Finalizzato')
      .sort((a, b) => b.modified.localeCompare(a.modified)),
  );

  readonly dl = computed(() => {
    const scope = this.finalized();
    const withDl = scope.filter((p) => p.linkCount > 0);
    return {
      scope: scope.length,
      withDl: withDl.length,
      without: scope.length - withDl.length,
      coverage: scope.length ? withDl.length / scope.length : 0,
      contents: CONTENT_INDICATORS.map((c) => ({
        label: c.label,
        count: withDl.filter((p) => p.types.includes(c.type)).length,
      })),
    };
  });

  readonly stats = computed(() => {
    const s = this.scenario().stats;
    if (!s) return null;
    const top = this.catalog().find((p) => p.gtin === s.topGtin);
    return { ...s, topDescription: top?.description ?? s.topGtin };
  });

  /* ---- GLN ---- */

  /** I GLN, dallo stesso archivio della sezione GLN (le bozze escluse). */
  private glnList = computed<Gln[]>(() =>
    this.places
      .all()
      .filter((g) => g.status !== 'Bozza')
      .map((g) => ({
        gln: g.gln,
        description: g.name,
        type: g.type,
        published: g.registry === 'Visibile ai partner',
        modified: g.modified,
      })),
  );

  readonly glns = computed<Gln[]>(() => [...this.glnList()].sort((a, b) => b.modified.localeCompare(a.modified)));

  readonly glnSummary = computed(() => {
    const all = this.glnList();
    return {
      total: all.length,
      published: all.filter((g) => g.published).length,
      byType: SUMMARY_TYPES.map((type) => ({ type, count: all.filter((g) => g.type === type).length })).filter((t) => t.count),
    };
  });

  readonly legalEntity = computed(() => this.glnList().find((g) => g.type === 'Azienda') ?? null);

  /** GLN oltre a quello di base (bozze escluse, come nel resto della dashboard). */
  readonly otherGlns = computed(() => this.glnList().filter((g) => g.gln !== this.legalEntity()?.gln).length);

  /** Prefissi con l'utilizzo calcolato da catalogo e GLN. */
  readonly prefixes = computed(() =>
    this.scenario().prefixes.map((p) => {
      const codes = p.use === 'gtin' ? this.catalog().map((c) => c.gtin) : this.glnList().map((g) => g.gln);
      return { ...p, used: codes.filter((c) => c.startsWith(p.code)).length };
    }),
  );

  /* ---- Richieste in corso ---- */

  readonly changeRequests = computed(() =>
    [...this.scenario().changeRequests].sort((a, b) => b.sent.localeCompare(a.sent)),
  );
  readonly variableRequests = computed(() => this.scenario().variableRequests);
  readonly requests = computed(() => {
    const all = [...this.scenario().changeRequests, ...this.scenario().variableRequests];
    return { total: all.length, toComplete: all.filter((r) => r.status === 'Da integrare').length };
  });

  /* ---- Completezza dei dati ---- */

  /** Attributi dal meno al più compilato: in cima quello su cui conviene lavorare. */
  readonly attributes = computed(() => {
    const total = this.products().total;
    return [...this.scenario().attributes]
      .map((a) => {
        const share = total ? a.filled / total : 0;
        return { ...a, total, share, level: completenessLevel(share) };
      })
      .sort((a, b) => a.share - b.share);
  });

  /** Quanti dati sono sotto la soglia bassa (barre arancio). */
  readonly attributesLow = computed(() => this.attributes().filter((a) => a.level === 'low').length);

  /* ---- Ultimi codici registrati ---- */

  readonly recentProducts = computed(() =>
    [...this.catalog()].sort((a, b) => b.modified.localeCompare(a.modified)).slice(0, 5),
  );

  readonly recentGlns = computed(() => this.glns().slice(0, 5));

  /** Gli ultimi prodotti a peso variabile, dalla stessa fonte della sezione dedicata. */
  readonly recentVariables = computed(() =>
    [...this.catalogStore.variables()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
  );
}
