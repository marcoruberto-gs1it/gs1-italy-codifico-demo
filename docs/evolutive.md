# Codifico+ – evolutive del prototipo

Il prototipo Codifico+ è il riferimento visivo e funzionale del PRD «Redesign Frontend Piattaforma Codifico+» (ticket 5764). Qui sono raccolte le modifiche al prototipo, con il perché e i requisiti per lo sviluppo.

- Demo: https://marcoruberto-gs1it.github.io/gs1-italy-codifico-demo/
- Versione di riferimento del PRD: tag `v1.0-prd-fornitore`.

## Modifiche dopo la call del 30/11/2026

La call del 30/11/2026 ha deciso come rivedere il prototipo a partire dai feedback raccolti dal 25 al 30/11/2026; dopo la call sono arrivate alcune integrazioni. Questa sezione dice cosa è cambiato nel prototipo e perché, ed è pronta per il ticket al fornitore insieme agli appunti della call.

Ogni punto ha uno stato:
- **Deciso**: implementato nel prototipo.
- **Variante demo**: nel prototipo ci sono le due versioni, si sceglie dal pannello demo.
- **Da verificare**, **Futuro**, **Fuori perimetro**: nessuna modifica.

I testi, le etichette, i tooltip e le soglie stanno in un solo file del prototipo, `src/app/config.ts`. Le scelte ancora aperte si cambiano lì, in un punto solo.

### Cosa resta com’è

- Il look & feel, chiaro e immediato.
- Le schede di sintesi con i grafici in alto.
- La gestione delle richieste PV e il pannello Guida. Nel pannello si aggiunge solo l’elenco delle guide (2.6).
- Il tracciamento dei codici e la sezione «Visite ai contenuti».
- Le spiegazioni e il percorso guidato per creare i GLN, che diventa il modello per tutti i moduli (4).
- Il flusso di aggiunta dei link del GS1 Digital Link. Cambiano solo i testi del link predefinito (3.1).

### Le modifiche in breve

| § | Modifica | Stato |
|---|---|---|
| 1.1 | La sezione si chiama «GLN» ovunque, subito accanto a Prodotti | Deciso |
| 1.2 | GLN di base e «Altri N GLN creati» | Deciso |
| 1.3 | Tooltip accessibili su sigle e concetti tecnici | Deciso |
| 2.1 | Layout fisso della dashboard, senza «Personalizza» | Deciso |
| 2.2 | Completezza subito sotto le schede di sintesi | Deciso |
| 2.3 | Semaforo della completezza | Deciso, soglie iniziali |
| 2.4 | Box «Tre passi per iniziare», chiudibile | Deciso |
| 2.5 | Box «Arriva il GS1 Digital Link», per tutti, chiudibile | Deciso |
| 2.6 | Video tutorial, Guida e guide per sezione | Deciso, guide da definire |
| 2.7 | Intestazione standard di ogni sezione e scheda | Deciso |
| 2.8 | Breadcrumb | Deciso |
| 2.9 | Microcopy | Deciso, un testo provvisorio |
| 3.1 | Testo del link predefinito | Deciso |
| 3.2 | Filtri in alto, come card, in tutti gli elenchi; nome della fonte «Allineo» | Deciso (filtri), variante demo (nome) |
| 4 | Stessi componenti per creazione e modifica; niente box dentro box | Deciso |
| – | Sezioni Marche, Imballi, Prodotti a peso variabile | Integrazione |
| – | Scheda prodotto: «Altre azioni» e microcopy accanto al QR code | Integrazione |
| – | Importazione massiva da file in Prodotti, Imballi, Marche e GLN | Integrazione |
| – | Importazione dei link GS1 Digital Link da file (Excel); via API in futuro | Integrazione |
| – | Un solo modello prodotti al posto di «semplice» ed «esteso»: fogli facoltativi, fogli e colonne riconosciuti dal nome | Integrazione |
| – | Esportazione in Excel: prodotti, link GS1 Digital Link e altri contenuti in fogli separati; Esporta in tutte le sezioni | Integrazione |
| – | Allineamento grafico di campi, card e pulsanti | Integrazione |
| – | Accessibilità: contrasti WCAG 2.1 AA | Integrazione |
| 5 | Pannello demo | Solo prototipo |

### 1. Menu e GLN

