import { compareRouteCodes } from '@/shared/lib/routeCode'
import type { TableSort } from '@/shared/types'
import type { LoadBalanceRow } from '../types'

// Surplus = units that came back full out of the units loaded. A route that brings back a big share
// of its load, trip after trip, is carrying too much.

/** From this share of the load coming back full, the route is worth a look. */
export const SURPLUS_WARN_FROM = 0.15
/** From this share, the route is clearly overloaded. */
export const SURPLUS_HIGH_FROM = 0.3

/**
 * A route needs at least this many trips to be named "mayor sobrante": with one or two days a single
 * odd load decides the ranking. (The performance feature's LOW_SAMPLE_MIN counts controls, not trips.)
 */
export const MIN_TRIPS_FOR_TOP = 3

export type SurplusLevel = 'none' | 'ok' | 'warn' | 'high'

export type Totals = {
  loaded: number
  returnedFull: number
  /** returnedFull / loaded, 0..1 (above 1 if more came back than left); null when nothing was loaded. */
  surplusRate: number | null
}

export type RouteBalance = Totals & {
  key: string
  routeCode: string
  branchName: string
  /** Days the route went out and came back. */
  trips: number
  /** Full units brought back per trip. */
  avgSurplusPerTrip: number | null
}

export type ProductBalance = Totals & { productCode: string; productName: string; /** Routes that carried it. */ routes: number }

export type DayBalance = Totals & { date: string }

export type Headline = Totals & { routes: number; trips: number; topRoute: RouteBalance | null }

export type RouteDetail = { products: ProductBalance[]; days: DayBalance[] }

const KEY_SEPARATOR = '\u0000'

/** Two branches can use the same route code, so a route is its code and its branch. */
export function routeKey(routeCode: string, branchName: string): string {
  return `${branchName}${KEY_SEPARATOR}${routeCode}`
}

export function surplusRate(loaded: number, returnedFull: number): number | null {
  return loaded > 0 ? returnedFull / loaded : null
}

/** Full units came back from a load that was never registered: no rate exists, but it is not "no data". */
export function hasNoRegisteredLoad(t: { loaded: number; returnedFull: number }): boolean {
  return t.loaded === 0 && t.returnedFull > 0
}

export function surplusLevel(rate: number | null): SurplusLevel {
  if (rate === null) return 'none'
  if (rate >= SURPLUS_HIGH_FROM) return 'high'
  return rate >= SURPLUS_WARN_FROM ? 'warn' : 'ok'
}

function totals(rows: LoadBalanceRow[]): Totals {
  const loaded = rows.reduce((sum, r) => sum + r.loaded, 0)
  const returnedFull = rows.reduce((sum, r) => sum + r.returnedFull, 0)
  return { loaded, returnedFull, surplusRate: surplusRate(loaded, returnedFull) }
}

function groupBy(rows: LoadBalanceRow[], keyOf: (row: LoadBalanceRow) => string): LoadBalanceRow[][] {
  const groups = new Map<string, LoadBalanceRow[]>()
  for (const row of rows) {
    const key = keyOf(row)
    const group = groups.get(key)
    if (group) group.push(row)
    else groups.set(key, [row])
  }
  return [...groups.values()]
}

const rowRouteKey = (row: LoadBalanceRow) => routeKey(row.routeCode, row.branchName)
const distinct = (values: string[]) => new Set(values).size

const byReturnedThenName = (a: ProductBalance, b: ProductBalance) =>
  b.returnedFull - a.returnedFull || b.loaded - a.loaded || a.productName.localeCompare(b.productName, 'es')

