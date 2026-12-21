import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'

import { Alert } from '../../../components/ui/Alert'
import { Button } from '../../../components/ui/Button'
import { Card, CardContent } from '../../../components/ui/Card'
import { Input } from '../../../components/ui/Input'
import { Select } from '../../../components/ui/Select'
import {
  useArchiveClientMutation,
  useRestoreClientMutation,
} from '../mutations'
import { useClientsQuery } from '../queries'
import type { ClientStatus } from '../api'

export function ClientListView() {
  const navigate = useNavigate()
  const [status, setStatus] = useState<ClientStatus>('active')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const query = useClientsQuery(status, search, page)
  return (
    <main className="page-shell">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Workspace</p>
          <h1>Clients</h1>
        </div>
        <Button onClick={() => void navigate({ to: '/clients/new' })}>
          Add client
        </Button>
      </div>
      <Card>
        <CardContent>
          <div className="toolbar">
            <label className="search-label">
              Search clients
              <Input
                aria-label="Search clients"
                placeholder="Name, email, or contact"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setPage(1)
                }}
              />
            </label>
            <label>
              Show
              <Select
                aria-label="Client status"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value as ClientStatus)
                  setPage(1)
                }}
              >
                <option value="active">Active</option>
                <option value="archived">Archived</option>
                <option value="all">All clients</option>
              </Select>
            </label>
          </div>
        </CardContent>
      </Card>
      {query.isLoading && <p className="state">Loading clients…</p>}
      {query.isError && (
        <Alert>
          Unable to load clients. Please try again.
          <Button variant="secondary" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </Alert>
      )}
      {query.data?.data.length === 0 && (
        <Card>
          <CardContent>
            <div className="empty">
              <h2>No clients found</h2>
              <p>
                {search
                  ? 'Try a different search.'
                  : 'Add your first client to get started.'}
              </p>
              {!search && (
                <Button onClick={() => void navigate({ to: '/clients/new' })}>
                  Add client
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}
      <div className="client-list">
        {query.data?.data.map((client) => (
          <ClientListItem key={client.id} client={client} />
        ))}
      </div>
      {query.data && query.data.meta.last_page > 1 && (
        <nav className="pagination" aria-label="Client pages">
          <Button
            variant="secondary"
            disabled={page === 1}
            onClick={() => setPage((current) => current - 1)}
          >
            Previous
          </Button>
          <span>
            Page {page} of {query.data.meta.last_page}
          </span>
          <Button
            variant="secondary"
            disabled={page === query.data.meta.last_page}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </Button>
        </nav>
      )}
    </main>
  )
}

function ClientListItem({
  client,
}: {
  client: import('../../../api/generated').ClientResource
}) {
  const archive = useArchiveClientMutation(client.id)
  const restore = useRestoreClientMutation(client.id)
  const archived = Boolean(client.archived_at)
  return (
    <Card>
      <CardContent>
        <div className="client-row">
          <div>
            <Link
              className="client-name"
              to="/clients/$clientId"
              params={{ clientId: String(client.id) }}
            >
              {client.name}
            </Link>
            <p>
              {client.email || 'No email'} · {client.type}
            </p>
          </div>
          <div className="button-row">
            <span className={archived ? 'badge badge-muted' : 'badge'}>
              {archived ? 'Archived' : 'Active'}
            </span>
            {archived ? (
              <Button
                variant="secondary"
                disabled={restore.isPending}
                onClick={() => restore.mutate()}
              >
                Restore
              </Button>
            ) : (
              <Button
                variant="ghost"
                disabled={archive.isPending}
                onClick={() => archive.mutate()}
              >
                Archive
              </Button>
            )}
          </div>
        </div>
        {archive.isError && (
          <Alert>Unable to archive this client. Please try again.</Alert>
        )}
        {restore.isError && (
          <Alert>Unable to restore this client. Please try again.</Alert>
        )}
      </CardContent>
    </Card>
  )
}
