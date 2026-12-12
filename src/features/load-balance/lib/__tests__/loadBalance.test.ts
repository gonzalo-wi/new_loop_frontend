import { describe, expect, it } from 'vitest'
import {
  hasNoRegisteredLoad,
  headline,
  MIN_TRIPS_FOR_TOP,
  routeDetail,
  routeKey,
  sortRouteBalances,
  summarizeProducts,
  summarizeRoutes,
  SURPLUS_HIGH_FROM,
  SURPLUS_WARN_FROM,
  surplusLevel,
  surplusRate,
} from '../loadBalance'
import type { LoadBalanceRow } from '../../types'

const row = (over: Partial<LoadBalanceRow>): LoadBalanceRow => ({
  date: '2026-12-01',
  routeCode: '1',
  branchName: 'Norte',
  productCode: 'B20',
  productName: 'Bidón 20 L',
  loaded: 100,
  returnedFull: 10,
  ...over,
})

const ROWS: LoadBalanceRow[] = [
  row({ date: '2026-12-01', routeCode: '1', loaded: 100, returnedFull: 10 }),
  row({ date: '2026-12-01', routeCode: '1', productCode: 'S12', productName: 'Soda 12', loaded: 20, returnedFull: 10 }),
  row({ date: '2026-12-02', routeCode: '1', loaded: 80, returnedFull: 40 }),
  row({ date: '2026-12-01', routeCode: '2', loaded: 50, returnedFull: 0 }),
  row({ date: '2026-12-01', routeCode: '10', loaded: 200, returnedFull: 100 }),
]

describe('surplusRate', () => {
  it('is the share of the load that came back full', () => {
    expect(surplusRate(200, 50)).toBe(0.25)
    expect(surplusRate(80, 0)).toBe(0)
  })

  it('has no value when nothing was loaded', () => {
    expect(surplusRate(0, 0)).toBeNull()
    expect(surplusRate(0, 5)).toBeNull()
  })
})

describe('surplusLevel', () => {
  it('grades the rate with the named thresholds', () => {
    expect(surplusLevel(null)).toBe('none')
    expect(surplusLevel(0)).toBe('ok')
    expect(surplusLevel(SURPLUS_WARN_FROM - 0.001)).toBe('ok')
    expect(surplusLevel(SURPLUS_WARN_FROM)).toBe('warn')
    expect(surplusLevel(SURPLUS_HIGH_FROM - 0.001)).toBe('warn')
    expect(surplusLevel(SURPLUS_HIGH_FROM)).toBe('high')
    expect(surplusLevel(1.4)).toBe('high')
  })
})

describe('summarizeRoutes', () => {
  const routes = summarizeRoutes(ROWS)
  const byCode = (code: string) => routes.find((r) => r.routeCode === code)

  it('adds up each route and counts its days as trips', () => {
    expect(byCode('1')).toMatchObject({
      routeCode: '1',
      branchName: 'Norte',
      trips: 2,
      loaded: 200,
      returnedFull: 60,
      surplusRate: 0.3,
      avgSurplusPerTrip: 30,
    })
    expect(byCode('2')).toMatchObject({ trips: 1, loaded: 50, returnedFull: 0, surplusRate: 0, avgSurplusPerTrip: 0 })
  })

  it('keeps apart two routes with the same code in different branches', () => {
    const split = summarizeRoutes([row({ branchName: 'Norte' }), row({ branchName: 'Sur', loaded: 40 })])
    expect(split).toHaveLength(2)
    expect(split.map((r) => r.key)).toEqual([routeKey('1', 'Norte'), routeKey('1', 'Sur')])
  })

  it('does not divide by zero when a route loaded nothing', () => {
    const [empty] = summarizeRoutes([row({ loaded: 0, returnedFull: 3 })])
    expect(empty.surplusRate).toBeNull()
    expect(empty.avgSurplusPerTrip).toBe(3)
  })

  it('returns nothing for no rows', () => {
    expect(summarizeRoutes([])).toEqual([])
  })
})

describe('summarizeProducts', () => {
  it('adds up each product across routes, most returned first', () => {
    const products = summarizeProducts(ROWS)
    expect(products.map((p) => p.productCode)).toEqual(['B20', 'S12'])
    expect(products[0]).toMatchObject({ productName: 'Bidón 20 L', routes: 3, loaded: 430, returnedFull: 150 })
    expect(products[0].surplusRate).toBeCloseTo(150 / 430)
    expect(products[1]).toMatchObject({ routes: 1, loaded: 20, returnedFull: 10, surplusRate: 0.5 })
  })

  it('has no rate for a product that was never loaded', () => {
    expect(summarizeProducts([row({ loaded: 0, returnedFull: 0 })])[0].surplusRate).toBeNull()
  })
})

const DAYS = ['2026-12-01', '2026-12-02', '2026-12-03']
/** A route that went out on each of the given days with the same load. */
const trips = (routeCode: string, loaded: number, returnedFull: number, days = DAYS) =>
  days.map((date) => row({ date, routeCode, loaded, returnedFull }))

