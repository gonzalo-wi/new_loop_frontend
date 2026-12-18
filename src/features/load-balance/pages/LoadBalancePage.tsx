import { useMemo } from 'react'
import { PackageCheck, PackageOpen, TriangleAlert, Undo2 } from 'lucide-react'
import { EmptyState, ErrorState, LoadingState, MetricBlock, PageHeader, Panel } from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'
import { StatisticsFilters } from '@/features/performance/components/StatisticsFilters'
import { usePerformanceFilters } from '@/features/performance/hooks/usePerformance'
import { formatCount } from '@/features/performance/lib/format'
import { loadBalanceErrorMessage, useLoadBalance } from '../hooks/useLoadBalance'
import { surplusText } from '../lib/format'
import { balanceView, countedRows, disposableRows } from '../lib/rowFlags'
import {
  headline,
  hasNoRegisteredLoad,
  MIN_TRIPS_FOR_TOP,
  summarizeProducts,
  summarizeRoutes,
  surplusLevel,
  type SurplusLevel,
} from '../lib/loadBalance'
import { NothingCountedPanel } from '../components/NothingCountedPanel'
import { BalanceSummary } from '../components/BalanceSummary'
import { ProductsBalanceTable } from '../components/ProductsBalanceTable'
import { RoutesBalanceTable } from '../components/RoutesBalanceTable'

const ACCENT: Record<SurplusLevel, 'default' | 'amber' | 'red'> = { none: 'default', ok: 'default', warn: 'amber', high: 'red' }

const NOT_COUNTED_NOTE =
  'No se cuentan los productos que siempre vuelven (cajones, canastas, carros, racks, pallets) ni los descartables, que van aparte.'
const DISPOSABLES_TITLE = 'Descartables'
const DISPOSABLES_DESCRIPTION = 'Si vuelven llenos, el reparto está saliendo con más consumibles de los que necesita.'
const DISPOSABLES_SLUG = 'carga-vs-descarga-descartables'

const plural = (count: number, one: string, many: string) => `${formatCount(count)} ${count === 1 ? one : many}`

export function LoadBalancePage() {
  // Same filters as the route statistics page: range and branch live in the address.
  const f = usePerformanceFilters()
  const { data, isLoading, isError, error, refetch, isFetching } = useLoadBalance(f.filters, !f.error)

  const rows = data?.rows
  const summary = useMemo(
    () => {
      if (!rows) return null
      const counted = countedRows(rows)
      return {
        counted,
        headline: headline(counted),
        routes: summarizeRoutes(counted),
        products: summarizeProducts(counted),
        disposables: summarizeProducts(disposableRows(rows)),
      }
    },
    [rows]
  )
  const top = summary?.headline.topRoute ?? null

  return (
    <div className="pb-8">
      <PageHeader
        meta="Estadísticas"
        title="Carga vs descarga"
        description="Qué repartos salen con más mercadería de la que dejan. El sobrante son las unidades que volvieron llenas, sobre el total que se cargó."
        actions={<StatisticsFilters filters={f} />}
      />

      <div className="space-y-5 px-6">
        {f.error ? (
          <Panel>
            <p className="px-5 py-10 text-center text-sm text-amber-700">{f.error}</p>
          </Panel>
        ) : isLoading ? (
          <Panel>
            <LoadingState message="Comparando lo que salió con lo que volvió…" />
          </Panel>
        ) : isError || !rows || !summary ? (
          <Panel>
            <ErrorState message={loadBalanceErrorMessage(error)} onRetry={() => refetch()} />
          </Panel>
        ) : rows.length === 0 ? (
          <Panel>
            <EmptyState
              icon={PackageOpen}
              title="No hay repartos con salida y entrada en este período"
              description="Solo se comparan los repartos que tienen control de salida y de entrada para la misma fecha. Probá con otro rango."
            />
          </Panel>
        ) : balanceView(rows) === 'nothing-counted' ? (
          <div className={cn('space-y-5', isFetching && 'opacity-60')}>
            <p className="text-xs text-zinc-500">{NOT_COUNTED_NOTE}</p>
            <NothingCountedPanel rows={rows} range={f.filters} />
            {summary.disposables.length > 0 && (
              <ProductsBalanceTable
                products={summary.disposables}
                range={f.filters}
                title={DISPOSABLES_TITLE}
                description={DISPOSABLES_DESCRIPTION}
                slug={DISPOSABLES_SLUG}
              />
            )}
          </div>
        ) : (
          <div className={cn('space-y-5', isFetching && 'opacity-60')}>
            <p className="text-xs text-zinc-500">{NOT_COUNTED_NOTE}</p>
            <div className="grid grid-cols-2 gap-4 xl:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
              <div className="col-span-2 grid xl:col-span-1">
                <BalanceSummary headline={summary.headline} rows={rows} range={f.filters} />
              </div>
              <MetricBlock
                label="Unidades cargadas"
                icon={PackageCheck}
                value={formatCount(summary.headline.loaded)}
                note={`${plural(summary.headline.trips, 'viaje', 'viajes')} de ${plural(summary.headline.routes, 'reparto', 'repartos')}`}
              />
              <MetricBlock
                label="Volvieron llenas"
                icon={Undo2}
                accent={ACCENT[surplusLevel(summary.headline.surplusRate)]}
                value={formatCount(summary.headline.returnedFull)}
                note={hasNoRegisteredLoad(summary.headline) ? surplusText(summary.headline) : `${surplusText(summary.headline)} de lo cargado`}
              />
              <MetricBlock
                label="Mayor sobrante"
                icon={TriangleAlert}
                accent={ACCENT[surplusLevel(top?.surplusRate ?? null)]}
                value={top?.routeCode ?? '—'}
                note={
                  top
                    ? `Reparto de ${top.branchName} · ${surplusText(top)} de su carga`
                    : `Ningún reparto tiene ${MIN_TRIPS_FOR_TOP} viajes en el período: con menos, un solo día decide el ranking.`
                }
                className="col-span-2 xl:col-span-1"
              />
            </div>

            <RoutesBalanceTable key={`${f.filters.from}-${f.filters.to}-${f.branchId}`}
                                routes={summary.routes} rows={summary.counted} exportRows={rows} range={f.filters} />
            <ProductsBalanceTable products={summary.products} range={f.filters} />
            {summary.disposables.length > 0 && (
              <ProductsBalanceTable
                products={summary.disposables}
                range={f.filters}
                title={DISPOSABLES_TITLE}
                description={DISPOSABLES_DESCRIPTION}
                slug={DISPOSABLES_SLUG}
              />
            )}
          </div>
        )}
      </div>
    </div>
  )
}
