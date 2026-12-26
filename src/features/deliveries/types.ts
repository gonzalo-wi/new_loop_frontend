import type { Business } from '@/shared/business'
import type { ID, OperationalStatus } from '@/shared/types'

export type Delivery = {
  id: ID
  code: string
  branchId: string
  branchName: string
  branchCode: string
  driverId?: string
  driver?: string
  truckPlate?: string
  business: Business
  status: OperationalStatus
  observations?: string
  createdAt: string
  updatedAt: string
}

export type DeliveryBranchSummary = {
  branchId: string
  branchName: string
  active: number
  inactive: number
}

// Route counts computed by the backend, so screens that only need totals don't load every route.
export type DeliverySummary = {
  total: number
  active: number
  inactive: number
  byBranch: DeliveryBranchSummary[]
}

export type DeliveryFormData = {
  code: string
  branchId: string
  driverId?: string
  driver?: string
  truckPlate?: string
  business: Business
  observations?: string
}

// Real-time truck position from Powerfleet, keyed by license plate.
export type FleetLocation = {
  licensePlate: string
  lat: number
  lng: number
  address: string
  speed: number
  engineOn: boolean
  stateIcon: string
  driver: string
  gpsDateTime: string
  direction: number
}
