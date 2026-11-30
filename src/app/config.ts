/**
 * Configurazione di Codifico+: etichette, microcopy, tooltip e soglie in un solo file.
 *
 * Qui stanno le scelte nate dai feedback del 25-30/11/2026, da confermare nella call di
 * allineamento. Per cambiare una decisione basta modificare questo file: le pagine leggono
 * tutte da qui. Ogni blocco indica il punto delle soluzioni a cui si riferisce.
 */

/* ---- 1.1 Nome della voce di menu ------------------------------------------------------------ */

/**
 * I GLN si chiamano con la sigla, che gli utenti cercano perché la usano i certificatori (es. IFS),
 * e con un sottotitolo in linguaggio semplice che spiega cosa sono.
 */
export const GLN_SECTION = {
  /** Voce del menu principale. */
  menuLabel: 'GLN',
  /** Sottotitolo sotto la voce di menu. */
  menuSubtitle: 'Sedi e località',
  /** Titolo della pagina e delle briciole di pane. */
  pageTitle: 'GLN – Sedi e località',
  /**
   * 1.2 Posizione nel menu: subito dopo questa voce. Il GTIN resta il motivo principale per cui
   * le aziende usano Codifico, quindi Prodotti viene prima.
   */
  menuAfter: 'Prodotti',
  /** Voci del sottomenu. */
  listLabel: 'Visualizza i GLN',
  createLabel: 'Nuovo GLN',
  /** Definizione breve, nel tooltip accanto al titolo della pagina. */
  definition:
    'GLN (Global Location Number): il codice GS1 che identifica la tua azienda, le sue sedi e i suoi luoghi. Lo usano clienti, fornitori e certificatori.',
} as const;

/* ---- 1.3 GLN in dashboard ------------------------------------------------------------------- */

/**
 * Nessuna sezione nuova: il riquadro "La tua azienda" mostra il GLN di base e, se ce ne sono, il
 * numero degli altri GLN con il link all'elenco. Va bene anche per chi ha centinaia di GLN.
 */
export const GLN_DASHBOARD = {
  baseLabel: 'GLN di base',
  baseDefinition: 'Il GLN che identifica la tua azienda come soggetto giuridico.',
  baseNote: 'Assegnato da GS1 Italy, non modificabile.',
  /** "Altri GLN: N", con il link all'elenco. */
  othersLabel: 'Altri GLN',
  /** Solo il GLN di base: invito a crearne uno per una sede o un luogo. */
  createLink: 'Crea un GLN per una sede o un luogo',
  /** La tab GLN in "Ultimi codici" compare da questo numero di GLN in su (il GLN di base conta). */
  recentTabFrom: 2,
} as const;
