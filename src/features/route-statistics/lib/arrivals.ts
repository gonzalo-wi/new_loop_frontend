import { format, lastDayOfMonth } from 'date-fns'
import { csvDay, type CsvColumn, type CsvRange } from '@/shared/lib/csv'
import { compareRouteCodes } from '@/shared/lib/routeCode'
import { hourRange, pad2 } from '@/shared/lib/time'
import type { RouteArrival } from '../types'
import { formatClock } from './duration'

/**
 * The plant raises a non-conformity for a route that comes back after this time. An arrival at
 * exactly 19:00:00 is still on time.
 */
export const LATE_AFTER = '19:00:00'

const ISO_DAY = 'yyyy-MM-dd'
const MONTHS_PER_YEAR = 12
const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
]
const YES = 'Sí'
const NO = 'No'

const TIME = /^(\d{2}):(\d{2})(?::(\d{2}))?$/
const MAX_HOUR = 23
const MAX_MINUTE_OR_SECOND = 59

type Clock = { hour: number; minute: number; second: number }

/** "HH:mm" or "HH:mm:ss" as numbers; null when it is not a time of day. */
function parseClock(time: string): Clock | null {
  const match = TIME.exec(time)
  if (!match) return null
  const clock = { hour: Number(match[1]), minute: Number(match[2]), second: Number(match[3] ?? 0) }
  const valid = clock.hour <= MAX_HOUR && clock.minute <= MAX_MINUTE_OR_SECOND && clock.second <= MAX_MINUTE_OR_SECOND
  return valid ? clock : null
}

/** "HH:mm:ss" whatever precision the backend sent ("HH:mm" counts as :00); null when malformed. */
function toClockText(time: string): string | null {
  const clock = parseClock(time)
  return clock && `${pad2(clock.hour)}:${pad2(clock.minute)}:${pad2(clock.second)}`
}

/** A malformed time is never late: the flag is left empty in the export instead. */
export function isLateArrival(arrivedAt: string): boolean {
  const clock = toClockText(arrivedAt)
  return clock !== null && clock > LATE_AFTER
}

/** The hour the arrival falls in: "18:00 a 19:00"; empty when the time is malformed. */
export function hourRangeLabel(arrivedAt: string): string {
  const clock = parseClock(arrivedAt)
  return clock ? hourRange(clock.hour) : ''
}

/** A month is written yyyy-MM. */
export function monthOf(isoDay: string): string {
  return isoDay.slice(0, 7)
}

function parts(month: string): { year: number; monthIndex: number } {
  const [year, monthNumber] = month.split('-').map(Number)
  return { year, monthIndex: monthNumber - 1 }
}

/** First and last day of the month, built in local time (toISOString() would shift the day in Argentina). */
export function monthRange(month: string): CsvRange {
  const { year, monthIndex } = parts(month)
  return { from: `${month}-01`, to: format(lastDayOfMonth(new Date(year, monthIndex, 1)), ISO_DAY) }
}

/** The month inside a sentence: "octubre de 2026". */
export function monthPhrase(month: string): string {
  const { year, monthIndex } = parts(month)
  return `${MONTH_NAMES[monthIndex].toLowerCase()} de ${year}`
}

export function shiftMonth(month: string, delta: number): string {
  const { year, monthIndex } = parts(month)
  const total = year * MONTHS_PER_YEAR + monthIndex + delta
  return `${Math.floor(total / MONTHS_PER_YEAR)}-${pad2((total % MONTHS_PER_YEAR) + 1)}`
}

export function monthLabel(month: string): string {
  const { year, monthIndex } = parts(month)
  return `${MONTH_NAMES[monthIndex]} ${year}`
}

/** Day by day and, inside each day, route by route: the order the plant reads the month in. */
export function sortArrivals(arrivals: RouteArrival[]): RouteArrival[] {
  return [...arrivals].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      compareRouteCodes(a.routeCode, b.routeCode) ||
      a.branchName.localeCompare(b.branchName, 'es') ||
      a.arrivedAt.localeCompare(b.arrivedAt)
  )
}

/** The decision is made on seconds, so the export shows them; a malformed time is exported as the backend sent it. */
const arrivalClock = (a: RouteArrival) => toClockText(a.arrivedAt) ?? a.arrivedAt

const lateFlag = (a: RouteArrival) => (parseClock(a.arrivedAt) === null ? '' : isLateArrival(a.arrivedAt) ? YES : NO)

export const ARRIVAL_COLUMNS: CsvColumn<RouteArrival>[] = [
  { header: 'Fecha', exportValue: (a) => csvDay(a.date) },
  { header: 'Reparto', exportValue: (a) => a.routeCode },
  { header: 'Sucursal', exportValue: (a) => a.branchName },
  { header: 'Hora de llegada', exportValue: arrivalClock },
  { header: 'Rango horario', exportValue: (a) => hourRangeLabel(a.arrivedAt) },
  { header: `Después de las ${formatClock(LATE_AFTER)}`, exportValue: lateFlag },
]
