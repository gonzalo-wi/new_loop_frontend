/** Company a route or product belongs to. Same values as the backend. */
export type Business = 'WATER' | 'COFFEE'

export const BUSINESS_LABELS: Record<Business, string> = {
  WATER:  'Agua',
  COFFEE: 'Café',
}

export const BUSINESS_OPTIONS: ReadonlyArray<{ value: Business; label: string }> = [
  { value: 'WATER',  label: BUSINESS_LABELS.WATER },
  { value: 'COFFEE', label: BUSINESS_LABELS.COFFEE },
]

/** Data from a backend without businesses belongs to water. */
export function toBusiness(value: unknown): Business {
  return value === 'COFFEE' ? 'COFFEE' : 'WATER'
}
