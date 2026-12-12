import { describe, expect, it } from 'vitest'
import { csvDay, csvDecimal, csvFileName, toCsv, type CsvColumn } from '../csv'

type Row = { name: string; amount: number | null }

const COLUMNS: CsvColumn<Row>[] = [
  { header: 'Nombre', exportValue: (r) => r.name },
  { header: 'Cantidad', exportValue: (r) => r.amount },
]

const BOM = '﻿'

describe('toCsv', () => {
  it('starts with a byte order mark and uses ";" and CRLF', () => {
    expect(toCsv([{ name: 'Bidón', amount: 3 }], COLUMNS)).toBe(`${BOM}Nombre;Cantidad\r\nBidón;3\r\n`)
  })

  it('writes decimals with a comma and empty cells for null', () => {
    expect(toCsv([{ name: 'a', amount: 1.5 }, { name: 'b', amount: null }], COLUMNS)).toBe(
      `${BOM}Nombre;Cantidad\r\na;1,5\r\nb;\r\n`
    )
  })

  it('quotes cells holding the separator, quotes or line breaks', () => {
    expect(toCsv([{ name: 'a;b "c"\nd', amount: 0 }], COLUMNS)).toContain('"a;b ""c""\nd";0')
  })

  it('neutralises cells Excel would run as a formula', () => {
    const csv = toCsv([{ name: '=SUM(A1)', amount: 0 }, { name: '-1+2', amount: 0 }, { name: '@x', amount: 0 }], COLUMNS)
    expect(csv).toContain("'=SUM(A1);0")
    expect(csv).toContain("'-1+2;0")
    expect(csv).toContain("'@x;0")
  })

  it('neutralises a "+", a tab and a carriage return at the start of a cell', () => {
    const csv = toCsv([{ name: '+1', amount: 0 }, { name: '\tx', amount: 0 }, { name: '\rx', amount: 0 }], COLUMNS)
    expect(csv).toContain("'+1;0")
    expect(csv).toContain("'\tx;0")
    // A carriage return also forces quotes.
    expect(csv).toContain('"\'\rx";0')
  })

  it('does not touch a tab or "=" that is not at the start', () => {
    expect(toCsv([{ name: 'a\t=b', amount: 0 }], COLUMNS)).toContain('a\t=b;0')
  })

  it('keeps negative numbers as numbers', () => {
    expect(toCsv([{ name: 'a', amount: -2.5 }], COLUMNS)).toContain('a;-2,5')
  })

  it('exports only the header when there are no rows', () => {
    expect(toCsv([], COLUMNS)).toBe(`${BOM}Nombre;Cantidad\r\n`)
  })
})

describe('csvFileName', () => {
  it('joins the slug and the range', () => {
    expect(csvFileName('repartos-rechazos', { from: '2026-12-01', to: '2026-12-31' })).toBe(
      'repartos-rechazos-2026-12-01-a-2026-12-31.csv'
    )
  })
})

describe('csvDay', () => {
  it('turns yyyy-MM-dd into dd/MM/yyyy without shifting the day', () => {
    expect(csvDay('2026-12-01')).toBe('01/12/2026')
    expect(csvDay('2026-01-31')).toBe('31/01/2026')
  })

  it('leaves anything else untouched', () => {
    expect(csvDay('ayer')).toBe('ayer')
  })
})

describe('csvDecimal', () => {
  it('rounds to one decimal and keeps null', () => {
    expect(csvDecimal(12.345)).toBe(12.3)
    expect(csvDecimal(0.05)).toBe(0.1)
    expect(csvDecimal(null)).toBeNull()
  })
})
