import { useId } from 'react'
import { Download } from 'lucide-react'
import { csvFileName, downloadCsv, toCsv, type CsvColumn, type CsvRange } from '@/shared/lib/csv'

type Props<T> = {
  /** Names the file: page and panel, e.g. "repartos-rechazos". */
  slug: string
  range: CsvRange
  rows: T[]
  columns: CsvColumn<T>[]
  label?: string
}

const DEFAULT_LABEL = 'Exportar CSV'
const NOTHING_TO_EXPORT = 'No hay datos para exportar en este período'

/** Downloads the rows as they are shown, in the same order (FR-44). */
export function ExportCsvButton<T>({ slug, range, rows, columns, label = DEFAULT_LABEL }: Props<T>) {
  const empty = rows.length === 0
  const reasonId = useId()
  return (
    <>
    <button
      type="button"
      disabled={empty}
      title={empty ? NOTHING_TO_EXPORT : undefined}
      aria-describedby={empty ? reasonId : undefined}
      onClick={() => downloadCsv(toCsv(rows, columns), csvFileName(slug, range))}
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-600 shadow-card transition-colors hover:bg-zinc-50 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white disabled:hover:text-zinc-600"
    >
      <Download size={13} aria-hidden />
      {label}
    </button>
    {/* A disabled button gets no tooltip on touch or keyboard: the reason is also read from here. */}
    {empty && <span id={reasonId} className="sr-only">{NOTHING_TO_EXPORT}</span>}
    </>
  )
}
