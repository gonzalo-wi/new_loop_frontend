import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/shared/lib/api'
import {
  fetchRemitoPdf,
  fetchRemitosPdf,
  fetchStockControlById,
  fetchStockControls,
} from '../stock-controls.service'
import { STOCK_CONTROL_STATUS_CONFIG } from '../../constants'

vi.mock('@/shared/lib/api', () => ({ api: { get: vi.fn(), post: vi.fn(), patch: vi.fn() } }))

describe('stock controls service', () => {
  beforeEach(() => vi.resetAllMocks())

  it('maps the business of listed controls, water when the backend sends none', async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { data: { content: [{ id: 'a', business: 'COFFEE' }, { id: 'b' }], page: {} } },
    })
    const { content } = await fetchStockControls({ page: 0, size: 20 })
    expect(content.map((c) => c.business)).toEqual(['COFFEE', 'WATER'])
  })

  it('maps the business of a single control', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { data: { id: 'a' } } })
    expect((await fetchStockControlById('a')).business).toBe('WATER')
  })

  it('explains a missing remito without naming the external system', async () => {
    vi.mocked(api.get).mockRejectedValue({ response: { status: 409 } })
    await expect(fetchRemitoPdf('a')).rejects.toThrow('Este control todavía no tiene número de remito.')
  })

  it('lists the routes without remito in a batch without naming the external system', async () => {
    const body = JSON.stringify({ message: 'route 500: the control has no remito number yet' })
    vi.mocked(api.post).mockRejectedValue({ response: { status: 409, data: new Blob([body]) } })
    await expect(fetchRemitosPdf(['a'])).rejects.toThrow(
      'No se imprimió ningún remito: los repartos 500 todavía no tienen número de remito. Sacalos de la selección y probá de nuevo.',
    )
  })
})

describe('send status labels', () => {
  it('are generic for both businesses', () => {
    expect(STOCK_CONTROL_STATUS_CONFIG.SENT_TO_AGUAS.label).toBe('Enviado')
    expect(STOCK_CONTROL_STATUS_CONFIG.AGUAS_ERROR.label).toBe('Error de envío')
  })
})
