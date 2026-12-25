import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/shared/lib/api'
import { createDelivery, fetchDeliveries, updateDelivery } from '../deliveries.service'

vi.mock('@/shared/lib/api', () => ({ api: { get: vi.fn(), post: vi.fn(), patch: vi.fn() } }))

const route = { id: 'r1', code: '500', branchId: 'b1', branchName: 'Norte', branchCode: 'N', active: true }
const form = { code: '500', branchId: 'b1', business: 'COFFEE' as const }

describe('deliveries service business', () => {
  beforeEach(() => vi.resetAllMocks())

  it('maps the business of each route, water when the backend sends none', async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { data: { content: [{ ...route, business: 'COFFEE' }, route], page: { totalPages: 1 } } },
    })
    const deliveries = await fetchDeliveries()
    expect(deliveries.map((d) => d.business)).toEqual(['COFFEE', 'WATER'])
  })

  it('sends the chosen business on create and update', async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { data: route } })
    vi.mocked(api.patch).mockResolvedValue({ data: { data: route } })
    await createDelivery(form)
    await updateDelivery('r1', form)
    expect(api.post).toHaveBeenCalledWith('/routes', expect.objectContaining({ business: 'COFFEE' }))
    expect(api.patch).toHaveBeenCalledWith('/routes/r1', expect.objectContaining({ business: 'COFFEE' }))
  })

  it('surfaces the backend message when a route with controls cannot change business', async () => {
    const message = 'Un reparto con controles no puede cambiar de negocio'
    vi.mocked(api.patch).mockRejectedValue({ response: { status: 409, data: { message } } })
    await expect(updateDelivery('r1', form)).rejects.toThrow(message)
  })
})
