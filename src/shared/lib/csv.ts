export type CsvValue = number | string | null

export type CsvColumn<T> = { header: string; exportValue: (row: T) => CsvValue }

export type CsvRange = { from: string; to: string }

// Excel in Spanish (Argentina) splits on ";" and reads "," as the decimal mark; the byte order mark
// makes it read the file as UTF-8, so accents survive (FR-44).
const BOM = '﻿'
const SEPARATOR = ';'
const LINE = '\r\n'
const NEEDS_QUOTES = /[;"\r\n]/
// A cell starting with one of these is run as a formula by Excel (tab and carriage return too: OWASP).
const FORMULA_START = /^[=+\-@\t\r]/
export const CSV_MIME = 'text/csv;charset=utf-8'
const REVOKE_AFTER_MS = 10_000
const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/

function cell(value: CsvValue): string {
  if (value === null) return ''
  if (typeof value === 'number') return String(value).replace('.', ',')
  const text = FORMULA_START.test(value) ? `'${value}` : value
  return NEEDS_QUOTES.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function toCsv<T>(rows: T[], columns: CsvColumn<T>[]): string {
  const lines = [
    columns.map((c) => cell(c.header)),
    ...rows.map((row) => columns.map((c) => cell(c.exportValue(row)))),
  ]
  return BOM + lines.map((line) => line.join(SEPARATOR)).join(LINE) + LINE
}

/** "<slug>-<from>-a-<to>.csv": the slug names the page and the panel (e.g. "repartos-rechazos"). */
export function csvFileName(slug: string, range: CsvRange): string {
  return `${slug}-${range.from}-a-${range.to}.csv`
}

/** A yyyy-MM-dd day as dd/MM/yyyy, the way Excel in Spanish reads a date. Never goes through Date (no time zone). */
export function csvDay(isoDay: string): string {
  const match = ISO_DAY.exec(isoDay)
  return match ? `${match[3]}/${match[2]}/${match[1]}` : isoDay
}

/** Rounds to one decimal, so a rate or an average does not export a dozen digits. */
export function csvDecimal(value: number | null): number | null {
  return value === null ? null : Math.round(value * 10) / 10
}

/** Hands the content to the browser as a file download. */
export function downloadFile(content: BlobPart, fileName: string, mimeType: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  // Revoking right away can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_AFTER_MS)
}
