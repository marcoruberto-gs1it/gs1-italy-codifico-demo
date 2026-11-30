# GS1 Italy Codifico+ — demo GS1 Digital Link

Ambiente demo di Codifico+ che mostra la nuova funzionalità di creazione e gestione dei GS1 Digital Link di un prodotto.

Demo online: https://marcoruberto-gs1it.github.io/gs1-italy-codifico-demo/

## Dove si cambiano le decisioni

Etichette, microcopy, tooltip e soglie stanno in un solo file: [src/app/config.ts](src/app/config.ts). Ogni blocco indica il punto delle soluzioni nate dai feedback del 25-30/11/2026: per esempio la voce di menu GLN e la sua posizione, le soglie della completezza (50% e 90%), la welcome box fino al primo GTIN, la tipologia del primo link.

## Pannello demo

In basso a sinistra, solo nel prototipo. Cambia lo stato dei dati:

- primo accesso (0 GTIN) o utente attivo;
- solo il GLN di base o molti GLN;
- completezza delle schede bassa o alta;
- visite ai contenuti con i dati o in arrivo.

I vecchi indirizzi `#/dashboard?scenario=a|b|c` restano validi. "Ripristina la demo", nel menu utente, azzera anche layout e annunci chiusi.

## Avvio in locale

```
npm install
npm start        # http://localhost:4200/
npm test
```
