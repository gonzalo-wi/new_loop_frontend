import { describe, expect, it } from 'vitest'
import type { CsvColumn } from '@/shared/lib/csv'
import {
  DAILY_COLUMNS,
  HEATMAP_COLUMNS,
  heatmapRows,
  ISSUE_COLUMNS,
  TECHNICIAN_COLUMNS,
  USER_COLUMNS,
} from '../exportColumns'
import type { DispenserIssue, DispenserUserStats } from '../../types'

function line<T>(columns: CsvColumn<T>[], row: T) {
  return columns.map((c) => c.exportValue(row))
}

describe('DAILY_COLUMNS', () => {
  it('exports the day and both series', () => {
    expect(DAILY_COLUMNS.map((c) => c.header)).toEqual(['Fecha', 'Dispensers instalados', 'Dispensers retirados', 'Cargas', 'Descargas'])
    expect(
      line(DAILY_COLUMNS, { date: '2026-12-01', installed: 12, withdrawn: 4, installMovements: 3, withdrawalMovements: 1 })
    ).toEqual(['01/12/2026', 12, 4, 3, 1])
  })
})

describe('heatmap export', () => {
  it('orders the cells from Monday to Sunday and by hour, dropping empty ones', () => {
    const rows = heatmapRows([
      { weekday: 2, hour: 9, movements: 4 },
      { weekday: 0, hour: 14, movements: 1 },
      { weekday: 0, hour: 8, movements: 6 },
      { weekday: 5, hour: 8, movements: 0 },
    ])
    expect(rows.map((r) => line(HEATMAP_COLUMNS, r))).toEqual([
      ['Lunes', '08:00 a 09:00', 6],
      ['Lunes', '14:00 a 15:00', 1],
      ['Miércoles', '09:00 a 10:00', 4],
    ])
  })
})

describe('USER_COLUMNS', () => {
  const user: DispenserUserStats = {
    user: 'mlopez',
    movements: 40,
    installMovements: 30,
    withdrawalMovements: 10,
    dispensers: 55,
    skippedRate: 0.125,
    errorRate: 0,
    excludedRate: 1 / 3,
    medianGapMinutes: 4.26,
  }

  it('exports rates as percentages and the pace in minutes', () => {
    expect(line(USER_COLUMNS, user)).toEqual(['mlopez', 40, 30, 10, 55, 4.3, 12.5, 0, 33.3])
  })

  it('leaves the pace empty when it could not be measured', () => {
    expect(line(USER_COLUMNS, { ...user, medianGapMinutes: null })[5]).toBeNull()
  })
})

describe('TECHNICIAN_COLUMNS', () => {
  it('adds the net of installed minus withdrawn', () => {
    expect(line(TECHNICIAN_COLUMNS, { technician: 'Pérez', routes: 3, installed: 4, withdrawn: 9, movements: 6 })).toEqual([
      'Pérez', 3, 4, 9, -5,
    ])
  })
})

describe('ISSUE_COLUMNS', () => {
  const issue: DispenserIssue = {
    id: '1',
    createdAt: '2026-12-01T18:05:00',
    type: 'UNLOAD',
    routeCode: '12',
    technician: 'Pérez',
    user: 'mlopez',
    kinds: ['aguas_error', 'excluded'],
    excludedCount: 2,
  }

  it('writes the type and the problems in Spanish', () => {
    expect(line(ISSUE_COLUMNS, issue)).toEqual([
      '01/12/2026 18:05', 'Descarga', '12', 'Pérez', 'mlopez', 'Error Aguas, Seriales excluidos', 2,
    ])
  })
})
