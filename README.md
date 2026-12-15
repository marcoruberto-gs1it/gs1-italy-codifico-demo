# GS1 Italy Codifico+ — prototipo

Prototipo di Codifico+: dashboard, prodotti a peso fisso con il GS1 Digital Link, prodotti a peso variabile, imballi, marche e GLN. È il riferimento visivo e funzionale del PRD «Redesign Frontend Piattaforma Codifico+» (versione di riferimento: tag `v1.0-prd-fornitore`).

Demo online: https://marcoruberto-gs1it.github.io/gs1-italy-codifico-demo/

Cosa è cambiato e perché: [docs/evolutive.md](docs/evolutive.md).

## Dove si cambiano le decisioni

Etichette, microcopy, tooltip e soglie stanno in un solo file: [src/app/config.ts](src/app/config.ts). Ogni blocco indica il punto del brief per il fornitore. Le scelte ancora aperte si cambiano lì:

- soglie della completezza (50% e 90%): `COMPLETENESS`;
- testo che sostituisce "il codice resta tuo": `MICROCOPY.keepHistory`;
- elenco delle guide per sezione: `MANUALS`;
- testi delle intestazioni di sezioni e schede: `SECTION_HEADERS`;
- nomi delle fonti dei dati: `DATA_SOURCES` (attuale) e `DATA_SOURCES_VARIANT` ("Allineo", variante dal pannello demo);
- importazione da file: modelli, colonne, regole e messaggi in `IMPORTS` e `IMPORT_COMMON`; il modello prodotti unico (fogli, note, nomi riconosciuti) in `PRODUCT_WORKBOOK`; accessi all'importazione dei link in `LINK_IMPORT`; pagina Importa di Strumenti in `IMPORT_HUB`;
- esportazione in Excel: contenuti, fogli, opzioni e testi in `EXPORT`;
- dashboard personalizzabile, sviluppo futuro: `DASHBOARD_LAYOUT.customizable` (spenta).

Altri testi: box di benvenuto e novità (`WELCOME`, `DL_NEWS`), link predefinito (`DEFAULT_LINK`), azioni e QR code della scheda prodotto (`PRODUCT_SHEET`), moduli di marche, imballi e peso variabile (`BRAND_FORM`, `CASE_FORM`, `VARIABLE_FORM`), tooltip (`GLOSSARY`). I colori, con i contrasti WCAG 2.1 AA, sono in [src/styles.css](src/styles.css).

Componenti comuni:
- intestazione standard con breadcrumb: `ui/page-header.ts`;
- percorso guidato di creazione e modifica, usato da tutti i moduli: `ui/form/`;
- tooltip delle sigle: `ui/info-tip.ts`;
- filtri in alto, come card: `ui/filter-overview.ts`;
- importazione da file, la stessa per tutte le sezioni: `pages/import/`; controllo del modello prodotti, foglio per foglio: `core/product-import.ts`; valori ammessi (unità, lingue, confezioni): `core/product-model.ts`;
- esportazione: fogli Excel comuni a pagina Esporta e sezioni `core/export-data.ts`, file .xlsx con più fogli, in scrittura e in lettura, `core/xlsx.ts`;
- stato degli elenchi: `ui/list-state.ts`.

## Sezioni

| Sezione | Indirizzo |
|---|---|
| Dashboard | `#/dashboard` |
| Prodotti a peso fisso, scheda, nuovo prodotto | `#/prodotti`, `#/prodotti/{gtin}/base`, `#/prodotti/nuovo` |
| Prodotti a peso variabile | `#/peso-variabile`, `#/peso-variabile/nuovo` |
| Imballi | `#/imballi`, `#/imballi/nuovo` |
| Marche | `#/marche`, `#/marche/nuova` |
| GLN | `#/gln`, `#/gln/nuovo` |
| Importazione da file | `#/strumenti/importa` (tutte), `#/prodotti/importa`, `#/imballi/importa`, `#/marche/importa`, `#/gln/importa`, `#/peso-variabile/importa` (richieste), `#/prodotti/digital-link/importa` (link GS1 Digital Link) |
| Esportazione in Excel | `#/strumenti/esporta` (più contenuti, un foglio ciascuno; `?contenuti=fixed,links` li preseleziona) e «Esporta» in ogni elenco |

## Pannello demo

In basso a sinistra, solo nel prototipo. Cambia lo stato dei dati:

- primo accesso (0 GTIN) o utente attivo;
- solo il GLN di base o molti GLN;
- completezza delle schede bassa o alta;
- una o più aziende collegate (con più aziende compare "Cambia azienda" in alto; cambia il nome, non i dati);
- visite ai contenuti con i dati o in arrivo;
- nomi delle fonti dati: "GDSN", come oggi, o "Allineo" (3.2, variante demo).

"Ripristina box chiusi" riapre il box di benvenuto e il box novità. "Ripristina la demo", nel menu utente, azzera anche dati creati, layout e box chiusi. I vecchi indirizzi `#/dashboard?scenario=a|b|c`, `#/sedi-localita/...` e `#/prodotti/nuovo?tipo=...` restano validi.

## Avvio in locale

```
npm install
npm start        # http://localhost:4200/
npm test
```
