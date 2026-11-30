import { useQuery } from '@tanstack/react-query'
import { fetchUsers } from '@/features/users/services/users.service'

export type ControllerName =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'unknown' }
  | { status: 'ok'; name: string }

/**
 * Stock controls only carry the controller's id, so the name is resolved from
 * the users list (same ['users'] cache the audits and deliveries screens use).
 */
export function useControllerName(controllerId: string | null): ControllerName {
  const { data: users, isLoading, isError } = useQuery({
    queryKey: ['users'],
    queryFn: fetchUsers,
    staleTime: 60_000,
    enabled: controllerId !== null,
  })

  if (controllerId === null) return { status: 'unknown' }
  if (isLoading) return { status: 'loading' }
  if (isError || !users) return { status: 'error' }

  const user = users.find((u) => u.id === controllerId)
  return user ? { status: 'ok', name: user.name } : { status: 'unknown' }
}
