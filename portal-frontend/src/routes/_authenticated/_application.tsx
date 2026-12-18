import { createFileRoute } from '@tanstack/react-router'

import { ApplicationLayout } from '../../components/layouts/ApplicationLayout'

export const Route = createFileRoute('/_authenticated/_application')({
  component: ApplicationLayout,
})
