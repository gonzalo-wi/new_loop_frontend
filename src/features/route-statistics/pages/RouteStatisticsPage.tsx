import { Clock3, MessageSquareWarning, Sunrise, Truck } from 'lucide-react'
import { ErrorState, LoadingState, MetricBlock, PageHeader, Panel } from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'
import { StatisticsFilters } from '@/features/performance/components/StatisticsFilters'
import { usePerformanceFilters } from '@/features/performance/hooks/usePerformance'
import { formatCount } from '@/features/performance/lib/format'
import { routeStatisticsErrorMessage, useRouteStatistics } from '../hooks/useRouteStatistics'
import { formatDuration } from '../lib/duration'
import { StayPanel } from '../components/StayPanel'
import { ArrivalsByHourChart } from '../components/ArrivalsByHourChart'
import { ArrivalsByDayChart } from '../components/ArrivalsByDayChart'
import { MorningExitsPanel } from '../components/MorningExitsPanel'
import { RouteRejectionsTable } from '../components/RouteRejectionsTable'

export function RouteStatisticsPage() {
  // Same filters as the performance page: range and branch live in the address.
  const f = usePerformanceFilters()
  const { data, isLoading, isError, error, refetch, isFetching } = useRouteStatistics(f.filters, !f.error)

  const singleDay = f.filters.from === f.filters.to

  const arrivals = data?.arrivalsByDay.reduce((sum, d) => sum + d.total, 0) ?? 0
  const morning = data?.exitsByDay.reduce((sum, d) => sum + d.morning, 0) ?? 0
  const exits = data?.exitsByDay.reduce((sum, d) => sum + d.morning + d.dayBefore, 0) ?? 0
  const rejections = data?.rejectionsByRoute.reduce((sum, r) => sum + r.rejections, 0) ?? 0
  const stayNote = data
    ? [
        `${formatCount(data.stay.stays)} repartos medidos`,
        data.stay.withoutStay > 0 && `${formatCount(data.stay.withoutStay)} sin salida ese día`,
        data.stay.inconsistent > 0 && `${formatCount(data.stay.inconsistent)} con salida antes de la entrada`,
      ].filter(Boolean).join(' · ')
    : undefined

  return (
    <div className="pb-8">
      <PageHeader
        meta="Estadísticas"
        title="Repartos"
        description="Cuánto tarda cada camión adentro de la planta, a qué hora entran, cuántos vuelven por día y quién rechaza los controles."
        actions={<StatisticsFilters filters={f} />}
      />

      <div className="space-y-5 px-6">
        {f.error ? (
          <Panel>
            <p className="px-5 py-10 text-center text-sm text-amber-700">{f.error}</p>
          </Panel>
        ) : isLoading ? (
          <Panel>
            <LoadingState message="Calculando estadísticas de repartos…" />
          </Panel>
        ) : isError || !data ? (
          <Panel>
            <ErrorState message={routeStatisticsErrorMessage(error)} onRetry={() => refetch()} />
          </Panel>
        ) : (
          <div className={cn('space-y-5', isFetching && 'opacity-60')}>
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
              <MetricBlock label="Tiempo adentro (promedio)" icon={Clock3} value={formatDuration(data.stay.avgSeconds)}
                           note={`Mediana ${formatDuration(data.stay.medianSeconds)} · ${stayNote}`} />
              <MetricBlock label="Repartos que volvieron" icon={Truck} value={formatCount(arrivals)}
                           note="Con control de entrada" />
              <MetricBlock
                label="Salidas a la mañana"
                icon={Sunrise}
                accent={morning > 0 ? 'amber' : 'default'}
                value={formatCount(morning)}
                note={`De ${formatCount(exits)} salidas del período`}
              />
              <MetricBlock
                label="Rechazos del chofer"
                icon={MessageSquareWarning}
                accent={rejections > 0 ? 'red' : 'default'}
                value={formatCount(rejections)}
                note={`${formatCount(data.rejectionsByRoute.length)} repartos`}
              />
            </div>

            <StayPanel byBranch={data.stayByBranch} byRoute={data.stayByRoute} range={f.filters} />
            <div className="grid gap-5 xl:grid-cols-2">
              {/* A new range or branch closes the open hour; a background refetch keeps it. */}
              <ArrivalsByHourChart key={`${f.filters.from}-${f.filters.to}-${f.branchId}`}
                                   hours={data.arrivalsByHour} singleDay={singleDay}
                                   range={f.filters} branchId={f.filters.branchId} />
              <ArrivalsByDayChart days={data.arrivalsByDay} range={f.filters} />
            </div>
            <MorningExitsPanel days={data.exitsByDay} byRoute={data.morningExitsByRoute} range={f.filters} />
            <RouteRejectionsTable rows={data.rejectionsByRoute} range={f.filters} />
          </div>
        )}
      </div>
    </div>
  )
}
