import { createFileRoute } from '@tanstack/react-router'

import { ApplicationLayout } from '../../layout/ApplicationLayout'

export const Route = createFileRoute('/_authenticated/_application')({
  component: ApplicationLayout,
})
