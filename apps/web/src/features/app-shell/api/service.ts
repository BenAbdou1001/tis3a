import { apiClient } from '@/shared/lib/api-client'
import type { PaginatedResponse } from '@/shared/types'
import type { AppShell } from '../types'

// TODO: replace AppShell with a wire type from @tis3a/contracts once the endpoint exists.
export const appShellService = {
  list: () =>
    apiClient
      .get<PaginatedResponse<AppShell>>('/app-shell')
      .then((res) => res.data),
}
