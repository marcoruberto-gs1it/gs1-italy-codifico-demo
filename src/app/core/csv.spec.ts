import { readCsv } from './csv';

describe('readCsv', () => {
  it('legge il punto e virgola di Excel in italiano e toglie il BOM', () => {
    const { header, rows } = readCsv('﻿Marca*;Lingua*\r\nForno GS1;Italiano\r\n');
    expect(header).toEqual(['Marca*', 'Lingua*']);
    expect(rows).toEqual([['Forno GS1', 'Italiano']]);
  });

  it('riconosce la virgola come separatore', () => {
    expect(readCsv('a,b\n1,2').rows).toEqual([['1', '2']]);
  });

  it('rispetta le virgolette, anche raddoppiate', () => {
    const { rows } = readCsv('Descrizione;Marca\n"Pasta; formato ""lungo""";Pastificio GS1');
    expect(rows[0]).toEqual(['Pasta; formato "lungo"', 'Pastificio GS1']);
  });

  it('salta le righe vuote e accetta un file vuoto', () => {
    expect(readCsv('a;b\n\n1;2\n   \n').rows.length).toBe(1);
    expect(readCsv('')).toEqual({ header: [], rows: [] });
  });
});
