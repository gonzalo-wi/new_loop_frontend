import { sortByRouteCode } from './controlOrder'

export interface PendingRouteFilter {
  /** Empty means every branch. */
  branchId: string
  /** Route number as typed; empty means every route. */
  query: string
}

export function filterPendingRoutes<T extends { routeCode: string; branchId: string }>(
  routes: T[],
  { branchId, query }: PendingRouteFilter,
): T[] {
  const typed = query.trim().toLowerCase()
  return sortByRouteCode(
    routes.filter(
      (r) => (!branchId || r.branchId === branchId) && (!typed || r.routeCode.toLowerCase().includes(typed)),
    ),
  )
}
