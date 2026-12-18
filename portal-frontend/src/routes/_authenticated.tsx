import { createFileRoute, redirect } from '@tanstack/react-router'

import { isAuthenticated } from '../auth'
import { AuthLayout } from '../layout/AuthLayout'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: () => {
    if (!isAuthenticated()) {
      throw redirect({ to: '/login' })
    }
  },
  component: AuthLayout,
})
