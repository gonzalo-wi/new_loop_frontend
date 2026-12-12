import { useEffect } from 'react'
import { Combobox, DatePicker } from '@/shared/components/ui'
import { cn } from '@/shared/lib/utils'
import { useBranchOptions, usePerformanceFilters } from '../hooks/usePerformance'
import { currentWeek } from '../lib/dateRange'

const ALL_BRANCHES = ''

type Props = { filters: ReturnType<typeof usePerformanceFilters> }

/** Range and branch (admins only) of the statistics pages that keep them in the address. */
export function StatisticsFilters({ filters: f }: Props) {
  const branches = useBranchOptions(f.isAdmin)

  // A branch in the address that does not exist is dropped (FR-40).
  const { branchId, setBranchId } = f
  useEffect(() => {
    if (branches.data && branchId && !branches.data.some((b) => b.id === branchId)) setBranchId(ALL_BRANCHES)
  }, [branches.data, branchId, setBranchId])

  const week = currentWeek(new Date())
  const isThisWeek = f.filters.from === week.from && f.filters.to === week.to
  const branchOptions = [
    { value: ALL_BRANCHES, label: 'Todas las sucursales' },
    ...(branches.data ?? []).map((b) => ({ value: b.id, label: b.name, sublabel: b.code })),
  ]

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={f.resetToThisWeek}
        className={cn(
          'rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-sm font-medium shadow-card transition-colors',
          isThisWeek ? 'text-blue-700' : 'text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900'
        )}
      >
        Esta semana
      </button>
      <DatePicker value={f.filters.from} onChange={f.setFrom} placeholder="Desde" className="w-40" />
      <span className="text-zinc-400">→</span>
      <DatePicker value={f.filters.to} onChange={f.setTo} placeholder="Hasta" className="w-40" />
      {f.isAdmin && (
        <Combobox
          options={branchOptions}
          value={f.branchId}
          onChange={f.setBranchId}
          placeholder="Todas las sucursales"
          searchPlaceholder="Buscar sucursal…"
          className="w-56"
        />
      )}
    </div>
  )
}
