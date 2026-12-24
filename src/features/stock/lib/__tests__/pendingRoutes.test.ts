import { describe, expect, it } from 'vitest'
import { filterPendingRoutes } from '../pendingRoutes'

const route = (routeCode: string, branchId = 'b1') => ({ routeCode, branchId })

const routes = [route('19'), route('9'), route('90', 'b2'), route('133'), route('7', 'b2')]

describe('filterPendingRoutes', () => {
  it('finds the typed route number across every branch, exact match first', () => {
    const found = filterPendingRoutes(routes, { branchId: '', query: '9' })
    expect(found.map((r) => r.routeCode)).toEqual(['9', '19', '90'])
  })

  it('ignores spaces around the typed number', () => {
    expect(filterPendingRoutes(routes, { branchId: '', query: ' 133 ' }).map((r) => r.routeCode)).toEqual(['133'])
  })

  it('keeps only the selected branch when one is chosen', () => {
    const found = filterPendingRoutes(routes, { branchId: 'b2', query: '9' })
    expect(found.map((r) => r.routeCode)).toEqual(['90'])
  })

  it('lists the whole branch by route number when nothing is typed', () => {
    const found = filterPendingRoutes(routes, { branchId: 'b2', query: '' })
    expect(found.map((r) => r.routeCode)).toEqual(['7', '90'])
  })

  it('returns nothing when the route is not pending', () => {
    expect(filterPendingRoutes(routes, { branchId: '', query: '55' })).toEqual([])
  })
})