describe('headline', () => {
  it('totals the range', () => {
    const h = headline(ROWS)
    expect(h).toMatchObject({ loaded: 450, returnedFull: 160, routes: 3, trips: 4 })
    expect(h.surplusRate).toBeCloseTo(160 / 450)
  })

  it('names the route with the highest surplus among those with enough trips', () => {
    const h = headline([...trips('1', 100, 10), ...trips('10', 100, 50), ...trips('2', 100, 30)])
    expect(h.topRoute?.routeCode).toBe('10')
  })

  it('breaks a tie in the rate by the units that came back', () => {
    const h = headline([...trips('1', 10, 5), ...trips('2', 100, 50)])
    expect(h.topRoute?.routeCode).toBe('2')
  })

  it('ignores routes below the minimum number of trips, however high their surplus', () => {
    expect(MIN_TRIPS_FOR_TOP).toBe(3)
    const h = headline([...trips('1', 100, 10), ...trips('9', 100, 90, DAYS.slice(0, 2))])
    expect(h.topRoute?.routeCode).toBe('1')
  })

  it('counts a route with exactly the minimum of trips', () => {
    expect(headline(trips('5', 100, 40)).topRoute?.routeCode).toBe('5')
  })

  it('has no top route when none reaches the minimum', () => {
    expect(headline(ROWS).topRoute).toBeNull()
  })

  it('ignores routes without a rate and survives an empty range', () => {
    expect(headline(trips('1', 0, 4)).topRoute).toBeNull()
    expect(headline([])).toEqual({ loaded: 0, returnedFull: 0, surplusRate: null, routes: 0, trips: 0, topRoute: null })
  })
})

describe('hasNoRegisteredLoad', () => {
  it('is true only when full units came back from a load of zero', () => {
    expect(hasNoRegisteredLoad({ loaded: 0, returnedFull: 3 })).toBe(true)
    expect(hasNoRegisteredLoad({ loaded: 0, returnedFull: 0 })).toBe(false)
    expect(hasNoRegisteredLoad({ loaded: 10, returnedFull: 20 })).toBe(false)
  })
})

describe('routeDetail', () => {
  const detail = routeDetail(ROWS, routeKey('1', 'Norte'))

  it('splits one route by product, most returned first', () => {
    expect(detail.products.map((p) => [p.productCode, p.loaded, p.returnedFull])).toEqual([
      ['B20', 180, 50],
      ['S12', 20, 10],
    ])
  })

  it('splits one route by day, oldest first', () => {
    expect(detail.days.map((d) => [d.date, d.loaded, d.returnedFull, d.surplusRate])).toEqual([
      ['2026-12-01', 120, 20, 20 / 120],
      ['2026-12-02', 80, 40, 0.5],
    ])
  })

  it('is empty for a route that is not there', () => {
    expect(routeDetail(ROWS, routeKey('99', 'Norte'))).toEqual({ products: [], days: [] })
  })
})

describe('sortRouteBalances', () => {
  const routes = summarizeRoutes([...ROWS, row({ routeCode: '7', loaded: 0, returnedFull: 0 })])
  const codes = (key: string, direction: 'asc' | 'desc') =>
    sortRouteBalances(routes, { key, direction }).map((r) => r.routeCode)

  it('orders route codes as numbers', () => {
    expect(codes('route', 'asc')).toEqual(['1', '2', '7', '10'])
    expect(codes('route', 'desc')).toEqual(['10', '7', '2', '1'])
  })

  it('orders by a figure and leaves routes without a rate last in both directions', () => {
    expect(codes('surplusRate', 'desc')).toEqual(['10', '1', '2', '7'])
    expect(codes('surplusRate', 'asc')).toEqual(['2', '1', '10', '7'])
  })

  it('orders by units', () => {
    expect(codes('loaded', 'desc')).toEqual(['1', '10', '2', '7'])
    expect(codes('returnedFull', 'desc').slice(0, 2)).toEqual(['10', '1'])
  })

  it('does not change the list it was given', () => {
    const before = routes.map((r) => r.routeCode)
    sortRouteBalances(routes, { key: 'loaded', direction: 'asc' })
    expect(routes.map((r) => r.routeCode)).toEqual(before)
  })
})

describe('sortRouteBalances with a route that came back full from no registered load', () => {
  const routes = summarizeRoutes([...ROWS, row({ routeCode: '7', loaded: 0, returnedFull: 0 }), row({ routeCode: '8', loaded: 0, returnedFull: 5 })])
  const codes = (direction: 'asc' | 'desc') => sortRouteBalances(routes, { key: 'surplusRate', direction }).map((r) => r.routeCode)

  it('ranks it as the highest surplus, not last', () => {
    expect(codes('desc')).toEqual(['8', '10', '1', '2', '7'])
  })

  it('still leaves routes with nothing at all last when ascending', () => {
    expect(codes('asc')).toEqual(['2', '1', '10', '8', '7'])
  })
})
