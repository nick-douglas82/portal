import { createFileRoute } from '@tanstack/react-router'

import { ClientDetailView } from '../../../domains/clients/views/ClientDetailView'

function ClientDetailRoute() {
  return <ClientDetailView clientId={Number(Route.useParams().clientId)} />
}

export const Route = createFileRoute(
  '/_authenticated/_application/clients/$clientId',
)({
  component: ClientDetailRoute,
})
