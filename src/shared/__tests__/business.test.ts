import { describe, expect, it } from 'vitest'
import { BUSINESS_LABELS, BUSINESS_OPTIONS, toBusiness } from '../business'

describe('business', () => {
  it('labels both businesses in Spanish', () => {
    expect(BUSINESS_LABELS).toEqual({ WATER: 'Agua', COFFEE: 'Café' })
    expect(BUSINESS_OPTIONS).toEqual([
      { value: 'WATER', label: 'Agua' },
      { value: 'COFFEE', label: 'Café' },
    ])
  })

  it('treats a missing or unknown business as water', () => {
    expect(toBusiness('COFFEE')).toBe('COFFEE')
    expect(toBusiness('WATER')).toBe('WATER')
    expect(toBusiness(undefined)).toBe('WATER')
    expect(toBusiness('TEA')).toBe('WATER')
  })
})
