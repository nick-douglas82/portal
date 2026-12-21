import { createFileRoute } from '@tanstack/react-router'

import { EditClientView } from '../../../domains/clients/components/ClientEditorView'

function ClientEditRoute() {
  return <EditClientView clientId={Number(Route.useParams().clientId)} />
}

export const Route = createFileRoute(
  '/_authenticated/_application/clients/$clientId/edit',
)({
  component: ClientEditRoute,
})
