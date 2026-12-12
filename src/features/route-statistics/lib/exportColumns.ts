import { csvDay, csvDecimal, type CsvColumn } from '@/shared/lib/csv'
import { hourRange } from '@/shared/lib/time'
import type { BranchStay, DailyArrivals, DailyExits, HourArrivals, RouteCount, RouteRejections, RouteStay } from '../types'

// What each panel of the route statistics page downloads: plain numbers, no units (FR-44).

const SECONDS_PER_MINUTE = 60
const PERCENT = 100
// Old rejections imported from the audit history may have kept no route.
export const UNKNOWN_ROUTE = 'Sin reparto'

const minutes = (seconds: number | null) => csvDecimal(seconds === null ? null : seconds / SECONDS_PER_MINUTE)

export const HOUR_COLUMNS: CsvColumn<HourArrivals>[] = [
  { header: 'Rango horario', exportValue: (h) => hourRange(h.hour) },
  { header: 'Repartos', exportValue: (h) => h.count },
]

/** One column per branch, in the order the backend lists them. */
export function dayArrivalColumns(days: DailyArrivals[]): CsvColumn<DailyArrivals>[] {
  const branches = days[0]?.branches ?? []
  return [
    { header: 'Fecha', exportValue: (d) => csvDay(d.date) },
    ...branches.map((branch) => ({
      header: branch.branchName,
      exportValue: (d: DailyArrivals) => d.branches.find((b) => b.branchId === branch.branchId)?.count ?? 0,
    })),
    { header: 'Total', exportValue: (d) => d.total },
  ]
}

export const STAY_BRANCH_COLUMNS: CsvColumn<BranchStay>[] = [
  { header: 'Sucursal', exportValue: (b) => b.branchName },
  { header: 'Tiempo adentro promedio (min)', exportValue: (b) => minutes(b.avgSeconds) },
  { header: 'Repartos medidos', exportValue: (b) => b.stays },
]

export const STAY_ROUTE_COLUMNS: CsvColumn<RouteStay>[] = [
  { header: 'Reparto', exportValue: (r) => r.routeCode },
  { header: 'Sucursal', exportValue: (r) => r.branchName },
  { header: 'Tiempo adentro promedio (min)', exportValue: (r) => minutes(r.avgSeconds) },
  { header: 'Días medidos', exportValue: (r) => r.stays },
]

export const MORNING_DAY_COLUMNS: CsvColumn<DailyExits>[] = [
  { header: 'Fecha', exportValue: (d) => csvDay(d.date) },
  { header: 'Salidas a la mañana', exportValue: (d) => d.morning },
  { header: 'Salidas el día anterior', exportValue: (d) => d.dayBefore },
  { header: 'Repartos que salieron a la mañana', exportValue: (d) => d.morningRoutes.map((r) => `${r.routeCode} (${r.branchName})`).join(', ') },
]

export const MORNING_ROUTE_COLUMNS: CsvColumn<RouteCount>[] = [
  { header: 'Reparto', exportValue: (r) => r.routeCode },
  { header: 'Sucursal', exportValue: (r) => r.branchName },
  { header: 'Salidas a la mañana', exportValue: (r) => r.count },
]

export const REJECTION_COLUMNS: CsvColumn<RouteRejections>[] = [
  { header: 'Reparto', exportValue: (r) => r.routeCode ?? UNKNOWN_ROUTE },
  { header: 'Sucursal', exportValue: (r) => r.branchName ?? '' },
  { header: 'Rechazos', exportValue: (r) => r.rejections },
  { header: 'Controles rechazados', exportValue: (r) => r.rejectedControls },
  { header: 'Entradas', exportValue: (r) => r.arrivals },
  { header: '% de entradas rechazadas', exportValue: (r) => csvDecimal(r.rate === null ? null : r.rate * PERCENT) },
  { header: 'Motivos', exportValue: (r) => r.reasons.map((reason) => `${reason.reason} (${reason.count})`).join(', ') },
]
