import { describe, expect, it } from 'vitest'
import { compareRouteCodes } from '../routeCode'

describe('compareRouteCodes', () => {
  it('orders numeric codes as numbers', () => {
    expect(['10', '9', '1', '100', '21'].sort(compareRouteCodes)).toEqual(['1', '9', '10', '21', '100'])
  })

  it('reads the number inside a code with a prefix', () => {
    expect(['RTO 10', 'RTO 2', 'RTO 1'].sort(compareRouteCodes)).toEqual(['RTO 1', 'RTO 2', 'RTO 10'])
  })

  it('orders the real code shape', () => {
    expect(['Rto 179', 'Rto 10', 'Rto 2'].sort(compareRouteCodes)).toEqual(['Rto 2', 'Rto 10', 'Rto 179'])
  })

  it('ignores upper and lower case', () => {
    expect(compareRouteCodes('rto1', 'RTO1')).toBe(0)
    expect(['Rto10', 'rto9'].sort(compareRouteCodes)).toEqual(['rto9', 'Rto10'])
  })
})
