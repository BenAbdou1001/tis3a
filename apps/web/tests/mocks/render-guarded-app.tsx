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
  useAccount,
} from '@/features/auth'

// The real guards on the real shape of the route tree (the route files need the full Start document):
// `/` and `/login` for the signed-out, the `_app` layout with `/week` and `/today` behind the session.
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
  const login = createRoute({
    getParentRoute: () => root,
    path: '/login',
    validateSearch: z.object({
      next: z.string().refine(isLocalPath).optional().catch(undefined),
    }),
    beforeLoad: ({ context }) => redirectSignedIn(context.queryClient),
    component: function LoginRoute() {
      return <LoginPage next={useSearch({ strict: false }).next} />
    },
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
    getParentRoute: () => root,
    path: '/onboarding',
    component: () => <p>onboarding</p>,
  })
  const router = createRouter({
    routeTree: root.addChildren([
      index,
      login,
      onboarding,
      app.addChildren(pages),
    ]),
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  const result = render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  await router.load()
  return { ...result, router, queryClient }
}
