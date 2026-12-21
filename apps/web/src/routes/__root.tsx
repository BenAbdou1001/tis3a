import {
  HeadContent,
  Scripts,
  createRootRouteWithContext,
} from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import type { QueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Direction } from 'radix-ui'
import { AppToaster } from '@/shared/components/common/AppToaster'
import { ErrorBoundary } from '@/shared/components/common/ErrorBoundary'
import { DIRECTION, getLocale } from '@/shared/lib/locale'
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
      { title: t('brand.title') },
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

// Arabic first (RTL); English is LTR. The language comes from the locale cookie, so the server already renders it.
// Latin and numbers isolate themselves with `font-num`.
function RootDocument({ children }: { children: ReactNode }) {
  const locale = getLocale()
  return (
    <html lang={locale} dir={DIRECTION[locale]} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <HeadContent />
      </head>
      <body className="bg-background text-foreground antialiased">
        {/* Radix menus, selects and toggle groups read the direction here (arrow keys, alignment). */}
        <Direction.Provider dir={DIRECTION[locale]}>
          {children}
        </Direction.Provider>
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
