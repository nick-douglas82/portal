import { useNavigate } from '@tanstack/react-router'
import axios from 'axios'

import type {
  StoreClientRequest,
  UpdateClientRequest,
} from '../../../api/generated'
import { ClientForm } from './ClientForm'
import { useCreateClientMutation, useUpdateClientMutation } from '../mutations'
import { useClientQuery } from '../queries'
import { Alert, AlertDescription } from '../../../components/ui/Alert'
import { Button } from '../../../components/ui/Button'

export function NewClientView() {
  const navigate = useNavigate()
  const mutation = useCreateClientMutation()
  return (
    <main className="mx-auto w-full max-w-2xl space-y-4 p-6">
      <ClientForm
        submitLabel="Create client"
        onSubmit={async (input) => {
          await mutation.mutateAsync(input as StoreClientRequest)
          await navigate({ to: '/clients', search: {} })
        }}
        error={mutation.isError ? getApiError(mutation.error) : undefined}
        fieldErrors={getApiFieldErrors(mutation.error)}
      />
    </main>
  )
}

export function EditClientView({ clientId }: { clientId: number }) {
  const navigate = useNavigate()
  const query = useClientQuery(clientId)
  const mutation = useUpdateClientMutation(clientId)
  if (query.isLoading)
    return (
      <main className="mx-auto w-full max-w-7xl space-y-4 p-6">
        <p className="py-4 text-muted-foreground">Loading client…</p>
      </main>
    )
  if (query.isError || !query.data)
    return (
      <main className="mx-auto w-full max-w-7xl space-y-4 p-6">
        <Alert variant="destructive">
          <AlertDescription>
            Unable to load this client.
            <Button variant="secondary" onClick={() => void query.refetch()}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      </main>
    )
  return (
    <main className="mx-auto w-full max-w-2xl space-y-4 p-6">
      <ClientForm
        client={query.data}
        submitLabel="Save changes"
        onSubmit={async (input) => {
          await mutation.mutateAsync(input as UpdateClientRequest)
          await navigate({
            to: '/clients/$clientId',
            params: { clientId: String(clientId) },
          })
        }}
        error={mutation.isError ? getApiError(mutation.error) : undefined}
        fieldErrors={getApiFieldErrors(mutation.error)}
      />
    </main>
  )
}

function getApiError(error: unknown): string {
  if (axios.isAxiosError(error) && error.response?.status === 422)
    return 'Please correct the highlighted fields and try again.'
  return 'Something went wrong. Please try again.'
}

function getApiFieldErrors(error: unknown): Record<string, string[]> {
  if (
    axios.isAxiosError(error) &&
    error.response?.status === 422 &&
    typeof error.response.data === 'object' &&
    error.response.data !== null &&
    'errors' in error.response.data
  ) {
    return error.response.data.errors as Record<string, string[]>
  }

  return {}
}
