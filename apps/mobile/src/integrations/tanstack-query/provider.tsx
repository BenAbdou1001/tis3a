import { QueryClientProvider } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { createQueryClient, subscribeAppFocus } from '@/shared/lib/query-client'

export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(createQueryClient)
  useEffect(subscribeAppFocus, [])
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}
