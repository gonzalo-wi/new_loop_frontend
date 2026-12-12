import { csvDay, type CsvColumn } from '@/shared/lib/csv'
import type { CoverageDay, ReasonCount } from '../types'
import { userLabel } from './summary'

export const REASON_KIND_LABEL: Record<ReasonCount['kind'], string> = {
  REJECTION: 'Rechazo',
  CORRECTION: 'Corrección',
}

export const MISSING_ENTRY_COLUMNS: CsvColumn<CoverageDay>[] = [
  { header: 'Fecha', exportValue: (d) => csvDay(d.controlDate) },
  { header: 'Sucursal', exportValue: (d) => d.branchName },
  { header: 'Repartos que salieron', exportValue: (d) => d.expectedEntries },
  { header: 'Sin control de entrada', exportValue: (d) => d.missingEntries },
  { header: 'Repartos sin entrada', exportValue: (d) => d.missingRoutes.join(', ') },
]

export const REASON_COLUMNS: CsvColumn<ReasonCount>[] = [
  { header: 'Tipo', exportValue: (r) => REASON_KIND_LABEL[r.kind] },
  { header: 'Motivo', exportValue: (r) => r.reason },
  { header: 'Escrito por', exportValue: (r) => userLabel(r) },
  { header: 'Veces', exportValue: (r) => r.count },
]
