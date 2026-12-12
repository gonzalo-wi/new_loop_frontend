import { describe, expect, it } from 'vitest'
import { hourRange, pad2 } from '../time'

describe('pad2', () => {
  it('pads to two digits', () => {
    expect(pad2(5)).toBe('05')
    expect(pad2(12)).toBe('12')
  })
})

describe('hourRange', () => {
  it('names the hour and the next one', () => {
    expect(hourRange(7)).toBe('07:00 a 08:00')
    expect(hourRange(18)).toBe('18:00 a 19:00')
  })

  it('wraps the last hour of the day', () => {
    expect(hourRange(23)).toBe('23:00 a 00:00')
  })
})
