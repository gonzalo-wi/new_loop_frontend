import { describe, expect, it } from 'vitest'
import { sheetNameFor, toXlsx } from '../xlsx'
import type { CsvColumn } from '../csv'

type Row = { name: string; amount: number | null }
const COLUMNS: CsvColumn<Row>[] = [
  { header: 'Nombre', exportValue: (r) => r.name },
  { header: 'Cantidad', exportValue: (r) => r.amount },
]

// Reads the stored entries back out of the zip.
function unzip(bytes: Uint8Array): Record<string, string> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const end = bytes.length - 22
  const count = view.getUint16(end + 10, true)
  let cd = view.getUint32(end + 16, true)
  const out: Record<string, string> = {}
  for (let i = 0; i < count; i++) {
    const size = view.getUint32(cd + 20, true)
    const nameLen = view.getUint16(cd + 28, true)
    const offset = view.getUint32(cd + 42, true)
    const name = new TextDecoder().decode(bytes.subarray(cd + 46, cd + 46 + nameLen))
    const start = offset + 30 + view.getUint16(offset + 26, true) + view.getUint16(offset + 28, true)
    out[name] = new TextDecoder().decode(bytes.subarray(start, start + size))
    cd += 46 + nameLen
  }
  return out
}

function sheetOf<T = Row>(rows: T[], columns: CsvColumn<T>[] = COLUMNS as unknown as CsvColumn<T>[]): string {
  return unzip(toXlsx(rows, columns, 'prueba'))['xl/worksheets/sheet1.xml']
}

describe('toXlsx package', () => {
  const files = unzip(toXlsx([{ name: 'a', amount: 1 }], COLUMNS, 'repartos-rechazos'))

  it('contains the parts Excel needs', () => {
    expect(Object.keys(files).sort()).toEqual([
      '[Content_Types].xml',
      '_rels/.rels',
      'xl/_rels/workbook.xml.rels',
      'xl/styles.xml',
      'xl/workbook.xml',
      'xl/worksheets/sheet1.xml',
    ])
  })

  it('declares content types and relationships', () => {
    expect(files['[Content_Types].xml']).toContain('spreadsheetml.sheet.main+xml')
    expect(files['[Content_Types].xml']).toContain('spreadsheetml.worksheet+xml')
    expect(files['[Content_Types].xml']).toContain('spreadsheetml.styles+xml')
    expect(files['_rels/.rels']).toContain('Target="xl/workbook.xml"')
    expect(files['xl/_rels/workbook.xml.rels']).toContain('Target="worksheets/sheet1.xml"')
    expect(files['xl/_rels/workbook.xml.rels']).toContain('Target="styles.xml"')
    expect(files['xl/workbook.xml']).toContain('<sheet name="repartos-rechazos" sheetId="1" r:id="rId1"/>')
  })

  it('has a bold style for the header', () => {
    expect(files['xl/styles.xml']).toContain('<b/>')
  })
})

describe('toXlsx sheet', () => {
  it('writes numbers as numeric cells, text as inline strings and null as nothing', () => {
    const xml = sheetOf([{ name: 'Bidón', amount: 1.5 }, { name: 'b', amount: null }])
    expect(xml).toContain('<c r="A2" t="inlineStr"><is><t xml:space="preserve">Bidón</t></is></c>')
    expect(xml).toContain('<c r="B2"><v>1.5</v></c>')
    expect(xml).toContain('<row r="3"><c r="A3" t="inlineStr">')
    expect(xml).not.toContain('r="B3"')
  })

  it('styles and freezes the header row', () => {
    const xml = sheetOf([{ name: 'a', amount: 1 }])
    expect(xml).toContain('<c r="A1" s="1" t="inlineStr"><is><t xml:space="preserve">Nombre</t></is></c>')
    expect(xml).toContain('<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>')
  })

  it('escapes XML and drops characters invalid in XML 1.0', () => {
    const xml = sheetOf([{ name: `a&b<c>"d"'e\u0000\u0007\tf`, amount: 1 }])
    expect(xml).toContain('a&amp;b&lt;c&gt;&quot;d&quot;&apos;e\tf')
    expect(xml).not.toContain('\u0000')
  })

  it('keeps formula-looking text as it is', () => {
    expect(sheetOf([{ name: '=SUM(A1)', amount: 1 }])).toContain('>=SUM(A1)</t>')
  })

  it('writes non-finite numbers as empty cells', () => {
    expect(sheetOf([{ name: 'a', amount: Infinity }])).not.toContain('r="B2"')
  })

  it('derives column widths from content, capped', () => {
    const xml = sheetOf([{ name: 'x'.repeat(500), amount: 1 }])
    const widths = [...xml.matchAll(/<col min="\d+" max="\d+" width="([\d.]+)"/g)].map((m) => Number(m[1]))
    expect(widths).toHaveLength(2)
    expect(widths[0]).toBe(60)
    expect(widths[1]).toBeGreaterThanOrEqual(10)
    expect(widths[1]).toBeLessThan(60)
  })

  it('addresses columns past Z', () => {
    const columns: CsvColumn<number>[] = Array.from({ length: 28 }, (_, i) => ({ header: `h${i}`, exportValue: () => i }))
    const xml = sheetOf<number>([], columns)
    expect(xml).toContain('r="AB1"')
  })

  it('declares the used range and the selection of the frozen pane', () => {
    const xml = sheetOf([{ name: 'a', amount: 1 }, { name: 'b', amount: 2 }])
    expect(xml).toContain('<dimension ref="A1:B3"/>')
    expect(xml.indexOf('<dimension')).toBeLessThan(xml.indexOf('<sheetViews>'))
    expect(xml).toContain('<selection pane="bottomLeft" activeCell="A2" sqref="A2"/>')
  })

  it('omits <cols> when there are no columns', () => {
    const xml = sheetOf<number>([], [])
    expect(xml).not.toContain('<cols>')
    expect(xml).toContain('<sheetData>')
  })

  it('cuts long text without leaving half a surrogate pair', () => {
    const xml = sheetOf([{ name: 'x'.repeat(32_766) + '😀', amount: 1 }])
    const text = /<t xml:space="preserve">(x+)([^<]*)<\/t>/.exec(xml.split('r="A2"')[1])
    expect(text?.[1]).toHaveLength(32_766)
    expect(text?.[2]).toBe('')
  })

  it('works with no rows', () => {
    expect(sheetOf([])).toContain('<row r="1">')
  })
})

describe('sheetNameFor', () => {
  it('keeps a plain slug', () => {
    expect(sheetNameFor('repartos-rechazos')).toBe('repartos-rechazos')
  })
  it('removes forbidden characters and trims apostrophes at the edges', () => {
    expect(sheetNameFor("'a[b]:c*d?e/f\\g'")).toBe('abcdefg')
  })
  it('cuts to 31 characters', () => {
    expect(sheetNameFor('x'.repeat(50))).toHaveLength(31)
  })
  it('is idempotent', () => {
    const once = sheetNameFor("'a[b]" + 'x'.repeat(60) + "'")
    expect(sheetNameFor(once)).toBe(once)
  })
  it('avoids the name Excel reserves', () => {
    expect(sheetNameFor('History').toLowerCase()).not.toBe('history')
    expect(sheetNameFor('history')).toBe('history_')
    expect(sheetNameFor(sheetNameFor('History'))).toBe('History_')
  })
  it('falls back when nothing is left', () => {
    expect(sheetNameFor('[]')).toBe('Datos')
  })
})
