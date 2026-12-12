import { describe, expect, it } from 'vitest'
import type { CsvColumn } from '@/shared/lib/csv'
import {
  dayArrivalColumns,
  HOUR_COLUMNS,
  MORNING_DAY_COLUMNS,
  MORNING_ROUTE_COLUMNS,
  REJECTION_COLUMNS,
  STAY_BRANCH_COLUMNS,
  STAY_ROUTE_COLUMNS,
} from '../exportColumns'
import type { DailyArrivals, RouteRejections } from '../../types'

function line<T>(columns: CsvColumn<T>[], row: T) {
  return columns.map((c) => c.exportValue(row))
}

const headers = <T,>(columns: CsvColumn<T>[]) => columns.map((c) => c.header)

describe('HOUR_COLUMNS', () => {
  it('exports the hour as a range and its count', () => {
    expect(headers(HOUR_COLUMNS)).toEqual(['Rango horario', 'Repartos'])
    expect(line(HOUR_COLUMNS, { hour: 7, count: 3, routes: [] })).toEqual(['07:00 a 08:00', 3])
  })
})

describe('dayArrivalColumns', () => {
  const days: DailyArrivals[] = [
    { date: '2026-12-01', total: 5, branches: [{ branchId: 'a', branchName: 'Norte', count: 2 }, { branchId: 'b', branchName: 'Sur', count: 3 }] },
    { date: '2026-12-02', total: 1, branches: [{ branchId: 'a', branchName: 'Norte', count: 1 }] },
  ]

  it('adds one column per branch between the date and the total', () => {
    const columns = dayArrivalColumns(days)
    expect(headers(columns)).toEqual(['Fecha', 'Norte', 'Sur', 'Total'])
    expect(line(columns, days[0])).toEqual(['01/12/2026', 2, 3, 5])
  })

  it('counts zero for a branch missing that day', () => {
    expect(line(dayArrivalColumns(days), days[1])).toEqual(['02/12/2026', 1, 0, 1])
  })

  it('still has date and total when there are no days', () => {
    expect(headers(dayArrivalColumns([]))).toEqual(['Fecha', 'Total'])
  })
})

describe('stay columns', () => {
  it('exports the average stay in minutes', () => {
    expect(headers(STAY_BRANCH_COLUMNS)).toEqual(['Sucursal', 'Tiempo adentro promedio (min)', 'Repartos medidos'])
    expect(line(STAY_BRANCH_COLUMNS, { branchId: 'a', branchName: 'Norte', avgSeconds: 5430, stays: 12 })).toEqual(['Norte', 90.5, 12])
  })

  it('leaves the average empty when nothing was measured', () => {
    expect(line(STAY_ROUTE_COLUMNS, { routeId: 'r', routeCode: '4', branchName: 'Norte', avgSeconds: null, stays: 0 })).toEqual([
      '4', 'Norte', null, 0,
    ])
  })
})

describe('morning exits columns', () => {
  it('lists the routes that left in the morning', () => {
    expect(
      line(MORNING_DAY_COLUMNS, {
        date: '2026-12-03',
        morning: 2,
        dayBefore: 9,
        morningRoutes: [{ routeCode: '4', branchName: 'Norte' }, { routeCode: '12', branchName: 'Sur' }],
      })
    ).toEqual(['03/12/2026', 2, 9, '4 (Norte), 12 (Sur)'])
  })

  it('exports how often each route does it', () => {
    expect(line(MORNING_ROUTE_COLUMNS, { routeId: 'r', routeCode: '4', branchName: 'Norte', count: 3 })).toEqual(['4', 'Norte', 3])
  })
})

describe('REJECTION_COLUMNS', () => {
  const row: RouteRejections = {
    routeId: 'r',
    routeCode: '7',
    branchName: 'Norte',
    rejections: 3,
    rejectedControls: 2,
    arrivals: 6,
    rate: 1 / 3,
    reasons: [{ reason: 'Faltan bidones', count: 2 }, { reason: 'Mal contado', count: 1 }],
  }

  it('exports the rate as a percentage and the reasons with their count', () => {
    expect(headers(REJECTION_COLUMNS)).toEqual([
      'Reparto', 'Sucursal', 'Rechazos', 'Controles rechazados', 'Entradas', '% de entradas rechazadas', 'Motivos',
    ])
    expect(line(REJECTION_COLUMNS, row)).toEqual(['7', 'Norte', 3, 2, 6, 33.3, 'Faltan bidones (2), Mal contado (1)'])
  })

  it('names rejections that kept no route and leaves a missing rate empty', () => {
    expect(line(REJECTION_COLUMNS, { ...row, routeCode: null, branchName: null, rate: null, reasons: [] })).toEqual([
      'Sin reparto', '', 3, 2, 6, null, '',
    ])
  })
})
