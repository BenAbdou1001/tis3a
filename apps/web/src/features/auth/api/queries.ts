import { queryOptions, useQuery } from '@tanstack/react-query'
import { authKeys } from './keys'
import { authService } from './service'

// W1.3 reuses this for the session guards; sign-in seeds the same key (see mutations.ts).
export const meQueryOptions = () =>
  queryOptions({ queryKey: authKeys.me, queryFn: () => authService.me() })

export const useMe = () => useQuery(meQueryOptions())