**1.1 Voce di menu «GLN» – Deciso**
- La sezione si chiama «GLN» in menu, titoli, breadcrumb, tab e messaggi. «Sedi e località» non c’è più.
- La voce è la terza fra le sezioni del menu (Prefissi, Prodotti, GLN), subito accanto a Prodotti. Il sottomenu ha «Visualizza i GLN» e «+ Nuovo GLN».
- Gli indirizzi diventano `/gln`, `/gln/nuovo` e `/gln/{codice}`; i vecchi indirizzi portano ai nuovi.
- Perché: è il termine con cui gli utenti cercano la sezione, perché lo usano i certificatori (per esempio IFS).
- Nella pagina GLN non c’è più il blocco «Cosa sono i GLN». Una spiegazione breve sta sotto il titolo, nell’intestazione standard (2.7): «Il GLN è il codice GS1 che identifica un soggetto, come la tua azienda o un suo reparto, oppure un luogo, come un magazzino, un punto vendita o un furgone. Clienti, fornitori e trasportatori lo usano in ordini, fatture e consegne.» I tipi di GLN restano spiegati nel modulo «Nuovo GLN», con schede ed esempi, e nel tooltip accanto al titolo.

**1.2 GLN in dashboard – Deciso**
- Nel riquadro «La tua azienda» c’è il GLN di base, con la definizione «Il GLN che identifica la tua azienda come soggetto giuridico».
- Sotto, «Altri N GLN creati» porta all’elenco completo, da cui si aggiungono nuovi GLN. Con un solo GLN si vede solo quello di base.
- Requisito: il conteggio esclude il GLN di base e le bozze.

**1.3 Tooltip – Deciso**
- Icona «i» con tooltip su tutte le sigle e i concetti tecnici: GLN, GTIN, GS1 Digital Link, tipo di link, fonte dati, link predefinito.
- In homepage un tooltip sul GLN di base spiega a cosa serve e perché è già assegnato: molti utenti se lo trovano senza averlo chiesto.
- Requisiti da chiedere al fornitore:
  - il testo è nel codice, legato all’icona con `aria-describedby`;
  - si apre al focus da tastiera, al passaggio del mouse e al tocco;
  - si chiude con Esc (WCAG 1.4.13);
  - l’icona ha come nome accessibile la domanda, per esempio «Cos’è il link predefinito?».

### 2. Dashboard

**2.1 Layout – Deciso**
- Layout uguale per tutti: schede di sintesi fisse in alto, CTA sempre visibili. Il pulsante «Personalizza» non c’è.
- La dashboard personalizzabile è uno sviluppo futuro. Nel prototipo c’è una prima versione, spenta in config (`DASHBOARD_LAYOUT.customizable`).

**2.2 Ordine dei blocchi – Deciso**
- Sotto le schede di sintesi vengono, nell’ordine:
  1. Completezza delle schede prodotto;
  2. GS1 Digital Link nel dettaglio;
  3. Richieste in corso;
  4. Ultimi codici registrati.
- Perché: la completezza è il blocco su cui l’azienda può agire subito.

**2.3 Completezza delle schede (semaforo) – Deciso**
- Le barre sono arancio, gialle o blu secondo la copertura del dato. Soglie iniziali: sotto 50% arancio, 50-89% giallo, da 90% blu (`COMPLETENESS`).
- Accanto alla barra c’è la percentuale scritta e, sotto soglia, un’icona di avviso: il colore non è mai l’unica informazione.
- Dalla barra arancio un link porta ai prodotti a cui manca quel dato, per esempio «Aggiungi immagini».

**2.4 Box «Tre passi per iniziare» – Deciso**
- Il box è visibile finché l’azienda non ha un GTIN registrato, oppure finché l’utente non lo chiude con la X. La chiusura resta salvata; nel prototipo è in localStorage, dentro try/catch.
- Il titolo della home mostra il nome dell’azienda attiva («Benvenuto in Codifico,» seguito dal nome) e sostituisce «Benvenuto nel futuro del tuo codice!».
- I tre passi:
  1. «Non ripartire da zero», con «Importa storico» (principale) e «Aggiungi codici singoli».
  2. «Diventa Pro in 5 minuti», con «Scopri i trucchi in 60 secondi».
  3. «Risposte rapide ai tuoi dubbi», con le guide per sezione.
- Niente emoji: solo icone della libreria.

