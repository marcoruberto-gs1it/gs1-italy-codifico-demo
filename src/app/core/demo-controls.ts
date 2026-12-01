import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { DEFAULT_STATE, DEMO_COMPANIES, DemoState, GlnAmount, legacyScenario } from './dashboard-data';
import { GlnStore } from './gln-store';

const STORAGE_KEY = 'codifico-demo:pannello';

/**
 * Lo stato scelto dal pannello demo: primo accesso o utente attivo, completezza bassa o alta,
 * visite con dati o in arrivo, una o più aziende collegate (e quella attiva). Il numero di GLN non è un'impostazione a parte: viene da GlnStore,
 * così pannello, dashboard e pagina dei GLN dicono sempre la stessa cosa.
 * Salvato in sessionStorage, come il resto della demo.
 */
@Injectable({ providedIn: 'root' })
export class DemoControls {
  private glns = inject(GlnStore);

  readonly state = signal<DemoState>(load());

  /** Aziende collegate all'utente. */
  readonly companies = computed<string[]>(() =>
    this.state().companies === 'piu' ? [...DEMO_COMPANIES] : [DEMO_COMPANIES[0]],
  );

  /** Azienda attiva: con una sola azienda collegata è sempre quella. */
  readonly activeCompany = computed(() => {
    const list = this.companies();
    return list.includes(this.state().company) ? this.state().company : list[0];
  });

  /** "uno" se l'azienda ha solo il GLN di base (le bozze contano: sono GLN creati). */
  readonly glnAmount = computed<GlnAmount>(() => (this.glns.all().some((g) => g.type !== 'Azienda') ? 'molti' : 'uno'));

  constructor() {
    effect(() => save(this.state()));
  }

  set<K extends keyof DemoState>(key: K, value: DemoState[K]): void {
    this.state.update((s) => ({ ...s, [key]: value }));
  }

  setCompany(name: string): void {
    this.set('company', name);
  }

  setGlnAmount(amount: GlnAmount): void {
    if (amount !== this.glnAmount()) this.glns.seed(amount);
  }

  /** Vecchi link ?scenario=a|b|c: impostano lo stesso stato dal pannello. */
  applyLegacy(value: string | null): void {
    const legacy = legacyScenario(value);
    if (!legacy) return;
    const { gln, ...state } = legacy;
    this.state.update((s) => ({ ...state, companies: s.companies, company: s.company, sources: s.sources }));
    this.setGlnAmount(gln);
  }

  reset(): void {
    this.state.set(DEFAULT_STATE);
  }
}

function load(): DemoState {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULT_STATE, ...(JSON.parse(raw) as Partial<DemoState>) };
  } catch {
    // Storage non disponibile o dati corrotti: si parte dallo stato predefinito.
  }
  return DEFAULT_STATE;
}

function save(state: DemoState): void {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Navigazione privata: il pannello funziona comunque, senza ricordare la scelta.
  }
}
