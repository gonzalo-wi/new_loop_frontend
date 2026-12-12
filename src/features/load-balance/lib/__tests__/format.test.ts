import { describe, expect, it } from 'vitest'
import { balanceSentence, formatSurplus, formatUnitsPerTrip, NO_REGISTERED_LOAD, perHundred, surplusText } from '../format'

describe('formatSurplus', () => {
  it('writes the rate as a percentage with at most one decimal', () => {
    expect(formatSurplus(0.185)).toBe('18,5 %')
    expect(formatSurplus(0.3)).toBe('30 %')
    expect(formatSurplus(0)).toBe('0 %')
    expect(formatSurplus(1.25)).toBe('125 %')
  })

  it('shows a dash when there is no rate', () => {
    expect(formatSurplus(null)).toBe('—')
  })
})

describe('perHundred', () => {
  it('rounds the rate to units out of a hundred', () => {
    expect(perHundred(0.176)).toBe(18)
    expect(perHundred(0.004)).toBe(0)
    expect(perHundred(null)).toBeNull()
  })
})

describe('formatUnitsPerTrip', () => {
  it('keeps one decimal at most', () => {
    expect(formatUnitsPerTrip(12.34)).toBe('12,3')
    expect(formatUnitsPerTrip(40)).toBe('40')
    expect(formatUnitsPerTrip(null)).toBe('—')
  })
})

describe('balanceSentence', () => {
  const sentence = (loaded: number, returnedFull: number) =>
    balanceSentence({ loaded, returnedFull, surplusRate: loaded > 0 ? returnedFull / loaded : null })

  it('says how many out of a hundred came back full', () => {
    expect(sentence(200, 50)).toBe('De cada 100 unidades que salieron, 25 volvieron llenas.')
    expect(sentence(100, 100)).toBe('De cada 100 unidades que salieron, 100 volvieron llenas.')
    expect(sentence(100, 0)).toBe('De cada 100 unidades que salieron, 0 volvieron llenas.')
  })

  it('does not say "150 out of 100" when more came back than were loaded', () => {
    expect(sentence(100, 150)).toBe('Volvieron más unidades llenas de las que se cargaron: revisá los controles de este período.')
    expect(sentence(0, 4)).toBe('Volvieron más unidades llenas de las que se cargaron: revisá los controles de este período.')
  })

  it('says nothing was loaded when nothing moved', () => {
    expect(sentence(0, 0)).toBe('No se cargaron unidades en el período.')
  })
})

describe('surplusText', () => {
  it('shows the percentage, a dash for nothing, and a visible mark for returns without a load', () => {
    expect(surplusText({ loaded: 200, returnedFull: 50, surplusRate: 0.25 })).toBe('25 %')
    expect(surplusText({ loaded: 0, returnedFull: 0, surplusRate: null })).toBe('—')
    expect(surplusText({ loaded: 0, returnedFull: 3, surplusRate: null })).toBe(NO_REGISTERED_LOAD)
    expect(NO_REGISTERED_LOAD).toBe('Sin carga registrada')
  })
})
