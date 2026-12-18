import { describe, expect, it } from 'vitest'
import type { CsvColumn } from '@/shared/lib/csv'
import { buildRouteExport, DETAIL_COLUMNS, PRODUCT_COLUMNS, ROUTE_COLUMNS, sortDetailRows } from '../exportColumns'
import { summarizeProducts, summarizeRoutes } from '../loadBalance'
import type { LoadBalanceRow } from '../../types'

function line<T>(columns: CsvColumn<T>[], row: T) {
  return columns.map((c) => c.exportValue(row))
}

const row = (over: Partial<LoadBalanceRow>): LoadBalanceRow => ({
  date: '2026-12-01',
  routeCode: '1',
  branchName: 'Norte',
  productCode: 'B20',
  productName: 'Bidón 20 L',
  loaded: 120,
  returnedFull: 20,
  ...over,
})

describe('ROUTE_COLUMNS', () => {
  it('exports the ranking with the surplus as a percentage', () => {
    const [route] = summarizeRoutes([row({}), row({ date: '2026-12-02', loaded: 80, returnedFull: 30 })])
    expect(ROUTE_COLUMNS.map((c) => c.header)).toEqual([
      'Reparto', 'Sucursal', 'Viajes', 'Unidades cargadas', 'Volvieron llenas', 'Sobrante %', 'Sobrante promedio por viaje',
    ])
    expect(line(ROUTE_COLUMNS, route)).toEqual(['1', 'Norte', 2, 200, 50, 25, 25])
  })

  it('leaves the percentage empty when nothing was loaded', () => {
    const [route] = summarizeRoutes([row({ loaded: 0, returnedFull: 0 })])
    expect(line(ROUTE_COLUMNS, route)[5]).toBeNull()
  })
})

describe('buildRouteExport', () => {
  it('adds two columns per product to each route, with every product of the range', () => {
    const counted = [row({ productOrder: 1 }), row({ date: '2026-12-02', loaded: 80, returnedFull: 30, productOrder: 1 })]
    const all = [
      ...counted,
      row({ productCode: 'C', productName: 'Canasta', productOrder: 0, loaded: 6, returnedFull: 6, alwaysReturns: true }),
      row({ routeCode: '2', productCode: 'V', productName: 'Vasos', productOrder: 9, loaded: 50, returnedFull: 10, productType: 'DESCARTABLE' }),
    ]
    const { rows, columns } = buildRouteExport(summarizeRoutes(counted), all)
    expect(columns.map((c) => c.header).slice(7)).toEqual([
      'C Canasta cargado', 'C Canasta volvió lleno',
      'B20 Bidón 20 L cargado', 'B20 Bidón 20 L volvió lleno',
      'V Vasos cargado', 'V Vasos volvió lleno',
    ])
    expect(rows).toHaveLength(1)
    expect(line(columns, rows[0])).toEqual(['1', 'Norte', 2, 200, 50, 25, 25, 6, 6, 200, 50, null, null])
  })
})

describe('PRODUCT_COLUMNS', () => {
  it('exports each product with its totals', () => {
    const [product] = summarizeProducts([row({}), row({ routeCode: '2', loaded: 30, returnedFull: 5 })])
    expect(line(PRODUCT_COLUMNS, product)).toEqual(['B20', 'Bidón 20 L', 2, 150, 25, 16.7])
  })
})

describe('DETAIL_COLUMNS', () => {
  it('exports the raw row with the difference', () => {
    expect(DETAIL_COLUMNS.map((c) => c.header)).toEqual([
      'Fecha', 'Reparto', 'Sucursal', 'Código de producto', 'Producto', 'Cargado', 'Volvió lleno', 'Diferencia',
      'Tipo', 'Siempre vuelve', 'Controló salida', 'Controló entrada', 'Camión ordenado salida', 'Camión ordenado entrada',
    ])
    expect(line(DETAIL_COLUMNS, row({}))).toEqual(['01/12/2026', '1', 'Norte', 'B20', 'Bidón 20 L', 120, 20, 100,
      'Retornable', 'No', null, null, null, null,
    ])
  })

  it('keeps a negative difference when more came back than left', () => {
    expect(line(DETAIL_COLUMNS, row({ loaded: 10, returnedFull: 14 }))[7]).toBe(-4)
  })
})

describe('DETAIL_COLUMNS new fields', () => {
  it('exports type, always-return flag, controllers and truck order', () => {
    const r = row({ productType: 'DESCARTABLE', alwaysReturns: true, exitControllerName: 'Ana', entryControllerName: 'Luis', exitTruckOrdered: true, entryTruckOrdered: false })
    expect(line(DETAIL_COLUMNS, r).slice(8)).toEqual(['Descartable', 'Sí', 'Ana', 'Luis', 'Sí', 'No'])
  })
})

describe('sortDetailRows', () => {
  it('orders by day, then route as a number, then product', () => {
    const sorted = sortDetailRows([
      row({ date: '2026-12-02', routeCode: '1' }),
      row({ routeCode: '10' }),
      row({ routeCode: '2', productName: 'Soda' }),
      row({ routeCode: '2', productName: 'Bidón' }),
    ])
    expect(sorted.map((r) => `${r.date} ${r.routeCode} ${r.productName}`)).toEqual([
      '2026-12-01 2 Bidón',
      '2026-12-01 2 Soda',
      '2026-12-01 10 Bidón 20 L',
      '2026-12-02 1 Bidón 20 L',
    ])
  })
})
