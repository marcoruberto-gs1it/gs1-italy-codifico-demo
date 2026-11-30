import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { MAIN_PRODUCT } from './core/demo-data';
import { GLN_SECTION } from './config';
import { DemoStore } from './core/demo-store';

/**
 * Prima di aprire una scheda prodotto imposta il prodotto corrente nello store, così tutte le
 * tab lavorano subito sul GTIN giusto. Un GTIN che non è nella demo riporta all'elenco.
 */
const selectProductGuard: CanActivateFn = (route) => {
  const store = inject(DemoStore);
  return store.select(route.paramMap.get('gtin') ?? '') || inject(Router).parseUrl('/prodotti');
};

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    title: 'Benvenuto in Codifico · Codifico+',
    loadComponent: () => import('./pages/dashboard/dashboard-page').then((m) => m.DashboardPage),
  },
  {
    path: 'prodotti',
    title: 'Prodotti a peso fisso · Codifico+',
    loadComponent: () => import('./pages/products/products-page').then((m) => m.ProductsPage),
  },
  {
    path: 'gln',
    title: `${GLN_SECTION.pageTitle} · Codifico+`,
    loadComponent: () => import('./pages/places/places-page').then((m) => m.PlacesPage),
  },
  {
    path: 'gln/nuovo',
    title: `${GLN_SECTION.createLabel} · Codifico+`,
    loadComponent: () => import('./pages/places/place-form-page').then((m) => m.PlaceFormPage),
  },
  {
    path: 'gln/:gln',
    title: `Scheda GLN · Codifico+`,
    loadComponent: () => import('./pages/places/place-page').then((m) => m.PlacePage),
  },
  {
    path: 'gln/:gln/modifica',
    title: `Modifica GLN · Codifico+`,
    loadComponent: () => import('./pages/places/place-form-page').then((m) => m.PlaceFormPage),
  },
  // Vecchi indirizzi della sezione "Sedi e località", usati nei documenti precedenti.
  { path: 'sedi-localita', pathMatch: 'full', redirectTo: 'gln' },
  { path: 'sedi-localita/nuova', pathMatch: 'full', redirectTo: 'gln/nuovo' },
  { path: 'sedi-localita/:gln', pathMatch: 'full', redirectTo: 'gln/:gln' },
  { path: 'sedi-localita/:gln/modifica', pathMatch: 'full', redirectTo: 'gln/:gln/modifica' },
  // 4 Percorso guidato: nuovo prodotto (?tipo=peso-fisso|imballo|peso-variabile) e bozza da completare.
  {
    path: 'prodotti/nuovo',
    title: 'Nuovo prodotto · Codifico+',
    loadComponent: () => import('./pages/product-form/product-form-page').then((m) => m.ProductFormPage),
  },
  {
    path: 'prodotti/:gtin/modifica',
    title: 'Modifica prodotto · Codifico+',
    loadComponent: () => import('./pages/product-form/product-form-page').then((m) => m.ProductFormPage),
  },
  { path: 'prodotti/:gtin', pathMatch: 'full', redirectTo: 'prodotti/:gtin/base' },
  {
    path: 'prodotti/:gtin/:tab',
    title: 'Scheda prodotto · Codifico+',
    canActivate: [selectProductGuard],
    loadComponent: () => import('./pages/product/product-page').then((m) => m.ProductPage),
  },
  // Catalogo degli stati dei componenti: solo con ng serve, non nella build pubblicata.
  ...(typeof ngDevMode === 'undefined' || ngDevMode
    ? [
        {
          path: 'stati/tipologia-link',
          title: 'Stati del selettore Tipologia · Codifico+',
          loadComponent: () =>
            import('./pages/dev/link-type-states-page').then((m) => m.LinkTypeStatesPage),
        },
      ]
    : []),
  { path: '**', redirectTo: '' },
];
