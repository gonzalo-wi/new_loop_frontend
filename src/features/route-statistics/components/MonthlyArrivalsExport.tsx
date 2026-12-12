import { useState } from 'react'
import { AlertTriangle, ChevronLeft, ChevronRight, Download, Loader2 } from 'lucide-react'
import { ExportMenu } from '@/shared/components/ui'
import { toIsoDay } from '@/features/performance/lib/dateRange'
import { arrivalsExportErrorMessage, useArrivalsExport } from '../hooks/useArrivalsExport'
import { LATE_AFTER, monthLabel, monthOf, monthPhrase, shiftMonth } from '../lib/arrivals'
import { formatClock } from '../lib/duration'

type Props = {
  /** The month the picker starts on: the one of the page's "Desde". */
  initialMonth: string
  branchId: string | undefined
}

const STEP_BUTTON =
  'flex h-7 w-7 items-center justify-center rounded text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 disabled:pointer-events-none disabled:opacity-30'

/**
 * The month's arrivals are exported, never shown (agreed with the plant): pick a month, get one row
 * per route and day with its hour range and whether it came back after 19:00.
 */
export function MonthlyArrivalsExport({ initialMonth, branchId }: Props) {
  const [month, setMonth] = useState(initialMonth)
  const exportMonth = useArrivalsExport(branchId)
  const currentMonth = monthOf(toIsoDay(new Date()))
  const result = exportMonth.data?.month === month ? exportMonth.data : null

  const pick = (next: string) => {
    setMonth(next)
    // The message of the previous month no longer applies.
    exportMonth.reset()
  }

  return (
    <div className="border-t border-zinc-100 bg-zinc-50/60 px-5 py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-56">
          <p className="text-sm font-medium text-zinc-900">Llegadas de todo un mes</p>
          <p className="text-xs text-zinc-500">
            Un archivo (CSV o Excel) con un renglón por reparto y día, el rango horario y quién llegó después de las {formatClock(LATE_AFTER)}.
            {branchId && ' Solo de la sucursal elegida arriba.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-md border border-zinc-200 bg-white p-0.5 shadow-card" role="group" aria-label="Mes a exportar">
            <button type="button" className={STEP_BUTTON} aria-label="Mes anterior" disabled={exportMonth.isPending}
              onClick={() => pick(shiftMonth(month, -1))}>
              <ChevronLeft size={14} />
            </button>
            <span className="w-32 text-center text-sm font-medium tabular-nums text-zinc-900" aria-live="polite">
              {monthLabel(month)}
            </span>
            <button
              type="button"
              className={STEP_BUTTON}
              aria-label="Mes siguiente"
              // While an export is in flight the month on screen must stay the one being downloaded.
              disabled={exportMonth.isPending || month >= currentMonth}
              onClick={() => pick(shiftMonth(month, 1))}
            >
              <ChevronRight size={14} />
            </button>
          </div>

          <ExportMenu
            busy={exportMonth.isPending}
            onSelect={(format) => exportMonth.mutate({ month, format })}
            className="inline-flex h-8 items-center gap-1.5 rounded-md bg-zinc-900 px-3 text-xs font-medium text-white transition-colors hover:bg-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 aria-disabled:cursor-default aria-disabled:opacity-60 aria-disabled:hover:bg-zinc-900"
          >
            {exportMonth.isPending ? <Loader2 size={13} className="animate-spin" aria-hidden /> : <Download size={13} aria-hidden />}
            {exportMonth.isPending ? 'Preparando…' : 'Exportar llegadas'}
          </ExportMenu>
        </div>
      </div>

      <div aria-live="polite">
        {exportMonth.isError && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-red-700">
            <AlertTriangle size={13} aria-hidden />
            {arrivalsExportErrorMessage(exportMonth.error)}
          </p>
        )}
        {result && result.rows === 0 && (
          <p className="mt-2 text-xs text-amber-700">
            No hubo llegadas en {monthPhrase(month)}: no hay nada para exportar.
          </p>
        )}
        {result && result.rows > 0 && (
          <p className="mt-2 text-xs text-zinc-500">
            Se descargaron {result.rows.toLocaleString('es-AR')} llegadas de {monthPhrase(month)}.
          </p>
        )}
      </div>
    </div>
  )
}
