export type ProductType = 'RETORNABLE' | 'DESCARTABLE'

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
  // The fields below come from newer backends: when they are missing the row is read as a returnable
  // product that does not always return, with no controller and no truck-order data (see lib/rowFlags.ts).
  /** Display order of the product, as the Loop app shows a control. */
  productOrder?: number
  productType?: ProductType
  /** Leaves and returns every time (crates, baskets, racks...): always 100 %, so it is never counted. */
  alwaysReturns?: boolean
  // Trip-level data: repeated on every product row of the same trip (date + route + branch).
  exitControllerName?: string | null
  entryControllerName?: string | null
  exitTruckOrdered?: boolean | null
  entryTruckOrdered?: boolean | null
}

/** Only route and day pairs with both an exit and an entry; products that always return (crates, equipment) arrive flagged alwaysReturns. */
export type LoadBalance = { from: string; to: string; rows: LoadBalanceRow[] }

export type LoadBalanceFilters = { from: string; to: string; branchId?: string }
