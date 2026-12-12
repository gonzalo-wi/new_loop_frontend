import { useMutation, useQueryClient } from '@tanstack/react-query'
import { exportRows, type ExportFormat } from '@/shared/lib/exportRows'
import { ARRIVAL_COLUMNS, monthRange, sortArrivals } from '../lib/arrivals'
import { fetchRouteArrivals, RouteStatisticsRequestError } from '../services/route-statistics.service'
import { shouldRetry } from './useRouteStatistics'

const STALE_MS = 60_000
const FILE_SLUG = 'repartos-llegadas-del-mes'

type ExportRequest = { month: string; format: ExportFormat }

type ExportResult = { month: string; rows: number }

/**
 * Downloads every arrival of a month as a CSV or an Excel file. The data is only asked for when the user exports it
 * (the plant does not need it on screen), so it is a mutation and not a query the page keeps alive.
 */
export function useArrivalsExport(branchId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation<ExportResult, unknown, ExportRequest>({
    // The fetch inside runs through the query client, whose default retry would repeat a 403/400.
    mutationFn: async ({ month, format }) => {
      const filters = { ...monthRange(month), branchId }
      const data = await queryClient.fetchQuery({
        queryKey: ['route-statistics', 'arrivals', filters],
        queryFn: () => fetchRouteArrivals(filters),
        staleTime: STALE_MS,
        retry: shouldRetry,
      })
      const rows = sortArrivals(data.arrivals)
      // An empty month downloads nothing: the panel says so instead of handing over an empty file.
      if (rows.length > 0) exportRows(format, rows, ARRIVAL_COLUMNS, FILE_SLUG, filters)
      return { month, rows: rows.length }
    },
  })
}

export function arrivalsExportErrorMessage(error: unknown): string {
  return error instanceof RouteStatisticsRequestError
    ? error.message
    : 'No se pudieron traer las llegadas. Revisá la conexión y probá de nuevo.'
}
