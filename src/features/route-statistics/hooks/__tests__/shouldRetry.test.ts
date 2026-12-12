import { describe, expect, it } from 'vitest'
import { RouteStatisticsRequestError } from '../../services/route-statistics.service'
import { shouldRetry } from '../useRouteStatistics'

describe('shouldRetry', () => {
  it('never retries a 403/400 from the statistics endpoints', () => {
    expect(shouldRetry(0, new RouteStatisticsRequestError('sin acceso'))).toBe(false)
  })

  it('retries other failures twice at most', () => {
    expect(shouldRetry(0, new Error('network'))).toBe(true)
    expect(shouldRetry(1, new Error('network'))).toBe(true)
    expect(shouldRetry(2, new Error('network'))).toBe(false)
  })
})