/** One line per route, in route order. */
export function summarizeRoutes(rows: LoadBalanceRow[]): RouteBalance[] {
  return groupBy(rows, rowRouteKey)
    .map((group) => {
      const sums = totals(group)
      const trips = distinct(group.map((r) => r.date))
      return {
        ...sums,
        key: rowRouteKey(group[0]),
        routeCode: group[0].routeCode,
        branchName: group[0].branchName,
        trips,
        avgSurplusPerTrip: trips > 0 ? sums.returnedFull / trips : null,
      }
    })
    .sort((a, b) => a.branchName.localeCompare(b.branchName, 'es') || compareRouteCodes(a.routeCode, b.routeCode))
}

/** One line per product, the one that comes back the most first. */
export function summarizeProducts(rows: LoadBalanceRow[]): ProductBalance[] {
  return groupBy(rows, (r) => r.productCode)
    .map((group) => ({
      ...totals(group),
      productCode: group[0].productCode,
      productName: group[0].productName,
      routes: distinct(group.map(rowRouteKey)),
    }))
    .sort(byReturnedThenName)
}

/**
 * The figures of the whole range and the route that brings back the biggest share of its load.
 * Routes with fewer than MIN_TRIPS_FOR_TOP trips are not considered.
 */
export function headline(rows: LoadBalanceRow[]): Headline {
  const routes = summarizeRoutes(rows)
  const topRoute = routes.reduce<RouteBalance | null>((top, route) => {
    if (route.surplusRate === null || route.trips < MIN_TRIPS_FOR_TOP) return top
    if (top === null || top.surplusRate === null) return route
    if (route.surplusRate !== top.surplusRate) return route.surplusRate > top.surplusRate ? route : top
    return route.returnedFull > top.returnedFull ? route : top
  }, null)
  return {
    ...totals(rows),
    routes: routes.length,
    trips: distinct(rows.map((r) => `${rowRouteKey(r)}${KEY_SEPARATOR}${r.date}`)),
    topRoute,
  }
}

/** One route opened up: what it carried, product by product and day by day. */
export function routeDetail(rows: LoadBalanceRow[], key: string): RouteDetail {
  const own = rows.filter((r) => rowRouteKey(r) === key)
  return {
    products: summarizeProducts(own),
    days: groupBy(own, (r) => r.date)
      .map((group) => ({ ...totals(group), date: group[0].date }))
      .sort((a, b) => a.date.localeCompare(b.date)),
  }
}

type NumericKey = 'trips' | 'loaded' | 'returnedFull' | 'surplusRate' | 'avgSurplusPerTrip'

const NUMERIC_KEYS: readonly string[] = ['trips', 'loaded', 'returnedFull', 'surplusRate', 'avgSurplusPerTrip'] satisfies NumericKey[]

function isNumericKey(key: string): key is NumericKey {
  return NUMERIC_KEYS.includes(key)
}

// A route with full units but no registered load is an anomaly worth seeing: it ranks above any rate.
const sortValue = (route: RouteBalance, key: NumericKey): number | null =>
  key === 'surplusRate' && hasNoRegisteredLoad(route) ? Infinity : route[key]

const byRoute = (a: RouteBalance, b: RouteBalance) =>
  compareRouteCodes(a.routeCode, b.routeCode) || a.branchName.localeCompare(b.branchName, 'es')

/**
 * Sorts the ranking. Route codes are read as numbers ("2" before "10"); a route with no figure goes
 * last whatever the direction (but one with returns and no registered load ranks as the highest surplus), and ties fall back to route order.
 */
export function sortRouteBalances(routes: RouteBalance[], sort: TableSort): RouteBalance[] {
  const factor = sort.direction === 'asc' ? 1 : -1
  const key = sort.key
  if (!isNumericKey(key)) return [...routes].sort((a, b) => byRoute(a, b) * factor)
  return [...routes].sort((a, b) => {
    const va = sortValue(a, key)
    const vb = sortValue(b, key)
    if (va === null && vb === null) return byRoute(a, b)
    if (va === null) return 1
    if (vb === null) return -1
    if (va === vb) return byRoute(a, b)
    return (va > vb ? factor : -factor)
  })
}
