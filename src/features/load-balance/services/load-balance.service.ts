import { isAxiosError } from 'axios'
import { api } from '@/shared/lib/api'
import type { LoadBalance, LoadBalanceFilters } from '../types'

type ApiResponse<T> = { data: T; message: string }

const FORBIDDEN = 403
const BAD_REQUEST = 400

// The backend answers in English; same access rules and range limit as /performance/routes.
const NO_BRANCH_HINT = 'no branch'
const NO_BRANCH_MESSAGE = 'Tu usuario no tiene una sucursal asignada. Pedile a un administrador que te asigne una.'
const FORBIDDEN_MESSAGE = 'Solo administradores y supervisores pueden ver la carga y descarga de los repartos.'
const INVALID_RANGE_MESSAGE = 'El rango de fechas no es válido (máximo 92 días).'

/** A failure the page can explain to the user; anything else shows the generic error. */
export class LoadBalanceRequestError extends Error {}

function toRequestError(error: unknown): unknown {
  if (!isAxiosError<{ message?: string }>(error)) return error
  const status = error.response?.status
  const backendMessage = String(error.response?.data?.message ?? '')
  if (status === FORBIDDEN) {
    return new LoadBalanceRequestError(backendMessage.includes(NO_BRANCH_HINT) ? NO_BRANCH_MESSAGE : FORBIDDEN_MESSAGE)
  }
  if (status === BAD_REQUEST) return new LoadBalanceRequestError(INVALID_RANGE_MESSAGE)
  return error
}

export async function fetchLoadBalance(filters: LoadBalanceFilters): Promise<LoadBalance> {
  try {
    const res = await api.get<ApiResponse<LoadBalance>>('/performance/load-balance', {
      params: { from: filters.from, to: filters.to, branchId: filters.branchId || undefined },
    })
    return res.data.data
  } catch (error) {
    throw toRequestError(error)
  }
}
