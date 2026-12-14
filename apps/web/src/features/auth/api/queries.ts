import { queryOptions, useQuery } from '@tanstack/react-query'
import { authKeys } from './keys'
import { authService } from './service'

const ME_STALE_MS = 5 * 60 * 1000

// `null` is a real answer: nobody is signed in. Sign-in seeds the same key (see mutations.ts).
export const meQueryOptions = () =>
  queryOptions({
    queryKey: authKeys.me,
    queryFn: () => authService.me(),
    staleTime: ME_STALE_MS,
  })

export const useMe = () => useQuery(meQueryOptions())
