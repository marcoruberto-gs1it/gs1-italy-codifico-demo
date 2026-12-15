/**
 * Valori ammessi del modello prodotti di Codifico (i menu a tendina del file Excel): unità di misura,
 * lingue, tipi di confezione, Sì/No. Gli stessi elenchi del foglio «Prodotti_Validation» dei modelli
 * semplice ed esteso di oggi. Servono al controllo dell'importazione e all'esportazione.
 */

/** Un valore di un elenco: il codice e il nome, come nel menu a tendina («GRM (Grammi)»). */
export interface Coded {
  code: string;
  label: string;
}

const coded = (list: [string, string][]): Coded[] => list.map(([code, label]) => ({ code, label }));

export const CONTENT_UNITS = coded([
  ['1N', 'Quantità'],
  ['CLT', 'Centilitri'],
  ['CMT', 'Centimetri'],
  ['E27', 'Dosi'],
  ['GLL', 'Gallone (UK)'],
  ['GRM', 'Grammi'],
  ['H87', 'Pezzi'],
  ['KGM', 'Kilogrammi'],
  ['KT', 'Kit'],
  ['LBR', 'Libbre'],
  ['LTR', 'Litri'],
  ['MGM', 'Milligrammi'],
  ['MLT', 'Millilitri'],
  ['MTR', 'Metri'],
  ['ONZ', 'Once'],
  ['OZI', 'Oncia liquida (UK)'],
  ['PR', 'Paia'],
  ['PTI', 'Pinta (UK)'],
  ['PTN', 'Porzione'],
  ['SET', 'Set'],
  ['U2', 'Compresse'],
  ['XRO', 'Rotoli'],
]);

export const WEIGHT_UNITS = coded([
  ['GRM', 'Grammi'],
  ['KGM', 'Kilogrammi'],
  ['MGM', 'Milligrammi'],
]);

export const WEIGHT_UNITS_IMPERIAL = coded([
  ['LBR', 'Libbre'],
  ['ONZ', 'Once'],
]);

export const SIZE_UNITS = coded([
  ['CMT', 'Centimetri'],
  ['MMT', 'Millimetri'],
  ['MTR', 'Metri'],
]);

export const SIZE_UNITS_IMPERIAL = coded([
  ['FOT', 'Piedi'],
  ['INH', 'Pollici'],
  ['YRD', 'Iarde'],
]);

/** Come compare nel file: «GRM (Grammi)». */
export const codedText = (c: Coded): string => `${c.code} (${c.label})`;

/** Simboli che gli utenti scrivono a mano (e la demo usa): kg, g, ml… */
const SYMBOLS: Record<string, string> = {
  kg: 'KGM',
  g: 'GRM',
  gr: 'GRM',
  mg: 'MGM',
  cm: 'CMT',
  mm: 'MMT',
  m: 'MTR',
  ml: 'MLT',
  cl: 'CLT',
  l: 'LTR',
  lt: 'LTR',
  pz: 'H87',
};

/**
 * Il valore dell'elenco scritto in una cella: accetta il codice (GRM), il nome (Grammi), entrambi
 * (GRM (Grammi)) o il simbolo (g), senza badare alle maiuscole.
 */
export function findCoded(list: Coded[], value: string): Coded | undefined {
  const raw = value.trim().toLowerCase();
  if (!raw) return undefined;
  const v = SYMBOLS[raw]?.toLowerCase() ?? raw;
  return list.find(
    (c) =>
      c.code.toLowerCase() === v || c.label.toLowerCase() === v || codedText(c).toLowerCase() === v,
  );
}

/** Unità di misura della demo («kg», «Grammi») → valore dell'elenco. */
export const unitFromDemo = findCoded;

