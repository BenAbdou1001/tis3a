import { queryOptions, useQuery } from '@tanstack/react-query'
import { areasKeys } from './keys'
import { toArea } from './mappers'
import { areasService } from './service'

export const areasListOptions = () =>
  queryOptions({
    queryKey: areasKeys.list(),
    queryFn: () => areasService.list(),
    select: (dtos) => dtos.map(toArea),
  })

export const useAreas = () => useQuery(areasListOptions())