**2.5 Box «Arriva il GS1 Digital Link» – Deciso**
- Visibile a tutti gli utenti, con la stessa X, la stessa chiusura persistente e lo stesso stile del box di benvenuto.
- Senza prodotti finalizzati l’azione principale è il video, perché non c’è ancora un prodotto da collegare.

**2.6 Tutorial e guide – Deciso**
- «Video tutorial» e «Guida» sono affiancati in home e restano sempre visibili, anche dopo la chiusura dei box.
- Il pannello Guida elenca le guide per sezione. I link sono segnaposto e la suddivisione è da definire (`MANUALS`).

**2.7 Intestazione standard di ogni sezione – Deciso**
- Un solo componente, uguale in ogni sezione e scheda: breadcrumb, titolo, testo che spiega la sezione, link alla guida della sezione e azioni a destra.
- Dove è applicato:
  - sezioni: Prodotti a peso fisso, Prodotti a peso variabile, Imballi, Marche, GLN;
  - schede: prodotto, imballo, peso variabile, marca, GLN;
  - tutti i moduli.
- Nella tab Digital Link della scheda prodotto il link porta alla guida del GS1 Digital Link. Testi in `SECTION_HEADERS`.

**2.8 Breadcrumb – Deciso**
- In tutte le pagine sotto la Dashboard, per esempio Dashboard › Prodotti › Prodotti a peso fisso › Scheda prodotto.
- Ogni livello è cliccabile; l’ultimo è la pagina corrente, con `aria-current="page"`.
- Da decidere: «Prodotti» è un gruppo del menu senza pagina propria. Nel prototipo porta all’elenco dei prodotti a peso fisso.

**2.9 Microcopy – Deciso**
- «il codice resta tuo» non c’è più: i codici sono concessi in licenza. Il testo provvisorio è «così lo storico non si perde» (`MICROCOPY.keepHistory`).
- «censiti» diventa «registrati» in tutta l’interfaccia.

### 3. Prodotti e GS1 Digital Link

**3.1 Testo del link predefinito – Deciso**
- Il campo «Destinazione Principale» diventa «Link predefinito».
- Testo di aiuto: «Destinazione utilizzata in assenza di un link più specifico per la lingua dell’utente o per il tipo di informazione richiesto.»
- Tooltip: «È la destinazione principale associata al prodotto. Viene utilizzata quando non è disponibile una destinazione più specifica, ad esempio un contenuto nella lingua dell’utente o un tipo di informazione richiesto espressamente.»
- La stessa parola compare nell’etichetta in tabella, nella nota sul QR code e nella conferma di disattivazione.

**3.2 Filtri e fonte dati – Deciso, con una variante demo**
- Dopo la call i filtri sono sempre in alto, come card, in tutti gli elenchi: prodotti a peso fisso, prodotti a peso variabile, imballi, marche, GLN. La colonna di filtri a destra non c’è più.
- Ogni card è un gruppo di filtri (per esempio Stato, GS1 Digital Link, Fonte dei dati) con:
  - la barra che mostra le proporzioni;
  - un pulsante per valore, con il numero di elementi; il pulsante premuto filtra la tabella e lo dice anche agli screen reader (`aria-pressed`).
- Sopra le card c’è il totale e, con un filtro attivo, «N filtri attivi · N in elenco» con «Mostra tutti».
- Le card stanno in una griglia di tre colonne, larghe uguali in ogni sezione: due colonne sul tablet, una sul telefono.
- Il filtro GDSN compare solo se l’azienda ha prodotti dal GDSN.
- Resta una variante nel pannello demo: le fonti col nome del servizio, «Allineo» al posto di «GDSN», coerente con «Immagino» (`DATA_SOURCES_VARIANT`).

### 4. Coerenza visiva – Deciso

- Creazione e modifica usano gli stessi componenti in tutte le sezioni, sul modello del percorso guidato dei GLN:
  - passi numerati;
  - scelta del tipo con schede ed esempi;
  - campi che cambiano in base al tipo;
  - codice visibile prima di salvare;
  - riepilogo degli errori con il link a ogni campo;
  - una sola azione principale.
