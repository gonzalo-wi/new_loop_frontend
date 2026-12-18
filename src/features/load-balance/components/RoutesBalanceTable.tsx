import { Fragment, useMemo, useState } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight, Truck } from 'lucide-react'
import { ExportButton, Panel } from '@/shared/components/ui'
import type { CsvRange } from '@/shared/lib/csv'
import { cn } from '@/shared/lib/utils'
import type { TableSort } from '@/shared/types'
import { formatCount } from '@/features/performance/lib/format'
import { nextSort } from '@/features/performance/lib/sortRows'
import { buildRouteExport } from '../lib/exportColumns'
import { formatUnitsPerTrip, surplusText } from '../lib/format'
import {
  routeDetail,
  sortRouteBalances,
  SURPLUS_HIGH_FROM,
  SURPLUS_WARN_FROM,
  type RouteBalance,
} from '../lib/loadBalance'
import type { LoadBalanceRow } from '../types'
import { LoadBar, stripes } from './LoadBar'
import { RouteDetailPanel } from './RouteDetailPanel'
import { SurplusValue } from './SurplusValue'

type Props = {
  routes: RouteBalance[]
  /** Counted rows: what the route detail shows. */
  rows: LoadBalanceRow[]
  /** Every row of the range: the export breaks each route down by every product. */
  exportRows: LoadBalanceRow[]
  range: CsvRange
}

type Column = { key: string; header: string; align?: 'right'; sortable?: boolean; title?: string; className?: string }

const COLUMNS: Column[] = [
  { key: 'route', header: 'Reparto', sortable: true },
  { key: 'trips', header: 'Viajes', align: 'right', sortable: true, title: 'Días con control de salida y de entrada' },
  { key: 'loaded', header: 'Cargado', align: 'right', sortable: true },
  { key: 'returnedFull', header: 'Volvió lleno', align: 'right', sortable: true },
  { key: 'bar', header: 'Carga', className: 'w-[26%] min-w-[160px]' },
  { key: 'surplusRate', header: 'Sobrante', align: 'right', sortable: true },
  { key: 'avgSurplusPerTrip', header: 'Por viaje', align: 'right', sortable: true, title: 'Unidades llenas que vuelven por viaje, en promedio' },
]

// The page answers "who carries too much", so it opens with the biggest surplus first.
const INITIAL_SORT: TableSort = { key: 'surplusRate', direction: 'desc' }
const PERCENT = 100
const percent = (rate: number) => `${Math.round(rate * PERCENT)} %`

function SortIcon({ active, direction }: { active: boolean; direction: TableSort['direction'] }) {
  if (!active) return <ArrowUpDown size={12} className="text-zinc-300" aria-hidden />
  return direction === 'asc'
    ? <ArrowUp size={12} className="text-zinc-700" aria-hidden />
    : <ArrowDown size={12} className="text-zinc-700" aria-hidden />
}

