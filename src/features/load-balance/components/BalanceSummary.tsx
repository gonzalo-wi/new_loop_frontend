import { ExportButton } from '@/shared/components/ui'
import type { CsvRange } from '@/shared/lib/csv'
import { formatCount } from '@/features/performance/lib/format'
import { useMemo } from 'react'
import { DETAIL_COLUMNS, sortDetailRows } from '../lib/exportColumns'
import { buildTripExport } from '../lib/tripExport'
import { balanceSentence } from '../lib/format'
import { surplusLevel, type Headline } from '../lib/loadBalance'
import type { LoadBalanceRow } from '../types'
import { LoadBar, stripes } from './LoadBar'

type Props = {
  headline: Headline
  /** Every row of the range, also the ones that are not counted: the exports carry them all. */
  rows: LoadBalanceRow[]
  range: CsvRange
}

/** The whole range as one load: what went out and stayed out, and what came back full. */
export function BalanceSummary({ headline, rows, range }: Props) {
  const kept = Math.max(0, headline.loaded - headline.returnedFull)
  const level = surplusLevel(headline.surplusRate)
  const tripExport = useMemo(() => buildTripExport(rows), [rows])

  return (
    <section className="flex flex-col justify-between gap-4 rounded-lg border border-zinc-200 bg-white p-5 shadow-card">
      <div className="flex items-start justify-between gap-4">
        <h2 className="max-w-[28ch] text-lg font-semibold leading-snug tracking-tight text-zinc-900">
          {balanceSentence(headline)}
        </h2>
        <div className="flex shrink-0 flex-wrap justify-end gap-2">
          <ExportButton
            slug="carga-vs-descarga-por-viaje"
            range={range}
            rows={tripExport.rows}
            columns={tripExport.columns}
            label="Exportar por viaje"
          />
          <ExportButton
            slug="carga-vs-descarga-detalle"
            range={range}
            rows={sortDetailRows(rows)}
            columns={DETAIL_COLUMNS}
            label="Exportar detalle"
          />
        </div>
      </div>

      <div>
        <LoadBar loaded={headline.loaded} returnedFull={headline.returnedFull} scaleMax={Math.max(headline.loaded, headline.returnedFull)} size="lg" />
        <dl className="mt-2.5 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-xs text-zinc-500">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm bg-zinc-800" aria-hidden />
            <dt>Salió y no volvió lleno</dt>
            <dd className="font-semibold tabular-nums text-zinc-900">{formatCount(kept)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={stripes(level)} aria-hidden />
            <dt>Volvió lleno</dt>
            <dd className="font-semibold tabular-nums text-zinc-900">{formatCount(headline.returnedFull)}</dd>
          </div>
        </dl>
      </div>
    </section>
  )
}
