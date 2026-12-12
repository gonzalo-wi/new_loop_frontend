import { csvDay, csvDecimal, type CsvColumn } from '@/shared/lib/csv'
import { hourRange } from '@/shared/lib/time'
import { formatDateTime } from '@/shared/lib/utils'
import type {
  DispenserDailyPoint,
  DispenserHeatCell,
  DispenserIssue,
  DispenserIssueKind,
  DispenserTechnicianStats,
  DispenserUserStats,
} from '../types'

// What each panel of the dispenser statistics page downloads: plain numbers, no units.

const PERCENT = 100

export const WEEKDAY_NAMES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

export const ISSUE_KIND_LABEL: Record<DispenserIssueKind, string> = {
  skipped: 'Omitido · no registrado',
  aguas_error: 'Error Aguas',
  odoo_error: 'Error Odoo',
  excluded: 'Seriales excluidos',
}

const percent = (rate: number) => csvDecimal(rate * PERCENT)

export const DAILY_COLUMNS: CsvColumn<DispenserDailyPoint>[] = [
  { header: 'Fecha', exportValue: (d) => csvDay(d.date) },
  { header: 'Dispensers instalados', exportValue: (d) => d.installed },
  { header: 'Dispensers retirados', exportValue: (d) => d.withdrawn },
  { header: 'Cargas', exportValue: (d) => d.installMovements },
  { header: 'Descargas', exportValue: (d) => d.withdrawalMovements },
]

/** The cells with activity, Monday first and then by hour. */
export function heatmapRows(cells: DispenserHeatCell[]): DispenserHeatCell[] {
  return cells.filter((c) => c.movements > 0).sort((a, b) => a.weekday - b.weekday || a.hour - b.hour)
}

export const HEATMAP_COLUMNS: CsvColumn<DispenserHeatCell>[] = [
  { header: 'Día', exportValue: (c) => WEEKDAY_NAMES[c.weekday] ?? '' },
  { header: 'Rango horario', exportValue: (c) => hourRange(c.hour) },
  { header: 'Movimientos', exportValue: (c) => c.movements },
]

export const USER_COLUMNS: CsvColumn<DispenserUserStats>[] = [
  { header: 'Usuario', exportValue: (u) => u.user },
  { header: 'Movimientos', exportValue: (u) => u.movements },
  { header: 'Cargas', exportValue: (u) => u.installMovements },
  { header: 'Descargas', exportValue: (u) => u.withdrawalMovements },
  { header: 'Dispensers', exportValue: (u) => u.dispensers },
  { header: 'Ritmo (min entre movimientos)', exportValue: (u) => csvDecimal(u.medianGapMinutes) },
  { header: '% omitidos', exportValue: (u) => percent(u.skippedRate) },
  { header: '% con errores', exportValue: (u) => percent(u.errorRate) },
  { header: '% con seriales excluidos', exportValue: (u) => percent(u.excludedRate) },
]

export const TECHNICIAN_COLUMNS: CsvColumn<DispenserTechnicianStats>[] = [
  { header: 'Técnico', exportValue: (t) => t.technician },
  { header: 'Repartos', exportValue: (t) => t.routes },
  { header: 'Instalados', exportValue: (t) => t.installed },
  { header: 'Retirados', exportValue: (t) => t.withdrawn },
  { header: 'Neto', exportValue: (t) => t.installed - t.withdrawn },
]

export const ISSUE_COLUMNS: CsvColumn<DispenserIssue>[] = [
  { header: 'Registrado', exportValue: (i) => formatDateTime(i.createdAt) },
  { header: 'Tipo', exportValue: (i) => (i.type === 'LOAD' ? 'Carga' : 'Descarga') },
  { header: 'Reparto', exportValue: (i) => i.routeCode },
  { header: 'Técnico', exportValue: (i) => i.technician },
  { header: 'Usuario', exportValue: (i) => i.user },
  // A kind the backend adds before the panel knows it is exported as it comes.
  { header: 'Problemas', exportValue: (i) => i.kinds.map((kind) => ISSUE_KIND_LABEL[kind] ?? kind).join(', ') },
  { header: 'Seriales excluidos', exportValue: (i) => i.excludedCount },
]
