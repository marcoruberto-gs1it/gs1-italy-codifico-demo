import { Injectable, computed, effect, signal } from '@angular/core';
import { BoxId, DASHBOARD_LAYOUT } from '../../config';

export interface LayoutState {
  /** Ordine dei riquadri sotto la sintesi. */
  order: BoxId[];
  hidden: BoxId[];
  compact: BoxId[];
}

const STORAGE_KEY = `codifico-demo:layout-dashboard:${DASHBOARD_LAYOUT.demoUser}`;

const defaultState = (): LayoutState => ({ order: [...DASHBOARD_LAYOUT.defaultOrder], hidden: [], compact: [] });

/**
 * Layout della dashboard scelto dall'utente con "Personalizza". Le schede di sintesi in alto
 * restano fisse; qui c'è solo l'ordine dei riquadri sotto, quali sono compattati e quali nascosti.
 * Si salva per utente: in produzione nel profilo, nel prototipo in localStorage.
 *
 * Con DASHBOARD_LAYOUT.customizable a false (2.1, layout fisso) vale sempre il layout predefinito:
 * un layout salvato in precedenza non si legge.
 */
@Injectable({ providedIn: 'root' })
export class DashboardLayout {
  readonly state = signal<LayoutState>(load());

  /** Il layout è diverso da quello predefinito: "Ripristina layout" ha qualcosa da fare. */
  readonly changed = computed(() => JSON.stringify(this.state()) !== JSON.stringify(defaultState()));

  constructor() {
    effect(() => save(this.state()));
  }

  isHidden(id: BoxId): boolean {
    return this.state().hidden.includes(id);
  }

  isCompact(id: BoxId): boolean {
    return this.state().compact.includes(id);
  }

  toggleHidden(id: BoxId): void {
    this.state.update((s) => ({ ...s, hidden: toggle(s.hidden, id) }));
  }

  toggleCompact(id: BoxId): void {
    this.state.update((s) => ({ ...s, compact: toggle(s.compact, id) }));
  }

  /**
   * Scambia il riquadro con il precedente o il successivo fra quelli presenti in pagina
   * (`present`): un riquadro senza contenuti, come Richieste in corso senza richieste, non conta.
   * Restituisce la nuova posizione (da 1) fra i presenti, oppure null se non si può spostare.
   */
  move(id: BoxId, dir: -1 | 1, present: BoxId[]): number | null {
    const visible = this.state().order.filter((b) => present.includes(b));
    const i = visible.indexOf(id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= visible.length) return null;
    const other = visible[j];
    this.state.update((s) => {
      const order = [...s.order];
      const a = order.indexOf(id);
      const b = order.indexOf(other);
      [order[a], order[b]] = [order[b], order[a]];
      return { ...s, order };
    });
    return j + 1;
  }

  reset(): void {
    this.state.set(defaultState());
  }
}

function toggle(list: BoxId[], id: BoxId): BoxId[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

/** Stato salvato, ripulito da riquadri sconosciuti; i riquadri nuovi vanno in fondo. */
function load(): LayoutState {
  if (!DASHBOARD_LAYOUT.customizable) return defaultState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const s = JSON.parse(raw) as Partial<LayoutState>;
      const known = (list: unknown): BoxId[] =>
        Array.isArray(list) ? list.filter((x): x is BoxId => DASHBOARD_LAYOUT.defaultOrder.includes(x as BoxId)) : [];
      const order = [...new Set(known(s.order))];
      return {
        order: [...order, ...DASHBOARD_LAYOUT.defaultOrder.filter((b) => !order.includes(b))],
        hidden: known(s.hidden),
        compact: known(s.compact),
      };
    }
  } catch {
    // Storage non disponibile o dati corrotti: layout predefinito.
  }
  return defaultState();
}

function save(state: LayoutState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Navigazione privata: il layout vale finché la pagina resta aperta.
  }
}
