import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'

import { currentUserQuery } from '../domains/users/queries/current-user'

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ context }) => {
    const user = await context.queryClient.ensureQueryData(currentUserQuery)

    if (!user) {
      throw redirect({ to: '/login' })
    }
  },
  component: Outlet,
})