/** Lingue del modello (184, come nel menu a tendina di Codifico). */
export const LANGUAGES: readonly string[] = [
  'Abkhazian',
  'Afar',
  'Afrikaans',
  'Akan',
  'Albanese',
  'Amharic',
  'Arabo',
  'Aragonese',
  'Armenian',
  'Assamese',
  'Avaric',
  'Avestan',
  'Aymara',
  'Azero',
  'Bambara',
  'Basco',
  'Bashkir',
  'Bengalese',
  'Bielorusso',
  'Bihari languages',
  'Birmano',
  'Bislama',
  'Bosniaco',
  'Bretone',
  'Bulgaro',
  'Catalano',
  'Ceco',
  'Central Khmer',
  'Chamorro',
  'Chechen',
  'Chinese',
  'Church Slavic',
  'Chuvash',
  'Coreano',
  'Cornish',
  'Corsican',
  'Cree',
  'Croato',
  'Danese',
  'Dhivehi',
  'Dzongkha',
  'Ebraico',
  'Esperanto',
  'Estone',
  'Ewe',
  'Faroese',
  'Fijian',
  'Finlandese',
  'Francese',
  'Fulah',
  'Gaelico Scozzese',
  'Galiziano',
  'Gallese',
  'Ganda',
  'Georgiano',
  'Giapponese',
  'Guarani',
  'Gujarati',
  'Haitian',
  'Hausa',
  'Herero',
  'Hindi',
  'Hiri Motu',
  'Ido',
  'Igbo',
  'Indonesiano',
  'Inglese',
  'Interlingua (International Auxiliary Language Association)',
  'Interlingue',
  'Inuktitut',
  'Inupiaq',
  'Irlandese',
  'Islandese',
  'Italiano',
  'Javanese',
  'Kalaallisut',
  'Kannada',
  'Kanuri',
  'Kashmiri',
  'Kazako',
  'Kikuyu',
  'Kinyarwanda',
  'Kirghiz',
  'Komi',
  'Kongo',
  'Kuanyama',
  'Kurdish',
  'Lao',
  'Latin',
  'Lettone',
  'Limburgan',
  'Lingala',
  'Lituano',
  'Luba-Katanga',
  'Lussemburghese',
  'Macedone',
  'Malagasy',
  'Malay (macrolanguage)',
  'Malayalam',
  'Maltese',
  'Manx',
  'Maori',
  'Marathi',
  'Marshallese',
  'Modern Greek (1453-)',
  'Mongolo',
  'Nauru',
  'Navajo',
  'Ndonga',
  'Nepali (macrolanguage)',
  'North Ndebele',
  'Northern Sami',
  'Norvegese Bokmål',
  'Norvegese Nynorsk',
  'Norwegian',
  'Nyanja',
  'Occitan (post 1500)',
  'Ojibwa',
  'Olandese',
  'Oriya (macrolanguage)',
  'Oromo',
  'Ossetian',
  'Pali',
  'Panjabi',
  'Persiano',
  'Polacco',
  'Portoghese',
  'Pushto',
  'Quechua',
  'Romansh',
  'Rumeno',
  'Rundi',
  'Russo',
  'Samoan',
  'Sango',
  'Sanskrit',
  'Sardinian',
  'Serbo',
  'Shona',
  'Sichuan Yi',
  'Sindhi',
  'Sinhala',
  'Slovacco',
  'Sloveno',
  'Somali',
  'South Ndebele',
  'Southern Sotho',
  'Spagnolo',
  'Sundanese',
  'Svedese',
  'Swahili (macrolanguage)',
  'Swati',
  'Tagalog',
  'Tahitian',
  'Tailandese',
  'Tajik',
  'Tamil',
  'Tatar',
  'Tedesco',
  'Telugu',
  'Tibetan',
  'Tigrinya',
  'Tonga (Tonga Islands)',
  'Tsonga',
  'Tswana',
  'Turco',
  'Turkmen',
  'Twi',
  'Ucraino',
  'Uighur',
  'Ungherese',
  'Urdu',
  'Uzbek',
  'Venda',
  'Vietnamita',
  'Volapük',
  'Walloon',
  'Western Frisian',
  'Wolof',
  'Xhosa',
  'Yiddish',
  'Yoruba',
  'Zhuang',
  'Zulu',
];

