import { Injectable, effect, signal } from '@angular/core';
import { DASHBOARD_LAYOUT } from '../../config';

const STORAGE_KEY = `codifico-demo:annunci-chiusi:${DASHBOARD_LAYOUT.demoUser}`;

/**
 * Annunci della dashboard chiusi con "Ho capito" (2.4): la scelta resta salvata per utente (nel
 * prototipo in localStorage), quindi il banner non ricompare a ogni accesso. Si riapre dalla Guida
 * con "Mostra di nuovo l'annuncio"; il video tutorial resta comunque raggiungibile.
 */
@Injectable({ providedIn: 'root' })
export class DismissedBanners {
  readonly ids = signal<string[]>(load());

  constructor() {
    effect(() => save(this.ids()));
  }

  has(id: string): boolean {
    return this.ids().includes(id);
  }

  set(id: string, dismissed: boolean): void {
    this.ids.update((list) => (dismissed ? [...new Set([...list, id])] : list.filter((x) => x !== id)));
  }

  reset(): void {
    this.ids.set([]);
  }
}

function load(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function save(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Navigazione privata: l'annuncio resta chiuso finché la pagina è aperta.
  }
}
