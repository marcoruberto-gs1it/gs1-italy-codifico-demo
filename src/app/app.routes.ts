import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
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
  // Importazione massiva: la stessa pagina per ogni sezione, scelta con i dati della rotta.
  // Prima delle rotte con un parametro (es. marche/:id), che altrimenti prenderebbero "importa".
  // Strumenti › Codifico: tutte le importazioni e l'esportazione in Excel.
  { path: 'strumenti/importa', title: 'Importa · Codifico+', loadComponent: () => import('./pages/import/import-hub-page').then((m) => m.ImportHubPage) },
  { path: 'strumenti/esporta', title: 'Esporta · Codifico+', loadComponent: () => import('./pages/export/export-page').then((m) => m.ExportPage) },
  { path: 'prodotti/importa', title: 'Importa prodotti a peso fisso · Codifico+', data: { importId: 'fixed' }, loadComponent: () => import('./pages/import/import-page').then((m) => m.ImportPage) },
  { path: 'imballi/importa', title: 'Importa imballi · Codifico+', data: { importId: 'cases' }, loadComponent: () => import('./pages/import/import-page').then((m) => m.ImportPage) },
  { path: 'marche/importa', title: 'Importa marche · Codifico+', data: { importId: 'brands' }, loadComponent: () => import('./pages/import/import-page').then((m) => m.ImportPage) },
  { path: 'prodotti/digital-link/importa', title: 'Importa link GS1 Digital Link · Codifico+', data: { importId: 'links' }, loadComponent: () => import('./pages/import/import-page').then((m) => m.ImportPage) },
  { path: 'peso-variabile/importa', title: 'Importa prodotti a peso variabile · Codifico+', data: { importId: 'variable' }, loadComponent: () => import('./pages/import/import-page').then((m) => m.ImportPage) },
  { path: 'gln/importa', title: 'Importa GLN · Codifico+', data: { importId: 'gln' }, loadComponent: () => import('./pages/import/import-page').then((m) => m.ImportPage) },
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
  // Prodotti a peso variabile, Imballi e Marche: elenco, scheda e percorso guidato (2.7, 2.8, 4).
  {
    path: 'peso-variabile',
    title: 'Prodotti a peso variabile · Codifico+',
    loadComponent: () => import('./pages/variable/variable-list-page').then((m) => m.VariableListPage),
  },
  {
    path: 'peso-variabile/nuovo',
    title: 'Nuovo prodotto a peso variabile · Codifico+',
    loadComponent: () => import('./pages/variable/variable-form-page').then((m) => m.VariableFormPage),
  },
  {
    path: 'peso-variabile/:id',
    title: 'Scheda prodotto a peso variabile · Codifico+',
    loadComponent: () => import('./pages/variable/variable-page').then((m) => m.VariablePage),
  },
  {
    path: 'imballi',
    title: 'Imballi · Codifico+',
    loadComponent: () => import('./pages/cases/cases-page').then((m) => m.CasesPage),
  },
  {
    path: 'imballi/nuovo',
    title: 'Nuovo imballo · Codifico+',
    loadComponent: () => import('./pages/cases/case-form-page').then((m) => m.CaseFormPage),
  },
  {
    path: 'imballi/:gtin',
    title: 'Scheda imballo · Codifico+',
    loadComponent: () => import('./pages/cases/case-page').then((m) => m.CasePage),
  },
  {
    path: 'imballi/:gtin/modifica',
    title: 'Modifica imballo · Codifico+',
    loadComponent: () => import('./pages/cases/case-form-page').then((m) => m.CaseFormPage),
  },
  {
    path: 'marche',
    title: 'Marche · Codifico+',
    loadComponent: () => import('./pages/brands/brands-page').then((m) => m.BrandsPage),
  },
  {
    path: 'marche/nuova',
    title: 'Nuova marca · Codifico+',
    loadComponent: () => import('./pages/brands/brand-form-page').then((m) => m.BrandFormPage),
  },
  {
    path: 'marche/:id',
    title: 'Scheda marca · Codifico+',
    loadComponent: () => import('./pages/brands/brand-page').then((m) => m.BrandPage),
  },
  {
    path: 'marche/:id/modifica',
    title: 'Modifica marca · Codifico+',
    loadComponent: () => import('./pages/brands/brand-form-page').then((m) => m.BrandFormPage),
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
