import { createFileRoute } from '@tanstack/react-router'

import { NewClientView } from '../../../domains/clients/components/ClientEditorView'

export const Route = createFileRoute(
  '/_authenticated/_application/clients/new',
)({ component: NewClientView })
