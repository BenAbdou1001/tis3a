import { queryOptions, useQuery } from '@tanstack/react-query'
import { tasksKeys } from './keys'
import { toTaskArea } from './mappers'
import { tasksService } from './service'

export const taskAreasOptions = () =>
  queryOptions({
    queryKey: tasksKeys.areas(),
    queryFn: () => tasksService.areas(),
    select: (dtos) => dtos.map(toTaskArea),
  })

export const useTaskAreas = () => useQuery(taskAreasOptions())
