import { describe, expect, it } from 'vitest'
import { buildControlLines, hasUsefulLine, productsForControl } from '../controlProducts'
import type { Product } from '@/features/products/types'
import type { StockControlItem } from '../../types'

const product = (id: string, extra: Partial<Product> = {}): Product => ({
  id, code: id.toUpperCase(), name: `Producto ${id}`, displayOrder: 1, fullEqualsTotal: false,
  type: 'returnable', business: 'WATER', status: 'active', createdAt: '', updatedAt: '', ...extra,
})

const item = (productId: string, extra: Partial<StockControlItem> = {}): StockControlItem => ({
  id: `i-${productId}`, productId, productCode: productId.toUpperCase(), productName: `Producto ${productId}`,
  productUnit: 'unidad', totalQuantity: 0, fullQuantity: 0, exchangeQuantity: 0, differenceQuantity: null,
  ...extra,
})

const catalog = [
  product('agua'),
  product('cafe', { business: 'COFFEE' }),
  product('termo', { business: 'COFFEE', status: 'inactive' }),
]

const ids = (rows: { id: string }[]) => rows.map((r) => r.id)

describe('productsForControl', () => {
  it('offers only the active products of the business', () => {
    expect(ids(productsForControl(catalog, 'COFFEE', []))).toEqual(['cafe'])
    expect(ids(productsForControl(catalog, 'WATER', []))).toEqual(['agua'])
  })

  it('keeps the lines already on the control, even inactive or moved to the other business', () => {
    const rows = productsForControl(catalog, 'COFFEE', [item('termo'), item('agua'), item('cafe')])
    expect(ids(rows)).toEqual(['cafe', 'agua', 'termo'])
  })

  it('keeps a line whose product is no longer in the catalog, named as the control has it', () => {
    const rows = productsForControl(catalog, 'COFFEE', [item('viejo')])
    expect(rows).toContainEqual({ id: 'viejo', code: 'VIEJO', name: 'Producto viejo', unit: 'unidad' })
  })

  it('offers nothing while the business is unknown', () => {
    expect(productsForControl(catalog, undefined, [])).toEqual([])
  })
})

describe('buildControlLines', () => {
  const line = (productId: string, totalQuantity: number, observations = '') =>
    ({ productId, totalQuantity, fullQuantity: 1, exchangeQuantity: 2, observations })
  const empty = (productId: string) =>
    ({ productId, totalQuantity: 0, fullQuantity: 0, exchangeQuantity: 0, observations: '' })

  it('fills each product with its typed or saved quantities, else zero', () => {
    const rows = [product('cafe'), product('k'), product('p')]
    expect(buildControlLines(rows, [line('k', 3, 'x')], [item('p', { totalQuantity: 4 })])).toEqual([
      empty('cafe'),
      line('k', 3, 'x'),
      { ...empty('p'), totalQuantity: 4 },
    ])
  })

  it('prefers what was typed over what was saved', () => {
    const saved = [item('k', { totalQuantity: 9, fullQuantity: 9 })]
    expect(buildControlLines([product('k')], [line('k', 3)], saved)).toEqual([line('k', 3)])
  })
})

describe('hasUsefulLine', () => {
  const line = (totalQuantity: number | string, fullQuantity = 0, exchangeQuantity = 0) =>
    ({ totalQuantity, fullQuantity, exchangeQuantity })

  it('needs a total on an exit', () => {
    expect(hasUsefulLine('EXIT', [line(0, 4, 4)])).toBe(false)
    expect(hasUsefulLine('EXIT', [line(0), line('2')])).toBe(true)
  })

  it('accepts any quantity on an entry', () => {
    expect(hasUsefulLine('ENTRY', [line(0), line('')])).toBe(false)
    expect(hasUsefulLine('ENTRY', [line(0, 1)])).toBe(true)
    expect(hasUsefulLine('ENTRY', [line(0, 0, 1)])).toBe(true)
    expect(hasUsefulLine('ENTRY', [line(1)])).toBe(true)
  })
})
