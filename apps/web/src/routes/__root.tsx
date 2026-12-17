import {
  HeadContent,
  Scripts,
  createRootRouteWithContext,
} from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import type { QueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { AppToaster } from '@/shared/components/common/AppToaster'
import { ErrorBoundary } from '@/shared/components/common/ErrorBoundary'
import { t } from '@/shared/i18n/t'
import { THEME_INIT_SCRIPT } from '@/shared/lib/theme'
import appCss from '@/shared/styles/globals.css?url'
import TanStackQueryDevtools from '../integrations/tanstack-query/devtools'

interface RouterContext {
  queryClient: QueryClient
}

export const Route = createRootRouteWithContext<RouterContext>()({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: `${t('brand.name')} · tis3a` },
    ],
    links: [
      { rel: 'stylesheet', href: appCss },
      { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      // Installable app: prayer reminders on iOS reach only an app added to the Home Screen.
      { rel: 'manifest', href: '/manifest.webmanifest' },
      { rel: 'apple-touch-icon', href: '/brand/tis3a-apple-touch-icon.png' },
    ],
  }),
  errorComponent: ErrorBoundary,
  shellComponent: RootDocument,
})

// Arabic first: the whole app is RTL; Latin and numbers isolate themselves with `font-num`.
function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <HeadContent />
      </head>
      <body className="bg-background text-foreground antialiased">
        {children}
        {/* The one place toasts show; features call `toast` from the toast store. */}
        <AppToaster />
        <TanStackDevtools
          config={{ position: 'bottom-left' }}
          plugins={[
            {
              name: 'Tanstack Router',
              render: <TanStackRouterDevtoolsPanel />,
            },
            TanStackQueryDevtools,
          ]}
        />
        <Scripts />
      </body>
    </html>
  )
}
