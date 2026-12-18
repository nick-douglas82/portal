import { createRoute } from '@tanstack/react-router'

import { ApplicationLayout } from '../layout/ApplicationLayout'
import { DashboardView } from '../views/DashboardView'
import { rootRoute } from './root-route'

const applicationRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'application',
  component: ApplicationLayout,
})

const dashboardRoute = createRoute({
  getParentRoute: () => applicationRoute,
  path: '/dashboard',
  component: DashboardView,
})

export const applicationRouteTree = applicationRoute.addChildren([
  dashboardRoute,
])
