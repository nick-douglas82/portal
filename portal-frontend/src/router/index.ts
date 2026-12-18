import { createRouter } from '@tanstack/react-router'

import { applicationRouteTree } from './application-routes'
import { authRouteTree } from './auth-routes'
import { rootRoute } from './root-route'

const routeTree = rootRoute.addChildren([
  authRouteTree,
  applicationRouteTree,
])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
