import { useNavigate } from '@tanstack/react-router'

import { Button } from '../../../components/ui/Button'
import { ClientsDataTable } from '../components/ClientsDataTable'

export function ClientsView() {
  const navigate = useNavigate()

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <Button
          onClick={() => void navigate({ to: '/clients/new', search: {} })}
        >
          Add client
        </Button>
      </div>
      <ClientsDataTable />
    </>
  )
}
