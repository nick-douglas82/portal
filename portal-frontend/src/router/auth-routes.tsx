import { createRoute } from '@tanstack/react-router'

import { AuthLayout } from '../layout/AuthLayout'
import { LoginView } from '../views/LoginView'
import { rootRoute } from './root-route'

const authRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'auth',
  component: AuthLayout,
})

const loginRoute = createRoute({
  getParentRoute: () => authRoute,
  path: '/login',
  component: LoginView,
})

export const authRouteTree = authRoute.addChildren([loginRoute])
