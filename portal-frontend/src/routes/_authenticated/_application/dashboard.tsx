import { createFileRoute } from '@tanstack/react-router'

import { DashboardView } from '../../../domains/dashboard/views/DashboardView'

export const Route = createFileRoute('/_authenticated/_application/dashboard')({
  component: DashboardView,
})
