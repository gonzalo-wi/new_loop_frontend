import { CSV_MIME, csvFileName, downloadFile, toCsv, type CsvColumn, type CsvRange } from './csv'
import { sheetNameFor, toXlsx, XLSX_MIME } from './xlsx'

export type ExportFormat = 'csv' | 'xlsx'

export type ExportFile = { content: BlobPart; fileName: string; mimeType: string }

export const EXPORT_OPTIONS: { format: ExportFormat; label: string }[] = [
  { format: 'csv', label: 'CSV' },
  { format: 'xlsx', label: 'Excel (.xlsx)' },
]

/** "<slug>-<from>-a-<to>.<csv|xlsx>". */
export function exportFileName(slug: string, range: CsvRange, format: ExportFormat): string {
  const name = csvFileName(slug, range)
  return format === 'csv' ? name : `${name.slice(0, -'.csv'.length)}.xlsx`
}

export function buildExport<T>(
  format: ExportFormat,
  rows: T[],
  columns: CsvColumn<T>[],
  slug: string,
  range: CsvRange,
): ExportFile {
  const fileName = exportFileName(slug, range, format)
  return format === 'csv'
    ? { content: toCsv(rows, columns), fileName, mimeType: CSV_MIME }
    : { content: toXlsx(rows, columns, sheetNameFor(slug)), fileName, mimeType: XLSX_MIME }
}

export function exportRows<T>(
  format: ExportFormat,
  rows: T[],
  columns: CsvColumn<T>[],
  slug: string,
  range: CsvRange,
): void {
  const file = buildExport(format, rows, columns, slug, range)
  downloadFile(file.content, file.fileName, file.mimeType)
}