- I moduli che lo usano: GLN (tipo di GLN), imballo (omogeneo o misto), prodotto a peso variabile (con il prezzo o con il peso), prodotto a peso fisso, marca.
- Niente box dentro box: le card delle schede stanno direttamente sullo sfondo e le tab sono sottolineate. I moduli sono un unico riquadro bianco.
- Da chiedere al fornitore: il design system (componenti, palette, tipografia), da far revisionare alla Comunicazione prima di applicarlo.

### Integrazioni

**Sezioni Marche, Imballi e Prodotti a peso variabile**
- Le tre sezioni hanno ciascuna elenco, scheda e modulo, e seguono 2.7, 2.8 e 4.
- **Marche**:
  - elenco con lingua, prodotti in bozza e finalizzati, «Modifica» e «Duplica»;
  - scheda della marca;
  - modulo «Nuova marca». Una marca che differisce solo per maiuscole e minuscole non è nuova: il modulo lo segnala.
- **Imballi**:
  - elenco con tipo, stato e contenuto;
  - scheda con codice, contenuto, peso e dimensioni, paesi di vendita;
  - modulo con il tipo: omogeneo ha un GTIN-14 (indicatore e GTIN del prodotto contenuto), misto ha un GTIN-13. Le quantità si cambiano con − e +.
- **Prodotti a peso variabile**:
  - elenco con chiave GS1, stato, tipo di codice e categoria;
  - scheda del prodotto;
  - richiesta con le regole d’uso e il tipo di codice («Con il prezzo» o «Con il peso»). Il codice lo assegna GS1 Italy dopo la verifica.

**Scheda prodotto**
- In alto a destra ci sono due CTA: «Genera barcode/QR code» e «Altre azioni». «Altre azioni» apre «Crea variante di prodotto» e «Crea imballo».
- Accanto al QR code in anteprima:
  - il titolo «QR Code Standard GS1»;
  - il link «Controlla con l’anteprima cosa vedranno i consumatori scansionando il QR code»;
  - il pulsante «Scarica / Configura QR».
- Il menu ⌄ delle righe (elenco prodotti e ultimi codici in dashboard) fa le stesse cose: «Crea variante» e «Crea imballo» aprono i moduli già compilati. «Crea imballo» è disattivato sui prodotti in bozza, perché un imballo contiene solo prodotti finalizzati.

**Importazione massiva**
- In Prodotti a peso fisso, Prodotti a peso variabile, Imballi, Marche e GLN c’è «Importa» accanto a «Esporta»; negli elenchi vuoti c’è «Importa da file» accanto all’azione principale. Anche il passo «Importa storico» del box di benvenuto porta qui.
- La pagina usa tutta la larghezza: modelli e area di caricamento senza spazi vuoti a destra.
- La pagina segue il percorso guidato dei moduli (4), in tre passi:
  1. **Scarica il modello**: card con i modelli della sezione. Per i prodotti: «Parti dai tuoi codici» (esporta i dati che hai già nel formato del modello) e «Modello prodotti», un solo modello per tutti (vedi «Modello prodotti unico»). Le colonne obbligatorie hanno l’asterisco.
  2. **Compila il file**: poche righe brevi, una per regola: le colonne con l’asterisco e i nomi di colonne e fogli da non cambiare, poi le due o tre regole essenziali della sezione. I dettagli di ogni colonna sono nel manuale, con il link; il resto lo spiegano i messaggi del controllo.
  3. **Carica il file e controlla**: si trascina il file o si sceglie con un pulsante, che funziona anche da tastiera. Codifico controlla ogni riga e mostra righe lette, pronte ed errate. Gli errori sono in una tabella (foglio, riga, colonna, problema, come correggere) e si scaricano come report.
- Si importano solo le righe corrette, e il pulsante lo dice: «Importa 22 prodotti». Senza file, o senza righe corrette, compare il riepilogo degli errori come negli altri moduli.
- Formati .xlsx, .xls e .csv, al massimo 10 MB.
- Requisiti per lo sviluppo:
  - il controllo vero è sul server;
  - i messaggi di errore dicono dove correggere, non solo cosa è sbagliato.
- Nel prototipo:
  - i file .xlsx e .csv vengono letti davvero, e le marche importate compaiono nell’elenco;
  - i file .xls non vengono letti: si vede un controllo di esempio.
