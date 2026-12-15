import { buildXlsx, crc32, datedName, readXlsx } from './xlsx';

/** Nomi dei file dentro l'archivio, dalla directory centrale dello ZIP. */
function entries(bytes: Uint8Array): string[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = bytes.length - 22;
  expect(view.getUint32(end, true)).toBe(0x06054b50);
  const count = view.getUint16(end + 10, true);
  let at = view.getUint32(end + 16, true);
  const names: string[] = [];
  for (let i = 0; i < count; i++) {
    expect(view.getUint32(at, true)).toBe(0x02014b50);
    const len = view.getUint16(at + 28, true);
    names.push(new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + len)));
    at += 46 + len;
  }
  return names;
}

/** Il contenuto di un file dell'archivio (salvato senza compressione). */
function file(bytes: Uint8Array, name: string): string {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let at = 0;
  while (view.getUint32(at, true) === 0x04034b50) {
    const size = view.getUint32(at + 18, true);
    const len = view.getUint16(at + 26, true);
    const current = new TextDecoder().decode(bytes.subarray(at + 30, at + 30 + len));
    const start = at + 30 + len;
    if (current === name) return new TextDecoder().decode(bytes.subarray(start, start + size));
    at = start + size;
  }
  throw new Error(`${name} non trovato`);
}

describe('buildXlsx', () => {
  it('CRC-32 standard', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });

  it('un foglio per contenuto, nell’ordine dato', () => {
    const bytes = buildXlsx([
      { name: 'Prodotti a peso fisso', header: ['GTIN'], rows: [['8032089002028']] },
      { name: 'GS1 Digital Link', header: ['GTIN*'], rows: [] },
    ]);
    expect(String.fromCharCode(bytes[0], bytes[1])).toBe('PK');
    const names = entries(bytes);
    expect(names).toContain('xl/worksheets/sheet1.xml');
    expect(names).toContain('xl/worksheets/sheet2.xml');
    const wb = file(bytes, 'xl/workbook.xml');
    expect(wb.indexOf('Prodotti a peso fisso')).toBeLessThan(wb.indexOf('GS1 Digital Link'));
  });

  it('GTIN come testo, numeri come numeri, caratteri speciali protetti', () => {
    const bytes = buildXlsx([
      {
        name: 'P',
        header: ['GTIN', 'Descrizione', 'Link'],
        rows: [['8032089002028', 'Pasta "500 g" & <più>', 3]],
      },
    ]);
    const xml = file(bytes, 'xl/worksheets/sheet1.xml');
    expect(xml).toContain('<t xml:space="preserve">8032089002028</t>');
    expect(xml).toContain('Pasta &quot;500 g&quot; &amp; &lt;più&gt;');
    expect(xml).toContain('<c r="C2"><v>3</v></c>');
    expect(xml).toContain('state="frozen"');
  });

  it('nomi dei fogli validi e diversi', () => {
    const bytes = buildXlsx([
      { name: 'Marche: elenco/2026', header: ['A'], rows: [] },
      { name: 'Marche  elenco 2026', header: ['A'], rows: [] },
      { name: 'Un nome molto lungo che supera i trentuno caratteri', header: ['A'], rows: [] },
    ]);
    const wb = file(bytes, 'xl/workbook.xml');
    expect(wb).toContain('name="Marche elenco 2026"');
    expect(wb).toContain('name="Marche elenco 2026 2"');
    expect(wb).toContain('name="Un nome molto lungo che supera "');
  });

  it('nome del file con la data', () => {
    expect(datedName('imballi', 'xlsx', new Date('2026-12-09T10:00:00Z'))).toBe(
      'imballi-2026-12-09.xlsx',
    );
  });
});

