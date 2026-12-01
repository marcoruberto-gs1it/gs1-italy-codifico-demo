# GS1 Italy Codifico+ — demo GS1 Digital Link

Ambiente demo di Codifico+ che mostra la nuova funzionalità di creazione e gestione dei GS1 Digital Link di un prodotto.

Demo online: https://marcoruberto-gs1it.github.io/gs1-italy-codifico-demo/

## Dove si cambiano le decisioni

Etichette, microcopy, tooltip e soglie stanno in un solo file: [src/app/config.ts](src/app/config.ts). Ogni blocco indica il punto deciso nella call del 30/11/2026. Le scelte ancora aperte si cambiano lì:

- soglie della completezza (50% e 90%): `COMPLETENESS`;
- testo che sostituisce "il codice resta tuo": `MICROCOPY.keepHistory`;
- elenco delle guide per sezione: `MANUALS`;
- nomi delle fonti dei dati: `DATA_SOURCES` (attuale) e `DATA_SOURCES_VARIANT` ("Allineo" nella variante con i filtri in alto);
- dashboard personalizzabile, sviluppo futuro: `DASHBOARD_LAYOUT.customizable` (spenta).

Componenti comuni: intestazione standard con breadcrumb (`ui/page-header.ts`) e percorso guidato di creazione e modifica (`ui/form/`), usato da GLN e prodotti.

## Pannello demo

In basso a sinistra, solo nel prototipo. Cambia lo stato dei dati:

- primo accesso (0 GTIN) o utente attivo;
- solo il GLN di base o molti GLN;
- completezza delle schede bassa o alta;
- una o più aziende collegate (con più aziende compare "Cambia azienda" in alto; cambia il nome, non i dati);
- visite ai contenuti con i dati o in arrivo;
- filtri di Prodotti e GLN nella colonna a destra, come oggi, o in alto (3.2, da valutare).

I vecchi indirizzi `#/dashboard?scenario=a|b|c` e `#/sedi-localita/...` restano validi. "Ripristina la demo", nel menu utente, azzera anche layout e annunci chiusi.

## Avvio in locale

```
npm install
npm start        # http://localhost:4200/
npm test
```
