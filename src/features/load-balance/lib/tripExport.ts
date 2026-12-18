import { csvDay, type CsvColumn, type CsvValue } from '@/shared/lib/csv'
import { compareRouteCodes } from '@/shared/lib/routeCode'
import type { LoadBalanceRow } from '../types'
import { routeKey } from './loadBalance'

const YES = 'Sí'
const NO = 'No'
const NO_ORDER = Number.MAX_SAFE_INTEGER
const KEY_SEPARATOR = '\u0000'

type ProductCell = { loaded: number; returnedFull: number }

/** One trip (date + route + branch): the trip-level data once, and each product's figures by code. */
export type TripRow = {
  date: string
  routeCode: string
  branchName: string
  exitControllerName: string | null
  entryControllerName: string | null
  exitTruckOrdered: boolean | null
  entryTruckOrdered: boolean | null
  products: Map<string, ProductCell>
}

export const yesNo = (value: boolean | null | undefined): string | null =>
  value === true ? YES : value === false ? NO : null

type ProductColumn = { code: string; name: string; order: number }

function groupTrips(rows: LoadBalanceRow[]): TripRow[] {
  const trips = new Map<string, TripRow>()
  for (const r of rows) {
    const key = `${r.date}${KEY_SEPARATOR}${routeKey(r.routeCode, r.branchName)}`
    let trip = trips.get(key)
    if (!trip) {
      trip = {
        date: r.date,
        routeCode: r.routeCode,
        branchName: r.branchName,
        exitControllerName: r.exitControllerName ?? null,
        entryControllerName: r.entryControllerName ?? null,
        exitTruckOrdered: r.exitTruckOrdered ?? null,
        entryTruckOrdered: r.entryTruckOrdered ?? null,
        products: new Map(),
      }
      trips.set(key, trip)
    }
    const seen = trip.products.get(r.productCode)
    trip.products.set(r.productCode, {
      loaded: (seen?.loaded ?? 0) + r.loaded,
      returnedFull: (seen?.returnedFull ?? 0) + r.returnedFull,
    })
  }
  return [...trips.values()].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      compareRouteCodes(a.routeCode, b.routeCode) ||
      a.branchName.localeCompare(b.branchName, 'es')
  )
}

function productColumns(rows: LoadBalanceRow[]): ProductColumn[] {
  const byCode = new Map<string, ProductColumn>()
  for (const r of rows) {
    const order = r.productOrder ?? NO_ORDER
    const known = byCode.get(r.productCode)
    if (!known) byCode.set(r.productCode, { code: r.productCode, name: r.productName, order })
    else if (order < known.order) known.order = order
  }
  return [...byCode.values()].sort((a, b) => a.order - b.order || a.code.localeCompare(b.code, 'es'))
}

const FIXED_COLUMNS: CsvColumn<TripRow>[] = [
  { header: 'Fecha', exportValue: (t) => csvDay(t.date) },
  { header: 'Reparto', exportValue: (t) => t.routeCode },
  { header: 'Sucursal', exportValue: (t) => t.branchName },
  { header: 'Controló salida', exportValue: (t) => t.exitControllerName },
  { header: 'Controló entrada', exportValue: (t) => t.entryControllerName },
  { header: 'Camión ordenado salida', exportValue: (t) => yesNo(t.exitTruckOrdered) },
  { header: 'Camión ordenado entrada', exportValue: (t) => yesNo(t.entryTruckOrdered) },
]

export type ProductCells = Map<string, ProductCell>

/** Each product's figures added up per group (a trip, a route), keyed by product code. */
export function productCellsBy(rows: LoadBalanceRow[], keyOf: (row: LoadBalanceRow) => string): Map<string, ProductCells> {
  const groups = new Map<string, ProductCells>()
  for (const r of rows) {
    const key = keyOf(r)
    let cells = groups.get(key)
    if (!cells) {
      cells = new Map()
      groups.set(key, cells)
    }
    const seen = cells.get(r.productCode)
    cells.set(r.productCode, {
      loaded: (seen?.loaded ?? 0) + r.loaded,
      returnedFull: (seen?.returnedFull ?? 0) + r.returnedFull,
    })
  }
  return groups
}

/** Two columns ("cargado", "volvió lleno") per product present in the rows. Empty cell = product not there. */
export function productCellColumns<T>(rows: LoadBalanceRow[], cellsOf: (item: T) => ProductCells | undefined): CsvColumn<T>[] {
  const cellOf = (code: string, field: keyof ProductCell) => (item: T): CsvValue => cellsOf(item)?.get(code)?.[field] ?? null
  return productColumns(rows).flatMap((p): CsvColumn<T>[] => [
    { header: `${p.code} ${p.name} cargado`, exportValue: cellOf(p.code, 'loaded') },
    { header: `${p.code} ${p.name} volvió lleno`, exportValue: cellOf(p.code, 'returnedFull') },
  ])
}

/**
 * The "Por viaje" export: one row per trip and two columns per product present in the range
 * (every product, also the ones that always return and the disposables). Columns come from the data.
 */
export function buildTripExport(rows: LoadBalanceRow[]): { rows: TripRow[]; columns: CsvColumn<TripRow>[] } {
  return { rows: groupTrips(rows), columns: [...FIXED_COLUMNS, ...productCellColumns<TripRow>(rows, (t) => t.products)] }
}