- **Prodotti a peso variabile** (`/peso-variabile/importa`):
  - ogni riga del file è una richiesta, che GS1 Italy verifica per assegnare la chiave GS1;
  - le colonne sono nome, tipo di codice (prezzo o peso), categoria, marca, confezione e quantità indicativa;
  - il controllo verifica il tipo di codice, la categoria dell’elenco e che la marca sia registrata;
  - le richieste corrette compaiono subito nell’elenco con lo stato «In verifica».
- Tutte le importazioni sono raccolte anche in Strumenti › Codifico › Importa (`/strumenti/importa`): sei card, una per importazione, con il link alla sua pagina.

**Modello prodotti unico** (al posto di «Modello semplice» e «Modello esteso»)
- Perché: nei due modelli di oggi il foglio «Prodotti» è identico, con le stesse 30 colonne da GTIN a Stato GTIN. L’esteso aggiunge solo i fogli «Dettagli», «Contenuti» e «GS1 Digital Link». La scelta fra i due non serve: l’utente non deve sapere prima di quali dati avrà bisogno.
- Un solo file Excel, «Modello prodotti», con i fogli in ordine d’uso:
  - «Prodotti», con la linguetta blu: l’unico da compilare;
  - «Imballi», «Dettagli per lingua», «Contenuti» e «GS1 Digital Link», facoltativi: linguetta grigia e, nella prima riga, una nota («Facoltativo: compila questo foglio solo se… Se lo lasci vuoto, Codifico non lo considera.»);
  - «Tipi di link», l’elenco da consultare, che non si importa.
- Nel passo 1 restano due card: «Parti dai tuoi codici» e «Modello prodotti».
- Codifico riconosce fogli e colonne dal nome, non dalla posizione:
  - l’ordine delle colonne non conta e le colonne senza asterisco si possono togliere;
  - i fogli vuoti o tolti non vengono considerati; i fogli nascosti dei menu a tendina («Prodotti_Validation») e «Tipi di link» non si importano;
  - riconosce anche i nomi dei file di oggi («Dettagli», «Prodotti a peso fisso» e le colonne del prototipo precedente): i file fatti con i modelli semplice ed esteso vanno ancora bene;
  - un CSV ha un solo foglio: Codifico lo riconosce dalle colonne;
  - una colonna sconosciuta dà un avviso e non viene importata; se manca una colonna obbligatoria, l’errore è sul foglio.
- Dati che compaiono in due fogli:
  - nel foglio «Prodotti» lingua, marca e descrizioni sono quelle della lingua principale (cella vuota: italiano), e il contenuto è quello principale;
  - «Dettagli per lingua» e «Contenuti» servono solo per le lingue e i contenuti in più. Una riga che ripete la lingua o il contenuto principale è un errore, con la correzione: «Togli la riga: i dati della lingua principale vanno nel foglio Prodotti».
- Prodotti nuovi e prodotti che ci sono già:
  - GTIN vuoto: lo assegna Codifico. Negli altri fogli il prodotto si indica con il GTIN, quindi per un prodotto nuovo con link, lingue o imballi il GTIN lo scrive l’utente;
  - per un prodotto nuovo servono le colonne obbligatorie. Se la sua riga ha errori, il prodotto non viene creato e le sue righe negli altri fogli lo segnalano («Il prodotto ha errori nel foglio Prodotti, riga 7»);
  - per un prodotto che c’è già una cella vuota lascia il dato com’è: si esporta, si corregge e si reimporta senza dover completare tutto;
  - link e imballi richiedono un prodotto finalizzato: già in Codifico, o con Sì in «Finalizzato» nel file.
- Al controllo c’è il riepilogo per foglio: righe lette, da importare e con errori; i fogli vuoti con «Vuoto: non considerato».
- Il pulsante dice cosa si importa: «Importa 22 prodotti», oppure «Importa 68 righe» se ci sono anche altri fogli. Il messaggio finale elenca cosa è entrato, foglio per foglio.
- «Parti dai tuoi codici» scarica lo stesso file dell’esportazione: «Prodotti», «Dettagli per lingua» (solo le altre lingue) e «GS1 Digital Link» (i link attivi dell’azienda), solo i fogli con dati. I link generati da Brindo ed Ecologicamente, se sono nel file, non si reimportano.
- Requisiti per lo sviluppo:
  - riconoscere fogli e colonne dal nome, con i nomi dei file di oggi;
  - fogli facoltativi vuoti ignorati, senza errori;
  - regole su lingua e contenuto principali, prodotti nuovi e prodotti che ci sono già;
  - le stesse regole nella pagina dei soli link e, in futuro, nell’API.
