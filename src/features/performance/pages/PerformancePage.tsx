import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, ClipboardCheck, Droplets, Gauge, MessageSquareWarning, Truck } from 'lucide-react'
import {
  ErrorState,
  ExportCsvButton,
  LoadingState,
  MetricBlock,
  PageHeader,
  Panel,
} from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'
import type { ID } from '@/shared/types'
import {
  requestErrorMessage,
  usePerformanceFilters,
  usePerformanceSummary,
  usePreviousSummary,
} from '../hooks/usePerformance'
import { REASON_COLUMNS } from '../lib/exportColumns'
import { formatCount, formatDelta, formatPercent } from '../lib/format'
import { summaryTotals, totalsDelta } from '../lib/summary'
import type { UserPerformance } from '../types'
import { StatisticsFilters } from '../components/StatisticsFilters'
import { ControlsTable } from '../components/ControlsTable'
import { DispensersTable } from '../components/DispensersTable'
import { MissingEntriesPanel } from '../components/MissingEntriesPanel'
import { ReasonList } from '../components/ReasonList'
import { UserDetailModal } from '../components/UserDetailModal'

export function PerformancePage() {
  const f = usePerformanceFilters()
  const { data: summary, isLoading, isError, error, refetch, isFetching } = usePerformanceSummary(f.filters, !f.error)
  const { data: previous } = usePreviousSummary(f.filters, !f.error)
  // The order of the table the detail was opened from; after a reload, the order the API returned.
  const [order, setOrder] = useState<ID[] | null>(null)

  const totals = useMemo(() => (summary ? summaryTotals(summary.users, summary.coverage) : null), [summary])
  const delta = useMemo(
    () => (totals && previous ? totalsDelta(totals, summaryTotals(previous.users, previous.coverage)) : null),
    [totals, previous]
  )
  const selected = summary?.users.find((u) => u.userId !== null && u.userId === f.userId) ?? null
  const navigable = order ?? summary?.users.flatMap((u) => (u.userId === null ? [] : [u.userId])) ?? []
  const position = selected?.userId ? navigable.indexOf(selected.userId) : -1
  const neighbour = (step: number) => {
    const id = navigable[position + step]
    return position >= 0 && id ? () => f.setUserId(id) : null
  }

  // A user in the address that does not exist in this view is dropped (FR-40); the branch is checked by StatisticsFilters.
  const { userId, setUserId } = f
  useEffect(() => {
    if (summary && userId && !selected) setUserId(null)
  }, [summary, userId, selected, setUserId])

  const openDetail = (user: UserPerformance, ordered: UserPerformance[]) => {
    setOrder(ordered.flatMap((u) => (u.userId === null ? [] : [u.userId])))
    f.setUserId(user.userId)
  }

  const vsPrevious = (value: number | null | undefined, unit = '') =>
    value === null || value === undefined ? undefined : `${formatDelta(value)}${unit} vs. período anterior`

  return (
    <div className="pb-8">
      <PageHeader
        meta="Estadísticas"
        title="Desempeño"
        description="Cómo trabaja cada controlador: errores en los controles de stock y ritmo de carga de dispensers."
        actions={<StatisticsFilters filters={f} />}
      />

      <div className="space-y-5 px-6">
        {f.error ? (
          <Panel>
            <p className="px-5 py-10 text-center text-sm text-amber-700">{f.error}</p>
          </Panel>
        ) : isLoading ? (
          <Panel>
            <LoadingState message="Calculando desempeño…" />
          </Panel>
        ) : isError || !summary || !totals ? (
          <Panel>
            <ErrorState message={requestErrorMessage(error)} onRetry={() => refetch()} />
          </Panel>
        ) : (
          <div className={cn('space-y-5', isFetching && 'opacity-60')}>
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-6">
              <MetricBlock label="Controles enviados" icon={ClipboardCheck} value={formatCount(totals.submitted)}
                           note={vsPrevious(delta?.submitted)} />
              <MetricBlock
                label="Controles mal hechos"
                icon={AlertTriangle}
                accent={totals.faulty > 0 ? 'red' : 'default'}
                value={formatCount(totals.faulty)}
                note={vsPrevious(delta?.faulty) ?? 'Rechazados, editados o corregidos'}
              />
              <MetricBlock label="% de error" icon={Gauge} value={formatPercent(totals.errorPercent)}
                           note={vsPrevious(delta?.errorPoints, ' pts')} />
              <MetricBlock label="Rechazos del chofer" icon={MessageSquareWarning} value={formatCount(totals.rejectionRounds)}
                           note={vsPrevious(delta?.rejectionRounds)} />
              <MetricBlock label="Movimientos de dispensers" icon={Droplets} value={formatCount(totals.movements)}
                           note={vsPrevious(delta?.movements) ?? `${formatCount(totals.slowLoads)} cargas lentas (+30 min)`} />
              <MetricBlock
                label="Repartos sin entrada"
                icon={Truck}
                accent={totals.missingEntries > 0 ? 'amber' : 'default'}
                value={formatCount(totals.missingEntries)}
                note={vsPrevious(delta?.missingEntries)}
              />
            </div>

            <ControlsTable users={summary.users} range={f.filters} selectedUserId={selected?.userId ?? null} onSelect={openDetail} />
            <DispensersTable users={summary.users} range={f.filters} selectedUserId={selected?.userId ?? null} onSelect={openDetail} />

            <div className="grid gap-5 xl:grid-cols-2">
              <MissingEntriesPanel coverage={summary.coverage} range={f.filters} />
              <Panel
                title="Motivos más frecuentes"
                description="De rechazos (chofer) y correcciones (supervisor), por quién los escribió."
                icon={MessageSquareWarning}
                actions={<ExportCsvButton slug="desempeno-motivos" range={f.filters} rows={summary.topReasons} columns={REASON_COLUMNS} />}
              >
                <ReasonList reasons={summary.topReasons} showAuthor emptyText="No hubo rechazos ni correcciones en el período." />
              </Panel>
            </div>
          </div>
        )}
      </div>

      {selected && (
        <UserDetailModal
          user={selected}
          filters={f.filters}
          onClose={() => f.setUserId(null)}
          onPrevious={neighbour(-1)}
          onNext={neighbour(1)}
        />
      )}
    </div>
  )
}
