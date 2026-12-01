import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { Brand, CaseRecord, SEED_BRANDS, SEED_CASES, SEED_VARIABLES, VariableRecord } from './catalog-data';
import { DemoControls } from './demo-controls';

const STORAGE_KEY = 'codifico-demo:catalogo';

interface Saved {
  brands: Brand[];
  cases: CaseRecord[];
  variables: VariableRecord[];
  /** Modifiche ai dati di esempio (es. un imballo in bozza finalizzato), per chiave. */
  brandEdits: Record<string, Partial<Brand>>;
  caseEdits: Record<string, Partial<CaseRecord>>;
}

const EMPTY: Saved = { brands: [], cases: [], variables: [], brandEdits: {}, caseEdits: {} };

/**
 * Marche, imballi e prodotti a peso variabile della demo: i dati di esempio più quelli creati
 * dall'utente. Al primo accesso (pannello demo) i dati di esempio non ci sono: l'azienda è nuova.
 * Salvato in sessionStorage, come il resto della demo; "Ripristina la demo" lo azzera.
 */
@Injectable({ providedIn: 'root' })
export class CatalogStore {
  private controls = inject(DemoControls);
  private saved = signal<Saved>(load());

  private seeded = computed(() => this.controls.state().access !== 'primo');

  readonly brands = computed<Brand[]>(() =>
    [...this.saved().brands, ...(this.seeded() ? SEED_BRANDS : [])].map((b) => ({ ...b, ...this.saved().brandEdits[b.id] })),
  );

  readonly cases = computed<CaseRecord[]>(() =>
    [...this.saved().cases, ...(this.seeded() ? SEED_CASES : [])].map((c) => ({ ...c, ...this.saved().caseEdits[c.gtin] })),
  );

  readonly variables = computed<VariableRecord[]>(() => [...this.saved().variables, ...(this.seeded() ? SEED_VARIABLES : [])]);

  constructor() {
    effect(() => save(this.saved()));
  }

  brand(id: string): Brand | undefined {
    return this.brands().find((b) => b.id === id);
  }

  caseOf(gtin: string): CaseRecord | undefined {
    return this.cases().find((c) => c.gtin === gtin);
  }

  variable(id: string): VariableRecord | undefined {
    return this.variables().find((v) => v.id === id);
  }

  /** Esiste già una marca con lo stesso nome nella stessa lingua, senza badare alle maiuscole? */
  brandExists(name: string, lang: string, exceptId?: string): Brand | undefined {
    const key = name.trim().toLocaleLowerCase('it');
    return this.brands().find((b) => b.id !== exceptId && b.lang === lang && b.name.toLocaleLowerCase('it') === key);
  }

  addBrand(name: string, lang: string): Brand {
    const b: Brand = { id: `n${Date.now()}`, name: name.trim(), lang, drafts: 0, finalized: 0, created: today() };
    this.saved.update((s) => ({ ...s, brands: [b, ...s.brands] }));
    return b;
  }

  updateBrand(id: string, patch: Partial<Brand>): void {
    this.saved.update((s) =>
      s.brands.some((b) => b.id === id)
        ? { ...s, brands: s.brands.map((b) => (b.id === id ? { ...b, ...patch } : b)) }
        : { ...s, brandEdits: { ...s.brandEdits, [id]: { ...s.brandEdits[id], ...patch } } },
    );
  }

  /** Crea o aggiorna un imballo (le modifiche ai dati di esempio restano a parte). */
  saveCase(record: CaseRecord): void {
    this.saved.update((s) => {
      if (s.cases.some((c) => c.gtin === record.gtin)) {
        return { ...s, cases: s.cases.map((c) => (c.gtin === record.gtin ? record : c)) };
      }
      if (SEED_CASES.some((c) => c.gtin === record.gtin)) {
        return { ...s, caseEdits: { ...s.caseEdits, [record.gtin]: record } };
      }
      return { ...s, cases: [record, ...s.cases] };
    });
  }

  addVariable(record: Omit<VariableRecord, 'id' | 'code' | 'status' | 'date'>): VariableRecord {
    const v: VariableRecord = { ...record, id: `n${Date.now()}`, code: null, status: 'In verifica', date: today() };
    this.saved.update((s) => ({ ...s, variables: [v, ...s.variables] }));
    return v;
  }

  /** Prossimo GTIN-13 libero per un imballo misto, sul prefisso degli esempi. */
  nextMixedGtin(): string {
    const used = new Set(this.cases().map((c) => c.gtin));
    for (let n = 826; ; n += 7) {
      const base = `80320890${String(n).padStart(4, '0')}`;
      const gtin = base + checkDigit(base);
      if (!used.has(gtin)) return gtin;
    }
  }

  reset(): void {
    this.saved.set(EMPTY);
  }
}

function checkDigit(digits: string): number {
  const sum = [...digits].reverse().reduce((s, d, i) => s + Number(d) * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

function load(): Saved {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) return { ...EMPTY, ...(JSON.parse(raw) as Partial<Saved>) };
  } catch {
    // Storage non disponibile o dati corrotti: si parte dai dati di esempio.
  }
  return EMPTY;
}

function save(s: Saved): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // Navigazione privata: le modifiche valgono finché la pagina resta aperta.
  }
}