- Nel prototipo «Prova con un file di esempio» controlla un file vero: una cantina che aggiunge spumanti, con le schede in inglese e tedesco, i link e gli imballi, e un errore per tipo. Entrano davvero solo i link dei prodotti della demo. Valori ammessi come oggi (unità, lingue, tipi di confezione, Sì/No, active/inactive) in `core/product-model.ts`; il modello vero ha i menu a tendina, quello della demo no.
- Da decidere: l’importazione imballi (`/imballi/importa`) ha un suo modello a nove colonne (riferimento, tipo, quantità, pesi, dimensioni, paesi), mentre il foglio «Imballi» del modello prodotti ha le tre colonne dei modelli di oggi (GTIN dell’imballo, GTIN del contenuto, quantità). Vanno allineati.

**Importazione dei link GS1 Digital Link**
- Per chi ha molti prodotti, i link del GS1 Digital Link si creano anche in blocco, da file. Per ora con Excel; in futuro anche via API (vedi «Non implementato»).
- Si arriva da due punti:
  - in Prodotti a peso fisso, «Importa» apre un menu con «Prodotti a peso fisso» e «GS1 Digital Link»;
  - nella tab Digital Link della scheda prodotto c’è «Hai molti prodotti? Importa i link da file» quando non ci sono link, e «Importa da file» accanto ad «Aggiungi Link» quando ci sono.
- La pagina «Importa GS1 Digital Link» è la stessa delle altre importazioni (`/prodotti/digital-link/importa`), con due modelli:
  - «Parti dai tuoi link»: i link attivi che l’azienda ha già, per aggiornarli o disattivarli (con No in «Attivo»);
  - «Modello GS1 Digital Link», un file Excel con due fogli. Nel foglio «GS1 Digital Link» si scrive una riga per link, con le colonne del modello esteso di oggi: GTIN, tipo di link, lingua, URL, predefinito (Sì/No), attivo (Sì/No). Il foglio «Tipi di link» ha l’elenco dei tipi di link GS1, con il codice da scrivere (per esempio `gs1:pip`), il nome e la descrizione.
- L’elenco dei tipi sta solo nel modello: la pagina non ha una scheda a parte.
- Lo stesso foglio «GS1 Digital Link» è nel modello prodotti: i link si importano anche insieme ai prodotti, con le stesse regole. Da questa pagina si importano solo i link: gli altri fogli del file sono indicati con «Non si importa da questa pagina».
- Controlli su ogni riga:
  - il GTIN è un prodotto dell’azienda, ed è finalizzato;
  - il tipo di link è nell’elenco;
  - la lingua ha due lettere (it, en, fr);
  - l’indirizzo è completo, con https://;
  - nel file c’è una sola riga per tipo e lingua dello stesso prodotto e un solo link predefinito per prodotto.
- Una riga con lo stesso tipo e la stessa lingua di un link esistente lo aggiorna: indirizzo, stato, predefinito. Reimportare lo stesso file non crea doppioni.
- Nel prototipo i link di un file .xlsx o .csv vengono creati o aggiornati davvero, e si vedono nella tab Digital Link dei prodotti.
- Requisiti per lo sviluppo:
  - stesse regole del modulo «Aggiungi Link» (tipi ammessi, link predefinito, disattivazione logica e mai cancellazione);
  - importazione parziale: le righe corrette entrano, le altre sono nel report degli errori.

**Esportazione**
- Oggi in Codifico l’esportazione (Strumenti › Codifico › Esporta) riguarda solo i prodotti: «Download semplificato» e «Download esteso», in Excel. Nel prototipo l’utente sceglie cosa esportare, anche i link GS1 Digital Link, e ogni contenuto è **un foglio dello stesso file Excel**: solo i prodotti, solo i link, o entrambi in fogli separati.
- Nell’esportazione il contenuto, il foglio Excel e le voci dei menu si chiamano «GS1 Digital Link».
- **Pagina Esporta** (`/strumenti/esporta`), con il percorso guidato dei moduli (4):
  1. **Cosa vuoi esportare?**: schede con casella, se ne possono scegliere più di una. I contenuti sono prodotti a peso fisso, link GS1 Digital Link, imballi, prodotti a peso variabile, marche e GLN, ciascuno con il numero di elementi.
  2. **Cosa includere**: le opzioni dei contenuti scelti.
     - Prodotti: «Dettagli per lingua», un foglio in più con le lingue oltre a quella principale, come il foglio «Dettagli» del download esteso di oggi; «GTIN non ancora attribuiti», per i prefissi a 7 cifre i primi 1.000, come oggi. Non c’è più la scelta fra download semplificato ed esteso: il file dei prodotti è uno.
     - Link: «Anche i link generati da Brindo ed Ecologicamente», con l’origine indicata. I link disattivati non si esportano mai.
  3. **Il tuo file**: nome del file e anteprima dei fogli, con il numero di righe, e il pulsante «Scarica il file Excel». Senza contenuti scelti compare il riepilogo degli errori.
