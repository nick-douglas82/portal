import { createFileRoute } from '@tanstack/react-router'

import { ClientListView } from '../../../domains/clients/components/ClientListView'

export const Route = createFileRoute('/_authenticated/_application/clients/')({
  component: ClientListView,
})
