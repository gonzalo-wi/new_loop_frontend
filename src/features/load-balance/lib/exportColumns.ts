import { csvDay, csvDecimal, type CsvColumn } from '@/shared/lib/csv'
import { compareRouteCodes } from '@/shared/lib/routeCode'
import type { LoadBalanceRow } from '../types'
import { routeKey, type ProductBalance, type RouteBalance } from './loadBalance'
import { productCellColumns, productCellsBy, yesNo } from './tripExport'

const PERCENT = 100

const percent = (rate: number | null) => csvDecimal(rate === null ? null : rate * PERCENT)

export const ROUTE_COLUMNS: CsvColumn<RouteBalance>[] = [
  { header: 'Reparto', exportValue: (r) => r.routeCode },
  { header: 'Sucursal', exportValue: (r) => r.branchName },
  { header: 'Viajes', exportValue: (r) => r.trips },
  { header: 'Unidades cargadas', exportValue: (r) => r.loaded },
  { header: 'Volvieron llenas', exportValue: (r) => r.returnedFull },
  { header: 'Sobrante %', exportValue: (r) => percent(r.surplusRate) },
  { header: 'Sobrante promedio por viaje', exportValue: (r) => csvDecimal(r.avgSurplusPerTrip) },
]

/**
 * The route ranking export: the route totals (counted products only, as on screen) followed by two
 * columns per product with every product the route carried, also the ones left out of the totals.
 */
export function buildRouteExport(
  routes: RouteBalance[],
  rows: LoadBalanceRow[]
): { rows: RouteBalance[]; columns: CsvColumn<RouteBalance>[] } {
  const cells = productCellsBy(rows, (r) => routeKey(r.routeCode, r.branchName))
  return { rows: routes, columns: [...ROUTE_COLUMNS, ...productCellColumns<RouteBalance>(rows, (r) => cells.get(r.key))] }
}

export const PRODUCT_COLUMNS: CsvColumn<ProductBalance>[] = [
  { header: 'Código', exportValue: (p) => p.productCode },
  { header: 'Producto', exportValue: (p) => p.productName },
  { header: 'Repartos', exportValue: (p) => p.routes },
  { header: 'Unidades cargadas', exportValue: (p) => p.loaded },
  { header: 'Volvieron llenas', exportValue: (p) => p.returnedFull },
  { header: 'Sobrante %', exportValue: (p) => percent(p.surplusRate) },
]

/** The rows as the backend sends them, for whoever wants to work the numbers in Excel. */
export const DETAIL_COLUMNS: CsvColumn<LoadBalanceRow>[] = [
  { header: 'Fecha', exportValue: (r) => csvDay(r.date) },
  { header: 'Reparto', exportValue: (r) => r.routeCode },
  { header: 'Sucursal', exportValue: (r) => r.branchName },
  { header: 'Código de producto', exportValue: (r) => r.productCode },
  { header: 'Producto', exportValue: (r) => r.productName },
  { header: 'Cargado', exportValue: (r) => r.loaded },
  { header: 'Volvió lleno', exportValue: (r) => r.returnedFull },
  { header: 'Diferencia', exportValue: (r) => r.loaded - r.returnedFull },
  { header: 'Tipo', exportValue: (r) => (r.productType === 'DESCARTABLE' ? 'Descartable' : 'Retornable') },
  { header: 'Siempre vuelve', exportValue: (r) => (r.alwaysReturns === true ? 'Sí' : 'No') },
  { header: 'Controló salida', exportValue: (r) => r.exitControllerName ?? null },
  { header: 'Controló entrada', exportValue: (r) => r.entryControllerName ?? null },
  { header: 'Camión ordenado salida', exportValue: (r) => yesNo(r.exitTruckOrdered) },
  { header: 'Camión ordenado entrada', exportValue: (r) => yesNo(r.entryTruckOrdered) },
]

export function sortDetailRows(rows: LoadBalanceRow[]): LoadBalanceRow[] {
  return [...rows].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      compareRouteCodes(a.routeCode, b.routeCode) ||
      a.branchName.localeCompare(b.branchName, 'es') ||
      a.productName.localeCompare(b.productName, 'es')
  )
}
