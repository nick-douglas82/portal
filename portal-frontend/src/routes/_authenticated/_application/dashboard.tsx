import { createFileRoute } from '@tanstack/react-router'

import { DashboardView } from '../../../components/DashboardView'

export const Route = createFileRoute('/_authenticated/_application/dashboard')({
  component: DashboardView,
})
