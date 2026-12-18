import { describe, expect, it } from 'vitest'
import { buildTripExport } from '../tripExport'
import type { LoadBalanceRow } from '../../types'

const row = (over: Partial<LoadBalanceRow>): LoadBalanceRow => ({
  date: '2026-12-01', routeCode: '1', branchName: 'Norte', productCode: 'B20', productName: 'Bidón 20 L',
  loaded: 100, returnedFull: 10, productOrder: 1,
  exitControllerName: 'Ana', entryControllerName: 'Luis', exitTruckOrdered: true, entryTruckOrdered: false, ...over,
})

const table = (rows: LoadBalanceRow[]) => {
  const { rows: trips, columns } = buildTripExport(rows)
  return { headers: columns.map((c) => c.header), lines: trips.map((t) => columns.map((c) => c.exportValue(t))) }
}

describe('buildTripExport', () => {
  it('builds one row per trip with two columns per product, ordered by product order then code', () => {
    const { headers, lines } = table([
      row({}),
      row({ productCode: 'C', productName: 'Cajón', productOrder: 0, loaded: 5, returnedFull: 5, alwaysReturns: true }),
      row({ productCode: 'A1', productName: 'Alfa', productOrder: 1, loaded: 7, returnedFull: 0 }),
    ])
    expect(headers).toEqual([
      'Fecha', 'Reparto', 'Sucursal', 'Controló salida', 'Controló entrada', 'Camión ordenado salida', 'Camión ordenado entrada',
      'C Cajón cargado', 'C Cajón volvió lleno',
      'A1 Alfa cargado', 'A1 Alfa volvió lleno',
      'B20 Bidón 20 L cargado', 'B20 Bidón 20 L volvió lleno',
    ])
    expect(lines).toEqual([['01/12/2026', '1', 'Norte', 'Ana', 'Luis', 'Sí', 'No', 5, 5, 7, 0, 100, 10]])
  })

  it('leaves a cell empty when the product was not on the trip, and keeps a real 0', () => {
    const { lines } = table([
      row({ routeCode: '1' }),
      row({ routeCode: '2', productCode: 'S12', productName: 'Soda', productOrder: 2, loaded: 0, returnedFull: 0 }),
    ])
    expect(lines[0].slice(7)).toEqual([100, 10, null, null])
    expect(lines[1].slice(7)).toEqual([null, null, 0, 0])
  })

  it('orders trips by date, route as a number, then branch', () => {
    const { lines } = table([
      row({ date: '2026-12-02', routeCode: '1' }),
      row({ routeCode: '10' }),
      row({ routeCode: '2', branchName: 'Sur' }),
      row({ routeCode: '2', branchName: 'Norte' }),
    ])
    expect(lines.map((l) => `${l[0]} ${l[1]} ${l[2]}`)).toEqual([
      '01/12/2026 2 Norte', '01/12/2026 2 Sur', '01/12/2026 10 Norte', '02/12/2026 1 Norte',
    ])
  })

  it('keeps the same trip on one row even when branches share a route code, and tells yes, no and unknown apart', () => {
    const { lines } = table([
      row({ exitTruckOrdered: null, entryTruckOrdered: null, exitControllerName: null, entryControllerName: null }),
      row({ branchName: 'Sur' }),
    ])
    expect(lines).toHaveLength(2)
    expect(lines[0].slice(3, 7)).toEqual([null, null, null, null])
  })

  it('reads rows from an older backend: no order, controllers or truck data', () => {
    const old: LoadBalanceRow = {
      date: '2026-12-01', routeCode: '1', branchName: 'Norte', productCode: 'B20', productName: 'Bidón', loaded: 4, returnedFull: 1,
    }
    const { headers, lines } = table([old, { ...old, productCode: 'A', productName: 'Alfa' }])
    expect(headers.slice(7)).toEqual(['A Alfa cargado', 'A Alfa volvió lleno', 'B20 Bidón cargado', 'B20 Bidón volvió lleno'])
    expect(lines[0].slice(3, 7)).toEqual([null, null, null, null])
  })

  it('returns no rows and only the fixed columns for an empty range', () => {
    const { headers, lines } = table([])
    expect(headers).toHaveLength(7)
    expect(lines).toEqual([])
  })
})

describe('buildTripExport repeated product', () => {
  it('adds up the figures when the same product appears twice on a trip', () => {
    const { lines } = table([row({ loaded: 10, returnedFull: 1 }), row({ loaded: 5, returnedFull: 2 })])
    expect(lines[0].slice(7)).toEqual([15, 3])
  })
})
