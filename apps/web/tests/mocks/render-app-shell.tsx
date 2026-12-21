import { Direction } from 'radix-ui'
import type { ReactNode } from 'react'
import { render } from '@testing-library/react'
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import { AppLayout, PlaceholderPage } from '@/features/app-shell'
import type { ShellPage } from '@/features/app-shell'

const PAGES: readonly ShellPage[] = ['today', 'week', 'insights', 'settings']

// The `_app` layout with its pages, mounted at `path` (the real route files need the full Start document).
export async function renderAppShell(path: string, timer?: ReactNode) {
  const root = createRootRoute()
  const layout = createRoute({
    getParentRoute: () => root,
    id: '_app',
    component: () => <AppLayout timer={timer} />,
  })
  const pages = PAGES.map((page) =>
    createRoute({
      getParentRoute: () => layout,
      path: `/${page}`,
      component: () => <PlaceholderPage page={page} />,
    }),
  )
  const router = createRouter({
    routeTree: root.addChildren([layout.addChildren(pages)]),
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  const result = render(
    // As __root.tsx does: Radix reads the page direction from this provider.
    <Direction.Provider dir="rtl">
      <RouterProvider router={router} />
    </Direction.Provider>,
  )
  await router.load()
  return { ...result, router }
}
