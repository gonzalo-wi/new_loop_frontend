import { describe, expect, it } from 'vitest'
import {
  ARRIVAL_COLUMNS,
  hourRangeLabel,
  isLateArrival,
  LATE_AFTER,
  monthLabel,
  monthOf,
  monthPhrase,
  monthRange,
  shiftMonth,
  sortArrivals,
} from '../arrivals'
import type { RouteArrival } from '../../types'

const arrival = (date: string, routeCode: string, arrivedAt = '18:30:00', branchName = 'Planta'): RouteArrival => ({
  date,
  routeCode,
  branchName,
  arrivedAt,
})

describe('isLateArrival', () => {
  it('is not late at exactly 19:00:00', () => {
    expect(LATE_AFTER).toBe('19:00:00')
    expect(isLateArrival('19:00:00')).toBe(false)
  })

  it('is late from 19:00:01 on', () => {
    expect(isLateArrival('19:00:01')).toBe(true)
    expect(isLateArrival('23:59:59')).toBe(true)
  })

  it('is not late before 19:00', () => {
    expect(isLateArrival('18:59:59')).toBe(false)
    expect(isLateArrival('07:15:00')).toBe(false)
  })

  it('reads a time without seconds as the start of that minute', () => {
    expect(isLateArrival('19:00')).toBe(false)
    expect(isLateArrival('19:01')).toBe(true)
  })
})

describe('hourRangeLabel', () => {
  it('names the hour the arrival falls in', () => {
    expect(hourRangeLabel('18:05:00')).toBe('18:00 a 19:00')
    expect(hourRangeLabel('07:59:59')).toBe('07:00 a 08:00')
    expect(hourRangeLabel('19:00:00')).toBe('19:00 a 20:00')
  })

  it('wraps the last hour of the day', () => {
    expect(hourRangeLabel('23:40:00')).toBe('23:00 a 00:00')
  })
})

describe('malformed times', () => {
  it('have no hour range and are not late', () => {
    expect(hourRangeLabel('xx:yy')).toBe('')
    expect(hourRangeLabel('24:00:00')).toBe('')
    expect(isLateArrival('xx:yy')).toBe(false)
    expect(isLateArrival('25:00:00')).toBe(false)
  })
})

describe('month helpers', () => {
  it('reads the month of a day', () => {
    expect(monthOf('2026-12-11')).toBe('2026-12')
  })

  it('gives the first and last day of a month', () => {
    expect(monthRange('2026-12')).toEqual({ from: '2026-12-01', to: '2026-12-31' })
    expect(monthRange('2026-11')).toEqual({ from: '2026-11-01', to: '2026-11-30' })
    expect(monthRange('2026-02')).toEqual({ from: '2026-02-01', to: '2026-02-28' })
    expect(monthRange('2028-02')).toEqual({ from: '2028-02-01', to: '2028-02-29' })
  })

  it('moves across the year boundary', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
    expect(shiftMonth('2026-06', -1)).toBe('2026-05')
  })

  it('names the month in Spanish', () => {
    expect(monthLabel('2026-12')).toBe('Diciembre 2026')
    expect(monthLabel('2026-03')).toBe('Marzo 2026')
    expect(monthPhrase('2026-10')).toBe('octubre de 2026')
  })
})

describe('sortArrivals', () => {
  it('orders by day, then by route reading the numbers in the code', () => {
    const sorted = sortArrivals([
      arrival('2026-12-02', 'RTO 1'),
      arrival('2026-12-01', 'RTO 10'),
      arrival('2026-12-01', 'RTO 2'),
      arrival('2026-12-01', 'RTO 1'),
    ])
    expect(sorted.map((a) => `${a.date} ${a.routeCode}`)).toEqual([
      '2026-12-01 RTO 1',
      '2026-12-01 RTO 2',
      '2026-12-01 RTO 10',
      '2026-12-02 RTO 1',
    ])
  })

  it('orders plain numeric codes as numbers', () => {
    const sorted = sortArrivals([arrival('2026-12-01', '10'), arrival('2026-12-01', '9'), arrival('2026-12-01', '1')])
    expect(sorted.map((a) => a.routeCode)).toEqual(['1', '9', '10'])
  })

  it('breaks ties by branch and then by time, without touching the input', () => {
    const input = [
      arrival('2026-12-01', '1', '18:00:00', 'Sur'),
      arrival('2026-12-01', '1', '17:00:00', 'Norte'),
      arrival('2026-12-01', '1', '09:00:00', 'Norte'),
    ]
    const sorted = sortArrivals(input)
    expect(sorted.map((a) => `${a.branchName} ${a.arrivedAt}`)).toEqual(['Norte 09:00:00', 'Norte 17:00:00', 'Sur 18:00:00'])
    expect(input[0].branchName).toBe('Sur')
  })
})

describe('ARRIVAL_COLUMNS', () => {
  const values = (a: RouteArrival) => ARRIVAL_COLUMNS.map((c) => c.exportValue(a))

  it('has the columns the plant asked for', () => {
    expect(ARRIVAL_COLUMNS.map((c) => c.header)).toEqual([
      'Fecha',
      'Reparto',
      'Sucursal',
      'Hora de llegada',
      'Rango horario',
      'Después de las 19:00',
    ])
  })

  it('formats a row', () => {
    expect(values(arrival('2026-12-01', 'RTO 1', '18:05:42', 'Ciudadela'))).toEqual([
      '01/12/2026',
      'RTO 1',
      'Ciudadela',
      '18:05:42',
      '18:00 a 19:00',
      'No',
    ])
  })

  it('shows seconds, and a time without them as :00', () => {
    expect(values(arrival('2026-12-01', 'RTO 1', '19:00:01'))[3]).toBe('19:00:01')
    expect(values(arrival('2026-12-01', 'RTO 1', '07:05'))[3]).toBe('07:05:00')
  })

  it('shows on the row the same second the late decision is made on', () => {
    expect(values(arrival('2026-12-01', 'RTO 1', '19:00:00')).filter((v) => v === '19:00:00' || v === 'No')).toHaveLength(2)
    expect(values(arrival('2026-12-01', 'RTO 1', '19:00:01')).filter((v) => v === '19:00:01' || v === 'Sí')).toHaveLength(2)
  })

  it('leaves the range and the late flag empty for a malformed time', () => {
    for (const bad of ['', 'tarde', '25:00:00', '12:61:00', '12:00:99', '1:5']) {
      const row = values(arrival('2026-12-01', 'RTO 1', bad))
      expect(row[4]).toBe('')
      expect(row[5]).toBe('')
      expect(row.join(';')).not.toContain('NaN')
    }
  })

  it('marks who arrived after 19:00', () => {
    expect(values(arrival('2026-12-01', 'RTO 1', '19:00:00'))[5]).toBe('No')
    expect(values(arrival('2026-12-01', 'RTO 1', '19:00:01'))[5]).toBe('Sí')
  })
})
