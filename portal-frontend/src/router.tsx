import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
} from '@tanstack/react-router'

import { ApplicationLayout } from './layout/ApplicationLayout'
import { AuthLayout } from './layout/AuthLayout'
import { DashboardView } from './views/DashboardView'
import { LoginView } from './views/LoginView'

const rootRoute = createRootRoute({
  component: () => <Outlet />,
})

const authLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'auth',
  component: AuthLayout,
})

const applicationLayoutRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'application',
  component: ApplicationLayout,
})

const loginRoute = createRoute({
  getParentRoute: () => authLayoutRoute,
  path: '/login',
  component: LoginView,
})

const dashboardRoute = createRoute({
  getParentRoute: () => applicationLayoutRoute,
  path: '/dashboard',
  component: DashboardView,
})

const routeTree = rootRoute.addChildren([
  authLayoutRoute.addChildren([loginRoute]),
  applicationLayoutRoute.addChildren([dashboardRoute]),
])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
