/** One product of one route on one day: GET /performance/load-balance. */
export type LoadBalanceRow = {
  /** yyyy-MM-dd */
  date: string
  routeCode: string
  branchName: string
  productCode: string
  productName: string
  /** Units that left in the exit control. */
  loaded: number
  /** Units that came back still full in the entry control. */
  returnedFull: number
}

/** Only route and day pairs with both an exit and an entry; equipment products are left out. */
export type LoadBalance = { from: string; to: string; rows: LoadBalanceRow[] }

export type LoadBalanceFilters = { from: string; to: string; branchId?: string }
