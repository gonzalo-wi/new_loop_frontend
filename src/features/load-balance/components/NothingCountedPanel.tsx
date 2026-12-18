import { PackageOpen } from 'lucide-react'
import { EmptyState, ExportButton, Panel } from '@/shared/components/ui'
import type { CsvRange } from '@/shared/lib/csv'
import { DETAIL_COLUMNS, sortDetailRows } from '../lib/exportColumns'
import { buildTripExport } from '../lib/tripExport'
import type { LoadBalanceRow } from '../types'

type Props = { rows: LoadBalanceRow[]; range: CsvRange }

/** The range has trips, but only products that are left out of the figures: say so and keep the exports. */
export function NothingCountedPanel({ rows, range }: Props) {
  const trips = buildTripExport(rows)
  return (
    <Panel
      actions={
        <div className="flex flex-wrap justify-end gap-2">
          <ExportButton slug="carga-vs-descarga-por-viaje" range={range} rows={trips.rows} columns={trips.columns} label="Exportar por viaje" />
          <ExportButton slug="carga-vs-descarga-detalle" range={range} rows={sortDetailRows(rows)} columns={DETAIL_COLUMNS} label="Exportar detalle" />
        </div>
      }
    >
      <EmptyState
        icon={PackageOpen}
        title="No hay productos para comparar en este período"
        description="Los repartos de este rango solo cargaron productos que siempre vuelven o descartables, y esos no entran en el sobrante."
      />
    </Panel>
  )
}
