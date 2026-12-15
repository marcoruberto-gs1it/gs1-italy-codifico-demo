/**
 * File Excel (.xlsx) con più fogli, senza librerie: un .xlsx è un archivio ZIP di file XML.
 * I file sono salvati senza compressione (metodo "store"), che Excel legge senza problemi.
 * I valori sono tutti testo, tranne i numeri veri: così GTIN e GLN non diventano 8,03E+12.
 * readXlsx legge i file caricati dagli utenti, anche compressi, come li salva Excel.
 */

export interface Sheet {
  /** Nome del foglio: al massimo 31 caratteri, senza \ / ? * [ ] : */
  name: string;
  header: string[];
  rows: (string | number)[][];
  /** Una frase nella prima riga, sopra l'intestazione (nei modelli: «Facoltativo: …»). */
  note?: string;
  /** Colore della linguetta del foglio, esadecimale senza # (ad esempio 002C6C). */
  tab?: string;
}

/** Scarica un file Excel con un foglio per ogni elemento di `sheets`. */
export function downloadXlsx(filename: string, sheets: Sheet[]): void {
  const blob = new Blob([buildXlsx(sheets) as BlobPart], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Il nome di un file con la data di oggi: prodotti-a-peso-fisso-2026-12-09.xlsx */
export function datedName(base: string, ext = 'xlsx', today = new Date()): string {
  const d = today.toISOString().slice(0, 10);
  return `${base}-${d}.${ext}`;
}

export function buildXlsx(sheets: Sheet[]): Uint8Array {
  if (!sheets.length) throw new Error('Serve almeno un foglio');
  const names = uniqueNames(sheets.map((s) => s.name));
  const files: [string, string][] = [
    ['[Content_Types].xml', contentTypes(sheets.length)],
    ['_rels/.rels', ROOT_RELS],
    ['xl/workbook.xml', workbook(names)],
    ['xl/_rels/workbook.xml.rels', workbookRels(sheets.length)],
    ['xl/styles.xml', STYLES],
    ...sheets.map((s, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, worksheet(s)]),
  ];
  return zip(files.map(([name, text]) => ({ name, data: utf8(text) })));
}

/* ---- XML del foglio di calcolo ----------------------------------------------------------------- */

const NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';

function contentTypes(n: number): string {
  const sheets = Array.from(
    { length: n },
    (_, i) =>
      `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
  ).join('');
  return (
    XML +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    sheets +
    '</Types>'
  );
}

const ROOT_RELS =
  XML +
  '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
  '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
  '</Relationships>';

function workbook(names: string[]): string {
  const sheets = names
    .map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
    .join('');
  return XML + `<workbook xmlns="${NS}" xmlns:r="${NS_R}"><sheets>${sheets}</sheets></workbook>`;
}

function workbookRels(n: number): string {
  const sheets = Array.from(
    { length: n },
    (_, i) =>
      `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
  ).join('');
  const styles = `<Relationship Id="rId${n + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`;
  return (
    XML +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets}${styles}</Relationships>`
  );
}

/** Tre stili: 0 normale, 1 intestazione (grassetto bianco su blu GS1), 2 nota (corsivo grigio scuro). */
const STYLES =
  XML +
  `<styleSheet xmlns="${NS}">` +
  '<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>' +
  '<font><i/><sz val="11"/><color rgb="FF4A4A4A"/><name val="Calibri"/></font></fonts>' +
  '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FF002C6C"/><bgColor indexed="64"/></patternFill></fill></fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/>' +
  '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
  '</styleSheet>';

function worksheet(s: Sheet): string {
  const data = [s.header, ...s.rows];
  // Con la nota l'intestazione scende alla seconda riga.
  const top = s.note ? 1 : 0;
  const all = s.note ? [[s.note], ...data] : data;
  const lastCol = col(Math.max(s.header.length, 1) - 1);
  // Larghezza delle colonne dal testo più lungo (tra 10 e 60 caratteri); la nota non conta.
  const widths = s.header.map((_, c) =>
    Math.min(60, Math.max(10, ...data.map((r) => String(r[c] ?? '').length + 2))),
  );
  const cols = widths
    .map((w, c) => `<col min="${c + 1}" max="${c + 1}" width="${w}" customWidth="1"/>`)
    .join('');
  const rows = all
    .map((r, i) => {
      const cells = r
        .map((v, c) => {
          const ref = `${col(c)}${i + 1}`;
          const style = i === top ? ' s="1"' : i < top ? ' s="2"' : '';
          if (typeof v === 'number' && Number.isFinite(v))
            return `<c r="${ref}"${style}><v>${v}</v></c>`;
          const text = String(v ?? '');
          return text
            ? `<c r="${ref}"${style} t="inlineStr"><is><t xml:space="preserve">${esc(text)}</t></is></c>`
            : '';
        })
        .join('');
      return `<row r="${i + 1}">${cells}</row>`;
    })
    .join('');
  return (
    XML +
    `<worksheet xmlns="${NS}" xmlns:r="${NS_R}">` +
    (s.tab
      ? `<sheetPr><tabColor rgb="FF${s.tab.replace('#', '').toUpperCase()}"/></sheetPr>`
      : '') +
    // Intestazione (e nota) sempre visibili: restano ferme quando si scorre.
    `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${top + 1}" topLeftCell="A${top + 2}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` +
    `<cols>${cols}</cols>` +
    `<sheetData>${rows}</sheetData>` +
    `<autoFilter ref="A${top + 1}:${lastCol}${Math.max(all.length, top + 1)}"/>` +
    '</worksheet>'
  );
}

/** Colonna in lettere: 0 → A, 25 → Z, 26 → AA. */
function col(i: number): string {
  let s = '';
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26))
    s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

function esc(s: string): string {
  return s
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Nomi validi per Excel: niente caratteri vietati, al massimo 31 caratteri, tutti diversi. */
function uniqueNames(names: string[]): string[] {
  const used = new Set<string>();
  return names.map((raw) => {
    const base = (
      raw
        .replace(/[\\/?*[\]:]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim() || 'Foglio'
    ).slice(0, 31);
    let name = base;
    for (let k = 2; used.has(name.toLowerCase()); k++) name = `${base.slice(0, 28)} ${k}`;
    used.add(name.toLowerCase());
    return name;
  });
}

/* ---- ZIP senza compressione -------------------------------------------------------------------- */

function utf8(s: string): Uint8Array {
  return new TextEncoder().encode(s);
}

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

export function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of data) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function zip(files: { name: string; data: Uint8Array }[]): Uint8Array {
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  // Data e ora DOS fisse (1/1/2026): non servono a Excel e rendono il file riproducibile.
  const dosTime = 0;
  const dosDate = ((2026 - 1980) << 9) | (1 << 5) | 1;
  for (const f of files) {
    const name = utf8(f.name);
    const crc = crc32(f.data);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // nomi in UTF-8
    local.setUint16(8, 0, true); // store
    local.setUint16(10, dosTime, true);
    local.setUint16(12, dosDate, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, f.data.length, true);
    local.setUint32(22, f.data.length, true);
    local.setUint16(26, name.length, true);
    local.setUint16(28, 0, true);
    parts.push(new Uint8Array(local.buffer), name, f.data);

    const dir = new DataView(new ArrayBuffer(46));
    dir.setUint32(0, 0x02014b50, true);
    dir.setUint16(4, 20, true);
    dir.setUint16(6, 20, true);
    dir.setUint16(8, 0x0800, true);
    dir.setUint16(10, 0, true);
    dir.setUint16(12, dosTime, true);
    dir.setUint16(14, dosDate, true);
    dir.setUint32(16, crc, true);
    dir.setUint32(20, f.data.length, true);
    dir.setUint32(24, f.data.length, true);
    dir.setUint16(28, name.length, true);
    dir.setUint16(30, 0, true);
    dir.setUint16(32, 0, true);
    dir.setUint16(34, 0, true);
    dir.setUint16(36, 0, true);
    dir.setUint32(38, 0, true);
    dir.setUint32(42, offset, true);
    central.push(new Uint8Array(dir.buffer), name);
    offset += 30 + name.length + f.data.length;
  }
  const dirSize = central.reduce((n, p) => n + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, dirSize, true);
  end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of all) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

/* ---- Lettura dei file caricati ------------------------------------------------------------------ */

/** Una riga di un foglio letto: il numero di riga di Excel e le celle, come testo. */
export interface SheetRow {
  n: number;
  cells: string[];
}

/** Un foglio letto da un file Excel, nell'ordine delle linguette. */
export interface ReadSheet {
  name: string;
  hidden: boolean;
  rows: SheetRow[];
}

/**
 * Legge un file .xlsx: i fogli, con le righe non vuote. Le celle sono testo: i numeri come sono
 * salvati (8032089000031, 0.5), i testi anche se formattati o condivisi. Lancia un errore se il
 * file non è un .xlsx valido.
 */
export async function readXlsx(bytes: Uint8Array): Promise<ReadSheet[]> {
  const files = unzipIndex(bytes);
  const text = async (path: string): Promise<string | null> => {
    const f = files.get(path);
    return f ? new TextDecoder().decode(await f()) : null;
  };
  const workbookXml = await text('xl/workbook.xml');
  if (!workbookXml) throw new Error('Manca xl/workbook.xml');
  const relsXml = (await text('xl/_rels/workbook.xml.rels')) ?? '';
  const targets = new Map<string, string>();
  for (const rel of byTag(parseXml(relsXml), 'Relationship')) {
    const target = rel.getAttribute('Target') ?? '';
    targets.set(
      rel.getAttribute('Id') ?? '',
      target.startsWith('/') ? target.slice(1) : `xl/${target}`,
    );
  }
  const shared = byTag(parseXml((await text('xl/sharedStrings.xml')) ?? '<sst/>'), 'si').map(
    cellText,
  );
  const sheets: ReadSheet[] = [];
  for (const s of byTag(parseXml(workbookXml), 'sheet')) {
    const id = s.getAttributeNS(NS_R, 'id') ?? s.getAttribute('r:id') ?? '';
    const xml = await text(targets.get(id) ?? '');
    sheets.push({
      name: s.getAttribute('name') ?? '',
      hidden: (s.getAttribute('state') ?? 'visible') !== 'visible',
      rows: xml ? sheetRows(parseXml(xml), shared) : [],
    });
  }
  return sheets;
}

function parseXml(xml: string): Document {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('XML non valido');
  return doc;
}

/** Gli elementi con quel nome locale, con o senza prefisso di namespace. */
function byTag(node: Document | Element, name: string): Element[] {
  return Array.from(node.getElementsByTagNameNS('*', name));
}

/** Il testo di una stringa condivisa o di una cella in linea: tutti i <t>, tranne la pronuncia (<rPh>). */
function cellText(el: Element): string {
  return byTag(el, 't')
    .filter((t) => (t.parentNode as Element | null)?.localName !== 'rPh')
    .map((t) => t.textContent ?? '')
    .join('');
}

function sheetRows(doc: Document, shared: string[]): SheetRow[] {
  const out: SheetRow[] = [];
  byTag(doc, 'row').forEach((row, k) => {
    const n = Number(row.getAttribute('r')) || k + 1;
    const cells: string[] = [];
    let next = 0;
    for (const c of byTag(row, 'c')) {
      const ref = c.getAttribute('r');
      const i = ref ? colIndex(ref) : next;
      next = i + 1;
      const type = c.getAttribute('t');
      const v = byTag(c, 'v')[0]?.textContent ?? '';
      let value: string;
      if (type === 's') value = shared[Number(v)] ?? '';
      else if (type === 'inlineStr') value = cellText(c);
      else if (type === 'b') value = v === '1' ? 'TRUE' : 'FALSE';
      else value = v;
      cells[i] = value;
    }
    const filled = Array.from(cells, (x) => (x ?? '').trim());
    if (filled.some(Boolean)) out.push({ n, cells: filled });
  });
  return out;
}

/** Indice della colonna da un riferimento: A1 → 0, AB7 → 27. */
function colIndex(ref: string): number {
  const letters = /^[A-Z]+/i.exec(ref)?.[0].toUpperCase() ?? 'A';
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

/**
 * Indice di un archivio ZIP: per ogni file una funzione che ne restituisce il contenuto.
 * Metodi "store" e "deflate" (quello di Excel), decompresso con DecompressionStream del browser.
 */
function unzipIndex(bytes: Uint8Array): Map<string, () => Promise<Uint8Array>> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 0xffff); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new Error('Non è un archivio ZIP');
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const out = new Map<string, () => Promise<Uint8Array>>();
  for (let k = 0; k < count; k++) {
    if (view.getUint32(at, true) !== 0x02014b50) throw new Error('Directory ZIP non valida');
    const method = view.getUint16(at + 10, true);
    const size = view.getUint32(at + 20, true);
    const nameLen = view.getUint16(at + 28, true);
    const extraLen = view.getUint16(at + 30, true);
    const commentLen = view.getUint16(at + 32, true);
    const local = view.getUint32(at + 42, true);
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLen));
    out.set(name, async () => {
      const start =
        local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
      const data = bytes.subarray(start, start + size);
      if (method === 0) return data;
      if (method === 8) return inflateRaw(data);
      throw new Error(`Compressione non supportata (${method})`);
    });
    at += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

async function inflateRaw(data: Uint8Array): Promise<Uint8Array> {
  const source = new ReadableStream<Uint8Array>({
    start(c) {
      c.enqueue(data);
      c.close();
    },
  });
  const reader = source
    .pipeThrough(
      new DecompressionStream('deflate-raw') as unknown as ReadableWritablePair<
        Uint8Array,
        Uint8Array
      >,
    )
    .getReader();
  const parts: Uint8Array[] = [];
  for (let r = await reader.read(); !r.done; r = await reader.read()) parts.push(r.value);
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
