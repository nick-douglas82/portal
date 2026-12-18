import { createFileRoute, redirect } from '@tanstack/react-router'

import { AuthLayout } from '../components/layouts/AuthLayout'
import { currentUserQuery } from '../domains/users/queries/current-user'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ context }) => {
    const user = await context.queryClient.ensureQueryData(currentUserQuery)

    if (!user) {
      throw redirect({ to: '/login' })
    }
  },
  component: AuthLayout,
})
