import type { Business } from '@/shared/business'
import type { Product } from '@/features/products/types'
import type { StockControlItem, StockControlItemFormData, StockControlType } from '../types'

/** What the control form needs to show a product row. */
export type ControlProduct = Pick<Product, 'id' | 'code' | 'name' | 'unit'>

/**
 * Active products of the control's business, followed by the lines the control already has for any
 * other product (changed business or inactive since): the backend keeps those, so they stay editable.
 */
export function productsForControl(
  products: readonly Product[],
  business: Business | undefined,
  existingItems: readonly StockControlItem[],
): ControlProduct[] {
  const offered: ControlProduct[] = products.filter((p) => p.status === 'active' && p.business === business)
  const offeredIds = new Set(offered.map((p) => p.id))
  const others = existingItems.filter((i) => !offeredIds.has(i.productId))
  const otherIds = new Set(others.map((i) => i.productId))

  // Catalog order, since the control's lines come in no particular one.
  const kept: ControlProduct[] = products.filter((p) => otherIds.has(p.id))
  const catalogIds = new Set(products.map((p) => p.id))
  const unknown = others
    .filter((i) => !catalogIds.has(i.productId))
    .map((i) => ({ id: i.productId, code: i.productCode, name: i.productName, unit: i.productUnit }))

  return [...offered, ...kept, ...unknown]
}

/** One form line per product: what was typed for it, else what the control has saved, else zero. */
export function buildControlLines(
  products: readonly ControlProduct[],
  typed: readonly StockControlItemFormData[],
  saved: readonly StockControlItemFormData[],
): StockControlItemFormData[] {
  return products.map((p) => {
    const line = typed.find((l) => l.productId === p.id) ?? saved.find((l) => l.productId === p.id)
    return {
      productId:        p.id,
      totalQuantity:    line?.totalQuantity    ?? 0,
      fullQuantity:     line?.fullQuantity     ?? 0,
      exchangeQuantity: line?.exchangeQuantity ?? 0,
      observations:     line?.observations     ?? '',
    }
  })
}

// Form inputs hand over strings while the user types.
type Quantities = {
  totalQuantity: number | string
  fullQuantity: number | string
  exchangeQuantity: number | string
}

/** An exit only carries totals; on an entry any of the three quantities counts. */
export function hasUsefulLine(type: StockControlType, lines: readonly Quantities[]): boolean {
  return lines.some((l) =>
    Number(l.totalQuantity) > 0
    || (type === 'ENTRY' && (Number(l.fullQuantity) > 0 || Number(l.exchangeQuantity) > 0)))
}
