import { useQuery } from '@tanstack/react-query'
import { fetchLoadBalance, LoadBalanceRequestError } from '../services/load-balance.service'
import type { LoadBalanceFilters } from '../types'

const STALE_MS = 60_000

export function useLoadBalance(filters: LoadBalanceFilters, enabled: boolean) {
  return useQuery({
    queryKey: ['load-balance', filters],
    queryFn: () => fetchLoadBalance(filters),
    enabled,
    staleTime: STALE_MS,
    // A 403/400 will not fix itself by retrying.
    retry: (count, error) => !(error instanceof LoadBalanceRequestError) && count < 2,
  })
}

export function loadBalanceErrorMessage(error: unknown): string | undefined {
  return error instanceof LoadBalanceRequestError ? error.message : undefined
}