/** La lingua principale quando la cella è vuota. */
export const DEFAULT_LANGUAGE = 'Italiano';

/** Il nome della lingua come nell'elenco, senza badare alle maiuscole; undefined se non c'è. */
export function findLanguage(value: string): string | undefined {
  const v = value.trim().toLowerCase();
  return LANGUAGES.find((l) => l.toLowerCase() === v);
}

/** Tipi di confezione (68, come nel menu a tendina di Codifico). */
export const PACKAGING_TYPES: readonly string[] = [
  'Accessori fitness',
  'Arco/frecce',
  'Articolo cartonato',
  'Articolo pesante o ingombrante',
  'Articolo senza confezione',
  'Attrezzatura da climbing',
  'Barattolo',
  'Barile',
  'Bicicletta',
  'Blister',
  'Bobina',
  'Bombola spray',
  'Borraccia (sport)',
  'Bottiglia',
  'Brick',
  'Brick spiovente (gable top)',
  'Busta (envelope)',
  'Busta (pouch)',
  'Canna da pesca',
  'Cartoncino',
  'Cartone per uova',
  'Cartuccia',
  'Caschi per sport',
  'Cassetta',
  'Cestino',
  'Cilindro',
  'Confezione con chiusura spellabile',
  'Confezione multipla',
  'Confezione nastrata',
  'Contenitore intermedio per il trasporto alla rinfusa, flessibile',
  'Contenitore intermedio per il trasporto alla rinfusa, in plastica rigida',
  'Contenitore sottile',
  'Custodia',
  'Fiala',
  'Flacone',
  'Flacone / Caraffa / Brocca',
  'Gabbia',
  'Giornale',
  'Guanti/guantoni da sport',
  'Hockey',
  'Incarto',
  'Lattina/bomboletta',
  'Libro',
  'Mazza/mazza da golf',
  'Natante',
  'Pallet',
  'Pallet Box',
  'Pallone',
  'Pattini',
  'Pellicola estensibile',
  'Racchetta',
  'Rastrelliera / Stand',
  'Rete',
  'Rivista',
  'Rotolo',
  'Sacchetto in Scatola',
  'Sacchetto/busta',
  'Scatola',
  'Scatola, astuccio',
  'Sci',
  'Secchiello',
  'Skateboard',
  'Termoretraibile',
  'Tubetto',
  'Vaschetta',
  'Vaschetta a conchiglia',
  'Vaso',
  'Vassoio',
];

/** Il tipo di confezione come nell'elenco; le confezioni della demo con un nome vicino. */
export function findPackaging(value: string): string | undefined {
  const v = value.trim().toLowerCase();
  if (!v) return undefined;
  const demo: Record<string, string> = {
    sacchetto: 'Sacchetto/busta',
    astuccio: 'Scatola, astuccio',
  };
  return PACKAGING_TYPES.find((p) => p.toLowerCase() === v) ?? demo[v];
}

/** Sì/No delle colonne «Finalizzato», «Predefinito», «Attivo»: accetta anche SI, si, S, NO, N. */
export function yesNoValue(value: string): boolean | undefined {
  const v = value.trim().toLowerCase();
  if (['sì', 'si', 's', 'yes', 'y'].includes(v)) return true;
  if (['no', 'n'].includes(v)) return false;
  return undefined;
}

export const YES = 'Sì';
export const NO = 'No';

/** Stato GTIN: active (in commercio) o inactive. */
export const GTIN_STATES = ['active', 'inactive'] as const;

/** Un numero come lo scrivono gli utenti: 500, 0,5, 0.5. */
export const isNumber = (v: string): boolean => /^\d+([.,]\d+)?$/.test(v.trim());
