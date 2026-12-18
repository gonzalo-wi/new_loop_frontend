import { describe, expect, it } from 'vitest'
import { balanceView, countedRows, disposableRows } from '../rowFlags'
import type { LoadBalanceRow } from '../../types'

const row = (over: Partial<LoadBalanceRow>): LoadBalanceRow => ({
  date: '2026-12-01', routeCode: '1', branchName: 'Norte', productCode: 'B20', productName: 'Bidón',
  loaded: 10, returnedFull: 1, ...over,
})

const ROWS = [
  row({ productCode: 'OLD' }),
  row({ productCode: 'RET', productType: 'RETORNABLE', alwaysReturns: false }),
  row({ productCode: 'CAJ', productType: 'RETORNABLE', alwaysReturns: true }),
  row({ productCode: 'VAS', productType: 'DESCARTABLE', alwaysReturns: false }),
  row({ productCode: 'DAR', productType: 'DESCARTABLE', alwaysReturns: true }),
]

describe('row flags', () => {
  it('counts only returnable products that do not always return; older backends count as returnable', () => {
    expect(countedRows(ROWS).map((r) => r.productCode)).toEqual(['OLD', 'RET'])
  })

  it('watches disposables, leaving out the ones that always return', () => {
    expect(disposableRows(ROWS).map((r) => r.productCode)).toEqual(['VAS'])
  })
})

describe('balanceView', () => {
  it('tells an empty range from one where nothing is counted', () => {
    expect(balanceView([])).toBe('empty')
    expect(balanceView([ROWS[2], ROWS[3]])).toBe('nothing-counted')
    expect(balanceView(ROWS)).toBe('counted')
  })
})