- **Layout**:
  - sugli schermi larghi le scelte stanno a sinistra e «Il tuo file» a destra, sempre visibile mentre si scorre;
  - i codici a barre e QR code stanno sotto, a tutta larghezza;
  - su tablet e telefono una colonna: scelte, file, codici.
- **Codici a barre e QR code** in un file ZIP, come oggi:
  - codici a barre o QR code GS1 Digital Link;
  - formato EPS o PDF;
  - testo leggibile sotto il codice;
  - per i QR code, anche quello con solo il GTIN dei prodotti Brindo.
  Nella demo il file ZIP non viene creato: in Codifico si prepara e si scarica dall’Area di Download.
- **Nelle sezioni**, «Esporta» apre sempre lo stesso menu: in cima quanti elementi ha l’elenco filtrato, poi cosa scaricare e sempre «Altre opzioni di esportazione», che apre la pagina Esporta con il contenuto della sezione già scelto.
  - Prodotti a peso fisso: «Prodotti a peso fisso» e «GS1 Digital Link» (prodotti e link insieme si scelgono nella pagina Esporta).
  - Scheda prodotto, tab Digital Link: quando ci sono link, «Esporta» sta accanto a «Importa da file» e scarica i link attivi del prodotto (anche quelli generati da Brindo), con «Altre opzioni di esportazione».
  - Il menu si apre verso l’alto se sotto non c’è spazio.
  - Imballi, Marche, GLN, Prodotti a peso variabile: la voce della sezione. Il file ora è Excel al posto del CSV; nel peso variabile «Esporta» non c’era.
  - Il menu resta dentro lo schermo anche sui telefoni.
- Dall’Accesso rapido della dashboard, «Esporta i tuoi dati (prodotti e GLN)» apre la pagina Esporta con prodotti e GLN già scelti.
- **Colonne**: in ogni foglio le prime colonne sono quelle del modello di importazione della sezione, nello stesso ordine e con l’asterisco sulle obbligatorie, come nei file di oggi. In fondo ci sono colonne informative (stato, date, numero di link). Così il file si può correggere e reimportare; per il peso variabile ogni riga reimportata è una nuova richiesta.
- Il foglio «Prodotti» ha le 30 colonne del modello prodotti, e i fogli si chiamano come nel modello («Prodotti», «Dettagli per lingua», «GS1 Digital Link»): il file si reimporta così com’è.
- Il menu Strumenti › Codifico ha le voci di produzione: Importa, Esporta, Area di Download, Le tue immagini. Il sottomenu si apre al passaggio del mouse, al clic e da tastiera; su tablet e telefono si apre sotto la voce.
- Nel prototipo i file Excel sono veri: più fogli, intestazione bloccata, filtri, GTIN come testo.
- Requisiti per lo sviluppo:
  - una sola logica di esportazione per pagina centrale e sezioni, con le stesse colonne;
  - i file molto grandi (per esempio con i GTIN non attribuiti o tutti i link) si preparano sul server e si scaricano dall’Area di Download.

