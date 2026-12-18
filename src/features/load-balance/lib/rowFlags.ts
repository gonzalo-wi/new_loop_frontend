import type { LoadBalanceRow } from '../types'

const RETURNABLE = 'RETORNABLE'
const DISPOSABLE = 'DESCARTABLE'

export const alwaysReturns = (row: LoadBalanceRow): boolean => row.alwaysReturns === true

export const isDisposable = (row: LoadBalanceRow): boolean => row.productType === DISPOSABLE

/** Returnable products that can come back with surplus: what the KPIs, routes and products count. */
export const isCounted = (row: LoadBalanceRow): boolean =>
  !alwaysReturns(row) && (row.productType ?? RETURNABLE) === RETURNABLE

/** Disposables that are not crates in disguise: the "Descartables" section. */
export const isDisposableToWatch = (row: LoadBalanceRow): boolean => isDisposable(row) && !alwaysReturns(row)

export const countedRows = (rows: LoadBalanceRow[]): LoadBalanceRow[] => rows.filter(isCounted)
export const disposableRows = (rows: LoadBalanceRow[]): LoadBalanceRow[] => rows.filter(isDisposableToWatch)

export type BalanceView = 'empty' | 'nothing-counted' | 'counted'

/** What the page shows: no rows at all, rows that are all left out of the figures, or the figures. */
export function balanceView(rows: LoadBalanceRow[]): BalanceView {
  if (rows.length === 0) return 'empty'
  return rows.some(isCounted) ? 'counted' : 'nothing-counted'
}
