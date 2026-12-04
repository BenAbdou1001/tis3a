import { queryOptions, useQuery } from '@tanstack/react-query'
import { appShellKeys } from './keys'
import { toAppShell } from './mappers'
import { appShellService } from './service'

export const appShellListOptions = () =>
  queryOptions({
    queryKey: appShellKeys.lists(),
    queryFn: () => appShellService.list(),
    select: (page) => ({ ...page, data: page.data.map(toAppShell) }),
  })

export const useAppShellList = () => useQuery(appShellListOptions())