**Allineamento grafico**
- Tutti i controlli dei moduli sono alti 42 px: campi, tendine, quantità con − e +, pulsanti di riga.
- Nei campi affiancati le righe della griglia sono condivise (CSS subgrid): un’etichetta su due righe non abbassa più il suo campo rispetto agli altri.
- Le colonne si allineano fra righe diverse; per esempio, nel modulo imballo le due «Unità» (peso e dimensioni) stanno una sotto l’altra.
- I pulsanti in testata hanno le stesse icone in tutte le sezioni: ↑ Importa, ↓ Esporta, + Aggiungi.
- Dashboard: sotto i 1200 px la colonna «La tua azienda» va sotto, così le tre schede di sintesi restano leggibili. Le tabelle che non entrano scorrono nel loro riquadro.
- Il menu ⌄ delle righe non viene più tagliato dalla tabella; se sotto non c’è spazio si apre verso l’alto.
- Le voci dei menu non vanno a capo. Su tablet e telefono, dove la barra del menu scorre, i pannelli restano interi e dentro lo schermo.
- Controllo automatico a 390, 768, 1024 e 1440 px: nessun controllo disallineato sulla stessa riga e nessun elemento che esce dal suo riquadro.

**Accessibilità**
- Audit axe-core (WCAG 2.0 e 2.1, livelli A e AA) su 36 route e sugli stati interattivi (menu aperti, errori, importazione, telefono): nessuna violazione, nessun errore in console.
- Colori scuriti quanto basta per il contrasto, da confermare con la Comunicazione nella revisione del design system:
  - arancio di pulsanti e testi #c4410f;
  - azzurro dei link #00739c;
  - grigio dei testi secondari #5f6b75.
  L’arancio GS1 #f26334 resta per grafici e accenti decorativi.
- Link nel testo sottolineati e menu con i ruoli ARIA corretti.
- Su mobile e tablet nessuno scroll orizzontale: le tabelle scorrono dentro il loro riquadro.

### 5. Pannello demo (solo prototipo)

Il pannello demo simula:
- primo accesso o utente attivo;
- 1 GLN o molti GLN;
- completezza bassa o alta;
- una o più aziende collegate (il nome nel benvenuto cambia);
- visite con i dati o in arrivo;
- nomi delle fonti dati: «GDSN», come oggi, o «Allineo».

Il pulsante «Ripristina box chiusi» svuota le preferenze salvate.

### Non implementato

- **Da verificare**: link type predefinito «Pagina informativa di prodotto». Sembra già soddisfatto; si attende la risposta di chi l’ha richiesto.
- **Futuro**:
  - dashboard personalizzabile;
  - nuovo link type «Product Description Page», in community review in GS1;
  - creazione e aggiornamento dei link GS1 Digital Link via API, per le aziende che gestiscono i prodotti da un proprio sistema. Stesse regole e stessi controlli dell’importazione da file.
- **Fuori perimetro**:
  - flusso di inserimento prodotto a partire dalla marca;
  - data capture da immagine;
  - nuovo nome della voce Prodotti;
  - spiegazione di marca e submarca nella scheda.

### Testi e scelte provvisori da confermare

- «così lo storico non si perde» al posto di «il codice resta tuo» (`MICROCOPY.keepHistory`).
- Soglie della completezza, 50% e 90% (`COMPLETENESS`).
- Elenco e suddivisione delle guide per sezione (`MANUALS`).
- Testi sotto il titolo delle sezioni (`SECTION_HEADERS`) e del box di benvenuto (`WELCOME`).
- Testo del tooltip sul GLN di base (glossario, `glnBase`).
- Dove porta «Prodotti» nel breadcrumb (`BREADCRUMB`).
- Colori accessibili di pulsanti, link e testi secondari (`src/styles.css`).
- Nome «Allineo» per la fonte dati oggi chiamata GDSN (`DATA_SOURCES_VARIANT`).
- Importazione: modelli, colonne, regole e messaggi di errore (`IMPORTS`, `IMPORT_COMMON`, `PRODUCT_WORKBOOK`). Il modello prodotti è allineato ai modelli semplice ed esteso di oggi; gli altri modelli sono da allineare ai tracciati veri di Codifico.
- Esportazione: contenuti, nomi dei fogli, opzioni e colonne informative (`EXPORT`). Le colonne seguono i modelli di importazione: cambiano con loro.

### Come si prova

- Demo online, oppure in locale con `npm start`.
- Il tag `v1.0-prd-fornitore` è la versione citata nel PRD. C’è un commit per punto, con il numero nel messaggio.
- Verifiche fatte:
  - 85 test automatici;
  - build di produzione senza avvisi;
  - TypeScript in modalità strict;
  - audit di accessibilità;
  - controlli a 1440, 1024, 768 e 390 px.
- Dati tutti di fantasia, su prefissi GS1 Italy: nessun dato di aziende associate.