/** Every route ranked by surplus; a row opens its products and its trips. */
export function RoutesBalanceTable({ routes, rows, exportRows, range }: Props) {
  const [sort, setSort] = useState<TableSort>(INITIAL_SORT)
  const [openKey, setOpenKey] = useState<string | null>(null)
  const sorted = useMemo(() => sortRouteBalances(routes, sort), [routes, sort])
  const routeExport = useMemo(() => buildRouteExport(sorted, exportRows), [sorted, exportRows])
  const detail = useMemo(() => (openKey === null ? null : routeDetail(rows, openKey)), [rows, openKey])
  const maxLoad = Math.max(0, ...routes.map((r) => Math.max(r.loaded, r.returnedFull)))

  return (
    <Panel
      title="Sobrante por reparto"
      description="Tocá un reparto para ver qué productos le vuelven y en qué viajes."
      icon={Truck}
      actions={<ExportButton slug="carga-vs-descarga-repartos" range={range} rows={routeExport.rows} columns={routeExport.columns} />}
    >
      <p className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-zinc-100 px-5 py-2 text-xs text-zinc-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-5 rounded-sm bg-zinc-800" aria-hidden /> Salió y no volvió lleno
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-5 rounded-sm" style={stripes('ok')} aria-hidden /> Volvió lleno
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-5 rounded-sm" style={stripes('warn')} aria-hidden /> desde {percent(SURPLUS_WARN_FROM)}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-5 rounded-sm" style={stripes('high')} aria-hidden /> desde {percent(SURPLUS_HIGH_FROM)}
        </span>
        <span className="text-zinc-500">El largo de la barra compara la carga con la del reparto que más llevó.</span>
      </p>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] table-auto border-collapse">
          <thead>
            <tr className="border-b border-zinc-200 bg-zinc-50">
              {COLUMNS.map((col) => {
                const active = sort.key === col.key
                const descriptionId = col.title ? `col-description-${col.key}` : undefined
                return (
                  <th
                    key={col.key}
                    scope="col"
                    title={col.title}
                    aria-sort={active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : undefined}
                    className={cn(
                      'whitespace-nowrap px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-zinc-500',
                      col.align === 'right' && 'text-right',
                      col.key === 'route' && 'pl-5',
                      col.className
                    )}
                  >
                    {col.sortable ? (
                      <button
                        type="button"
                        aria-describedby={descriptionId}
                        onClick={() => setSort((current) => nextSort(current, col.key))}
                        className={cn('inline-flex items-center gap-1 uppercase tracking-wider hover:text-zinc-900', active && 'text-zinc-900')}
                      >
                        {col.header}
                        <SortIcon active={active} direction={sort.direction} />
                      </button>
                    ) : (
                      col.header
                    )}
                    {/* The tooltip is only for the mouse: screen readers get the same text here. */}
                    {col.title && <span id={descriptionId} className="sr-only">{col.title}</span>}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {sorted.map((route, index) => {
              const open = route.key === openKey
              const detailId = `route-detail-${index}`
              const barSummary = `Cargó ${formatCount(route.loaded)} · volvieron llenas ${formatCount(route.returnedFull)} (${surplusText(route)})`
              return (
                <Fragment key={route.key}>
                  <tr
                    onClick={() => setOpenKey(open ? null : route.key)}
                    className={cn('cursor-pointer transition-colors hover:bg-zinc-50/70', open ? 'bg-zinc-50/70' : 'bg-white')}
                  >
                    <th scope="row" className="py-3 pl-5 pr-4 text-left text-sm font-normal">
                      <button
                        type="button"
                        aria-expanded={open}
                        aria-controls={detailId}
                        // The row already toggles on click; without this the click would count twice.
                        onClick={(event) => {
                          event.stopPropagation()
                          setOpenKey(open ? null : route.key)
                        }}
                        className="inline-flex items-center gap-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
                      >
                        <ChevronRight size={14} className={cn('shrink-0 text-zinc-400 transition-transform motion-reduce:transition-none', open && 'rotate-90')} aria-hidden />
                        <span className="font-semibold tabular-nums text-zinc-900">{route.routeCode}</span>
                        <span className="text-xs text-zinc-500">{route.branchName}</span>
                      </button>
                    </th>
                    <td className="px-4 py-3 text-right text-sm tabular-nums text-zinc-700">{formatCount(route.trips)}</td>
                    <td className="px-4 py-3 text-right text-sm tabular-nums text-zinc-700">{formatCount(route.loaded)}</td>
                    <td className="px-4 py-3 text-right text-sm tabular-nums text-zinc-700">{formatCount(route.returnedFull)}</td>
                    <td className="px-4 py-3" title={barSummary}>
                      <span className="sr-only">{barSummary}</span>
                      <LoadBar loaded={route.loaded} returnedFull={route.returnedFull} scaleMax={maxLoad} />
                    </td>
                    <td className="px-4 py-3 text-right text-sm"><SurplusValue balance={route} /></td>
                    <td className="px-4 py-3 pr-5 text-right text-sm tabular-nums text-zinc-700">{formatUnitsPerTrip(route.avgSurplusPerTrip)}</td>
                  </tr>
                  {open && detail && (
                    <tr id={detailId}>
                      <td colSpan={COLUMNS.length} className="p-0">
                        <RouteDetailPanel detail={detail} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}
