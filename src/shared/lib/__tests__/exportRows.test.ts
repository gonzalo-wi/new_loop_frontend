import { describe, expect, it } from 'vitest'
import { CSV_MIME, toCsv, type CsvColumn } from '../csv'
import { buildExport, exportFileName } from '../exportRows'

const COLUMNS: CsvColumn<{ a: number }>[] = [{ header: 'A', exportValue: (r) => r.a }]
const RANGE = { from: '2026-01-01', to: '2026-01-31' }

describe('exportFileName', () => {
  it('uses the csv pattern with each extension', () => {
    expect(exportFileName('repartos-rechazos', RANGE, 'csv')).toBe('repartos-rechazos-2026-01-01-a-2026-01-31.csv')
    expect(exportFileName('repartos-rechazos', RANGE, 'xlsx')).toBe('repartos-rechazos-2026-01-01-a-2026-01-31.xlsx')
  })
})

describe('exportFileName with a dotted slug', () => {
  it('only swaps the final extension', () => {
    expect(exportFileName('a.csv', RANGE, 'xlsx')).toBe('a.csv-2026-01-01-a-2026-01-31.xlsx')
    expect(exportFileName('a.csv', RANGE, 'csv')).toBe('a.csv-2026-01-01-a-2026-01-31.csv')
  })
})

describe('buildExport', () => {
  it('keeps the csv byte-identical to toCsv', () => {
    const file = buildExport('csv', [{ a: 1 }], COLUMNS, 's', RANGE)
    expect(file.content).toBe(toCsv([{ a: 1 }], COLUMNS))
    expect(file.mimeType).toBe(CSV_MIME)
  })
  it('builds a zip for xlsx', () => {
    const file = buildExport('xlsx', [{ a: 1 }], COLUMNS, 's', RANGE)
    expect(file.content).toBeInstanceOf(Uint8Array)
    expect(Array.from((file.content as Uint8Array).subarray(0, 4))).toEqual([0x50, 0x4b, 0x03, 0x04])
    expect(file.mimeType).toContain('spreadsheetml.sheet')
  })
})
