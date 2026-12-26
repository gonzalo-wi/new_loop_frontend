import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/shared/lib/api'
import { createProduct, fetchProducts, updateProduct } from '../products.service'
import type { ProductFormData } from '../../types'

vi.mock('@/shared/lib/api', () => ({ api: { get: vi.fn(), post: vi.fn(), patch: vi.fn() } }))

const product = { id: 'p1', code: 'K', name: 'Cafetera', displayOrder: 1, type: 'RETORNABLE', active: true }
const form: ProductFormData = {
  code: 'K', name: 'Cafetera', displayOrder: 1, fullEqualsTotal: false, type: 'returnable', business: 'COFFEE',
}
const page = (content: unknown[]) => ({ data: { data: { content } } })

describe('products service business', () => {
  beforeEach(() => vi.resetAllMocks())

  it('maps the business of each product, water when the backend sends none', async () => {
    vi.mocked(api.get).mockResolvedValue(page([{ ...product, business: 'COFFEE' }, product]))
    const products = await fetchProducts()
    expect(products.map((p) => p.business)).toEqual(['COFFEE', 'WATER'])
  })

  it('asks for one business only when told to', async () => {
    vi.mocked(api.get).mockResolvedValue(page([]))
    await fetchProducts()
    await fetchProducts('COFFEE')
    expect(vi.mocked(api.get).mock.calls.map(([url]) => url)).toEqual([
      '/products?size=200',
      '/products?size=200&business=COFFEE',
    ])
  })

  it('sends the chosen business on create and update', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { data: product } })
    vi.mocked(api.patch).mockResolvedValue({ data: { data: product } })
    await createProduct(form)
    await updateProduct('p1', form)
    expect(api.post).toHaveBeenCalledWith('/products', expect.objectContaining({ business: 'COFFEE' }))
    expect(api.patch).toHaveBeenCalledWith('/products/p1', expect.objectContaining({ business: 'COFFEE' }))
  })
})
