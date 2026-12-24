import { compareRouteCodes } from '@/shared/lib/routeCode'
import type { ControlOrder } from '../types'

export const DEFAULT_CONTROL_ORDER: ControlOrder = 'ARRIVAL'

export const CONTROL_ORDER_OPTIONS: { value: ControlOrder; label: string }[] = [
  { value: 'ARRIVAL', label: 'Llegada' },
  { value: 'ROUTE', label: 'Reparto' },
]

export function sortByRouteCode<T extends { routeCode: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => compareRouteCodes(a.routeCode, b.routeCode))
}
