import type { CsvColumn, CsvValue } from './csv'
import { zipStore } from './zip'

// Office Open XML workbook with one sheet. Text goes in as inline strings, which Excel never runs as
// formulas, so unlike the CSV it needs no apostrophe guard.

const MAX_SHEET_NAME = 31
const DEFAULT_SHEET_NAME = 'Datos'
// Excel reserves this name for its own use.
const RESERVED_SHEET_NAME = 'history'
const FORBIDDEN_IN_SHEET_NAME = /[[\]:*?/\\]/g
const MAX_CELL_CHARS = 32_767
const MIN_WIDTH = 10
const MAX_WIDTH = 60
const WIDTH_PADDING = 2
const WIDTH_SAMPLE_ROWS = 1000
const HEADER_STYLE = 1
// XML 1.0 allows tab, LF, CR and U+0020 upward except the surrogate range and U+FFFE/U+FFFF.
const INVALID_XML = /[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu

const XML_HEADER = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const MAIN_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'
const REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const PKG_REL_NS = 'http://schemas.openxmlformats.org/package/2006/relationships'
const SHEET_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml'

export const XLSX_MIME = `${SHEET_MIME}.sheet`

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }

// Cutting inside a surrogate pair would leave half an emoji, which is not valid XML.
function cutText(text: string): string {
  if (text.length <= MAX_CELL_CHARS) return text
  const last = text.charCodeAt(MAX_CELL_CHARS - 1)
  return text.slice(0, last >= 0xd800 && last <= 0xdbff ? MAX_CELL_CHARS - 1 : MAX_CELL_CHARS)
}

function xmlText(text: string): string {
  return cutText(text).replace(INVALID_XML, '').replace(/[&<>"']/g, (c) => ESCAPES[c])
}

/** Excel sheet names: up to 31 characters, none of []:*?/\ and no apostrophe at the edges. */
export function sheetNameFor(slug: string): string {
  const name = slug
    .replace(FORBIDDEN_IN_SHEET_NAME, '')
    .replace(INVALID_XML, '')
    .slice(0, MAX_SHEET_NAME)
    .replace(/^'+|'+$/g, '')
  if (name.trim() === '') return DEFAULT_SHEET_NAME
  return name.toLowerCase() === RESERVED_SHEET_NAME ? `${name}_` : name
}

function columnLetters(index: number): string {
  let n = index + 1
  let letters = ''
  while (n > 0) {
    letters = String.fromCharCode(65 + ((n - 1) % 26)) + letters
    n = Math.floor((n - 1) / 26)
  }
  return letters
}

function cellXml(ref: string, value: CsvValue, style?: number): string {
  if (value === null || (typeof value === 'number' && !Number.isFinite(value))) return ''
  const s = style === undefined ? '' : ` s="${style}"`
  if (typeof value === 'number') return `<c r="${ref}"${s}><v>${value}</v></c>`
  return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${xmlText(value)}</t></is></c>`
}

function textLength(value: CsvValue): number {
  return value === null ? 0 : String(value).length
}

function sheetXml<T>(rows: T[], columns: CsvColumn<T>[]): string {
  const values = rows.map((row) => columns.map((c) => c.exportValue(row)))
  const sample = values.slice(0, WIDTH_SAMPLE_ROWS)
  const cols = columns
    .map((c, i) => {
      const longest = sample.reduce((max, line) => Math.max(max, textLength(line[i])), textLength(c.header))
      const width = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, longest + WIDTH_PADDING))
      return `<col min="${i + 1}" max="${i + 1}" width="${width}" customWidth="1"/>`
    })
    .join('')
  const header = `<row r="1">${columns.map((c, i) => cellXml(`${columnLetters(i)}1`, c.header, HEADER_STYLE)).join('')}</row>`
  const body = values
    .map((line, r) => `<row r="${r + 2}">${line.map((v, i) => cellXml(`${columnLetters(i)}${r + 2}`, v)).join('')}</row>`)
    .join('')
  return (
    `${XML_HEADER}<worksheet xmlns="${MAIN_NS}">` +
    `<dimension ref="A1:${columnLetters(Math.max(columns.length, 1) - 1)}${values.length + 1}"/>` +
    '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' +
    '<selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView></sheetViews>' +
    `${cols === '' ? '' : `<cols>${cols}</cols>`}<sheetData>${header}${body}</sheetData></worksheet>`
  )
}

const STYLES_XML =
  `${XML_HEADER}<styleSheet xmlns="${MAIN_NS}">` +
  '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
  '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>' +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'

const CONTENT_TYPES_XML =
  `${XML_HEADER}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
  '<Default Extension="xml" ContentType="application/xml"/>' +
  `<Override PartName="/xl/workbook.xml" ContentType="${SHEET_MIME}.sheet.main+xml"/>` +
  `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="${SHEET_MIME}.worksheet+xml"/>` +
  `<Override PartName="/xl/styles.xml" ContentType="${SHEET_MIME}.styles+xml"/></Types>`

const ROOT_RELS_XML =
  `${XML_HEADER}<Relationships xmlns="${PKG_REL_NS}">` +
  `<Relationship Id="rId1" Type="${REL_NS}/officeDocument" Target="xl/workbook.xml"/></Relationships>`

const WORKBOOK_RELS_XML =
  `${XML_HEADER}<Relationships xmlns="${PKG_REL_NS}">` +
  `<Relationship Id="rId1" Type="${REL_NS}/worksheet" Target="worksheets/sheet1.xml"/>` +
  `<Relationship Id="rId2" Type="${REL_NS}/styles" Target="styles.xml"/></Relationships>`

function workbookXml(sheetName: string): string {
  return (
    `${XML_HEADER}<workbook xmlns="${MAIN_NS}" xmlns:r="${REL_NS}">` +
    `<sheets><sheet name="${xmlText(sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`
  )
}

/** The rows as an .xlsx file: numbers stay numeric, text stays text, null leaves the cell empty. */
export function toXlsx<T>(rows: T[], columns: CsvColumn<T>[], sheetName: string = DEFAULT_SHEET_NAME): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder()
  const file = (name: string, text: string) => ({ name, data: encoder.encode(text) })
  return zipStore([
    file('[Content_Types].xml', CONTENT_TYPES_XML),
    file('_rels/.rels', ROOT_RELS_XML),
    file('xl/workbook.xml', workbookXml(sheetNameFor(sheetName))),
    file('xl/_rels/workbook.xml.rels', WORKBOOK_RELS_XML),
    file('xl/worksheets/sheet1.xml', sheetXml(rows, columns)),
    file('xl/styles.xml', STYLES_XML),
  ])
}
