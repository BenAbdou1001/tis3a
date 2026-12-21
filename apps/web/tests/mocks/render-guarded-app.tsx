import { Direction } from 'radix-ui'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import {
  RouterProvider,
  createMemoryHistory,
  createRootRouteWithContext,
  createRoute,
  useSearch,
  createRouter,
} from '@tanstack/react-router'
import { z } from 'zod'
import { AppLayout } from '@/features/app-shell'
import {
  LoginPage,
  isLocalPath,
  redirectSignedIn,
  requireOnboardedUser,
  requireSession,
  useAccount,
} from '@/features/auth'

// The real guards on the real shape of the route tree (the route files need the full Start document):
// `/` and the `_auth` layout (`/login`, `/verify-email`, `/onboarding`) for the signed-out, the `_app` layout with `/week` and `/today` behind the session.
export async function renderGuardedApp(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const root = createRootRouteWithContext<{ queryClient: QueryClient }>()()
  const index = createRoute({
    getParentRoute: () => root,
    path: '/',
    beforeLoad: ({ context }) => redirectSignedIn(context.queryClient),
    component: () => <p>landing</p>,
  })
  const auth = createRoute({
    getParentRoute: () => root,
    id: '_auth',
    beforeLoad: ({ context }) => redirectSignedIn(context.queryClient),
  })
  const login = createRoute({
    getParentRoute: () => auth,
    path: '/login',
    validateSearch: z.object({
      next: z.string().refine(isLocalPath).optional().catch(undefined),
    }),
    component: function LoginRoute() {
      return <LoginPage next={useSearch({ strict: false }).next} />
    },
  })
  const verifyEmail = createRoute({
    getParentRoute: () => auth,
    path: '/verify-email',
    component: () => <p>verify email</p>,
  })
  const app = createRoute({
    getParentRoute: () => root,
    id: '_app',
    beforeLoad: ({ context, location }) =>
      requireOnboardedUser(context.queryClient, location.href),
    component: function AppRoute() {
      return <AppLayout account={useAccount()} />
    },
    errorComponent: () => <p>app failed</p>,
  })
  const pages = ['today', 'week'].map((page) =>
    createRoute({
      getParentRoute: () => app,
      path: `/${page}`,
      component: () => <p>{`page ${page}`}</p>,
    }),
  )
  const onboarding = createRoute({
    getParentRoute: () => auth,
    path: '/onboarding',
    validateSearch: z.object({
      step: z.literal([2, 3]).default(2).catch(2),
    }),
    beforeLoad: ({ context, location }) =>
      requireSession(context.queryClient, location.href),
    component: () => <p>onboarding</p>,
  })
  const router = createRouter({
    routeTree: root.addChildren([
      index,
      auth.addChildren([login, verifyEmail, onboarding]),
      app.addChildren(pages),
    ]),
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  const result = render(
    // As __root.tsx does: Radix reads the page direction from this provider.
    <Direction.Provider dir="rtl">
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </Direction.Provider>,
  )
  await router.load()
  return { ...result, router, queryClient }
}
