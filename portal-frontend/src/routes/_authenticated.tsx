import { createFileRoute, redirect } from '@tanstack/react-router'

import { currentUserQueryOptions } from '../auth'
import { AuthLayout } from '../layout/AuthLayout'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ context }) => {
    const user = await context.queryClient.ensureQueryData(
      currentUserQueryOptions(),
    )

    if (!user) {
      throw redirect({ to: '/login' })
    }
  },
  component: AuthLayout,
})
