import { describe, expect, it } from 'vitest'
import { DEFAULT_CONTROL_ORDER, sortByRouteCode } from '../controlOrder'

const route = (routeCode: string) => ({ routeCode })

describe('sortByRouteCode', () => {
  it('reads route codes as numbers, smallest first', () => {
    const sorted = sortByRouteCode([route('10'), route('2'), route('1'), route('133')])
    expect(sorted.map((r) => r.routeCode)).toEqual(['1', '2', '10', '133'])
  })

  it('does not change the list it was given', () => {
    const list = [route('2'), route('1')]
    sortByRouteCode(list)
    expect(list.map((r) => r.routeCode)).toEqual(['2', '1'])
  })
})

describe('DEFAULT_CONTROL_ORDER', () => {
  it('keeps the arrival order the list always had', () => {
    expect(DEFAULT_CONTROL_ORDER).toBe('ARRIVAL')
  })
})
