import { buildXlsx, crc32, datedName } from './xlsx';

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
      { name: 'Link GS1 Digital Link', header: ['GTIN*'], rows: [] },
    ]);
    expect(String.fromCharCode(bytes[0], bytes[1])).toBe('PK');
    const names = entries(bytes);
    expect(names).toContain('xl/worksheets/sheet1.xml');
    expect(names).toContain('xl/worksheets/sheet2.xml');
    const wb = file(bytes, 'xl/workbook.xml');
    expect(wb.indexOf('Prodotti a peso fisso')).toBeLessThan(wb.indexOf('Link GS1 Digital Link'));
  });

  it('GTIN come testo, numeri come numeri, caratteri speciali protetti', () => {
    const bytes = buildXlsx([{ name: 'P', header: ['GTIN', 'Descrizione', 'Link'], rows: [['8032089002028', 'Pasta "500 g" & <più>', 3]] }]);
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
    expect(datedName('imballi', 'xlsx', new Date('2026-12-09T10:00:00Z'))).toBe('imballi-2026-12-09.xlsx');
  });
});