/** Comprime con deflate (come Excel), con CompressionStream del browser. */
async function deflate(data: Uint8Array): Promise<Uint8Array> {
  const source = new ReadableStream<Uint8Array>({
    start(c) {
      c.enqueue(data);
      c.close();
    },
  });
  const reader = source
    .pipeThrough(
      new CompressionStream('deflate-raw') as unknown as ReadableWritablePair<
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

/** Un archivio ZIP con i file compressi (metodo 8), come lo scrive Excel. */
async function zipDeflated(files: Record<string, string>): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const [path, text] of Object.entries(files)) {
    const name = new TextEncoder().encode(path);
    const raw = new TextEncoder().encode(text);
    const data = await deflate(raw);
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(8, 8, true);
    local.setUint32(14, crc32(raw), true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, raw.length, true);
    local.setUint16(26, name.length, true);
    parts.push(new Uint8Array(local.buffer), name, data);
    const dir = new DataView(new ArrayBuffer(46));
    dir.setUint32(0, 0x02014b50, true);
    dir.setUint16(10, 8, true);
    dir.setUint32(16, crc32(raw), true);
    dir.setUint32(20, data.length, true);
    dir.setUint32(24, raw.length, true);
    dir.setUint16(28, name.length, true);
    dir.setUint32(42, offset, true);
    central.push(new Uint8Array(dir.buffer), name);
    offset += 30 + name.length + data.length;
  }
  const size = central.reduce((n, p) => n + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, Object.keys(files).length, true);
  end.setUint16(10, Object.keys(files).length, true);
  end.setUint32(12, size, true);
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

describe('readXlsx', () => {
  it('rilegge i file della demo: fogli, nota sopra l’intestazione, testi e numeri', async () => {
    const bytes = buildXlsx([
      {
        name: 'Prodotti',
        header: ['GTIN', 'Descrizione'],
        rows: [
          ['8032089002028', 'Pasta & sugo'],
          ['8000000000934', 3],
        ],
        note: 'Una riga per prodotto',
        tab: '002C6C',
      },
      { name: 'Contenuti', header: ['GTIN*'], rows: [] },
    ]);
    expect(file(bytes, 'xl/worksheets/sheet1.xml')).toContain('<tabColor rgb="FF002C6C"/>');
    const sheets = await readXlsx(bytes);
    expect(sheets.map((s) => s.name)).toEqual(['Prodotti', 'Contenuti']);
    expect(sheets[0].rows).toEqual([
      { n: 1, cells: ['Una riga per prodotto'] },
      { n: 2, cells: ['GTIN', 'Descrizione'] },
      { n: 3, cells: ['8032089002028', 'Pasta & sugo'] },
      { n: 4, cells: ['8000000000934', '3'] },
    ]);
    expect(sheets[1].rows).toEqual([{ n: 1, cells: ['GTIN*'] }]);
  });

  it('legge i file salvati da Excel: compressi, con testi condivisi, celle saltate e fogli nascosti', async () => {
    const ns =
      'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
    const bytes = await zipDeflated({
      'xl/workbook.xml': `<workbook ${ns}><sheets><sheet name="Prodotti" sheetId="1" r:id="rId1"/><sheet name="Prodotti_Validation" sheetId="2" state="hidden" r:id="rId2"/></sheets></workbook>`,
      'xl/_rels/workbook.xml.rels':
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml" Type="x"/><Relationship Id="rId2" Target="/xl/worksheets/sheet2.xml" Type="x"/></Relationships>',
      'xl/sharedStrings.xml': `<sst ${ns}><si><t>GTIN</t></si><si><r><t>Unità misura </t></r><r><t>contenuto</t></r></si><si><t>Sì</t><rPh><t>si</t></rPh></si></sst>`,
      'xl/worksheets/sheet1.xml': `<worksheet ${ns}><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="C1" t="s"><v>1</v></c></row><row r="2"/><row r="3"><c r="A3"><v>8032089002028</v></c><c r="C3" t="inlineStr"><is><t>GRM</t></is></c><c r="D3" t="s"><v>2</v></c></row></sheetData></worksheet>`,
      'xl/worksheets/sheet2.xml': `<worksheet ${ns}><sheetData><row r="1"><c r="A1" t="str"><v>GRM</v></c></row></sheetData></worksheet>`,
    });
    const [main, hidden] = await readXlsx(bytes);
    expect(main).toEqual({
      name: 'Prodotti',
      hidden: false,
      rows: [
        { n: 1, cells: ['GTIN', '', 'Unità misura contenuto'] },
        { n: 3, cells: ['8032089002028', '', 'GRM', 'Sì'] },
      ],
    });
    expect(hidden).toMatchObject({
      name: 'Prodotti_Validation',
      hidden: true,
      rows: [{ n: 1, cells: ['GRM'] }],
    });
  });

  it('un file che non è un .xlsx dà errore', async () => {
    await expect(readXlsx(new TextEncoder().encode('non sono un file Excel'))).rejects.toThrow();
  });
});
