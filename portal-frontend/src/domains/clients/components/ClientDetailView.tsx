import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'

import { Alert } from '../../../components/ui/Alert'
import { Button } from '../../../components/ui/Button'
import { Card, CardContent, CardHeader } from '../../../components/ui/Card'
import {
  useArchiveClientMutation,
  useDeleteContactMutation,
  useCreateContactMutation,
  useRestoreClientMutation,
  useUpdateContactMutation,
} from '../mutations'
import { useClientQuery, useContactsQuery } from '../queries'
import { ContactForm } from './ContactForm'

export function ClientDetailView({ clientId }: { clientId: number }) {
  const navigate = useNavigate()
  const client = useClientQuery(clientId)
  const archived = Boolean(client.data?.archived_at)
  const contacts = useContactsQuery(clientId, client.isSuccess && !archived)
  const archive = useArchiveClientMutation(clientId)
  const restore = useRestoreClientMutation(clientId)
  const [editingContact, setEditingContact] = useState<number | 'new' | null>(
    null,
  )
  const deleteContact = useDeleteContactMutation(clientId)
  const createContact = useCreateContactMutation(clientId)
  if (client.isLoading)
    return (
      <main className="page-shell">
        <p className="state">Loading client…</p>
      </main>
    )
  if (client.isError || !client.data)
    return (
      <main className="page-shell">
        <Alert>
          Unable to load this client.
          <Button variant="secondary" onClick={() => void client.refetch()}>
            Retry
          </Button>
        </Alert>
      </main>
    )
  const current = client.data
  return (
    <main className="page-shell">
      <Link className="back-link" to="/clients">
        ← All clients
      </Link>
      <div className="page-heading">
        <div>
          <p className="eyebrow">{current.type}</p>
          <h1>{current.name}</h1>
        </div>
        <div className="button-row">
          {!archived && (
            <>
              <Button
                variant="secondary"
                onClick={() =>
                  void navigate({
                    to: '/clients/$clientId/edit',
                    params: { clientId: String(clientId) },
                  })
                }
              >
                Edit client
              </Button>
              <Button
                variant="ghost"
                disabled={archive.isPending}
                onClick={() => archive.mutate()}
              >
                Archive
              </Button>
            </>
          )}
          {archived && (
            <Button
              variant="secondary"
              disabled={restore.isPending}
              onClick={() => restore.mutate()}
            >
              Restore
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
      <div className="detail-grid">
        <Card>
          <CardHeader>
            <h2>Details</h2>
          </CardHeader>
          <CardContent>
            <dl className="details">
              <dt>Email</dt>
              <dd>{current.email || '—'}</dd>
              <dt>Phone</dt>
              <dd>{current.phone || '—'}</dd>
              <dt>Website</dt>
              <dd>{current.website || '—'}</dd>
              <dt>Notes</dt>
              <dd>{current.notes || '—'}</dd>
            </dl>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <div className="section-heading">
              <h2>Contacts</h2>
              {!archived && editingContact === null && (
                <Button onClick={() => setEditingContact('new')}>
                  Add contact
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {!archived && contacts.isLoading && (
              <p className="state">Loading contacts…</p>
            )}
            {!archived && contacts.isError && (
              <Alert>
                Unable to load contacts.
                <Button
                  variant="secondary"
                  onClick={() => void contacts.refetch()}
                >
                  Retry
                </Button>
              </Alert>
            )}
            {!archived && editingContact === 'new' && (
              <ContactForm
                onCancel={() => setEditingContact(null)}
                onSubmit={async (input) => {
                  await createContact.mutateAsync(input)
                  setEditingContact(null)
                }}
                error={
                  createContact.isError ? 'Unable to save contact.' : undefined
                }
              />
            )}
            {!archived &&
              editingContact !== 'new' &&
              contacts.data?.data.length === 0 && <p>No contacts yet.</p>}
            {!archived && editingContact !== 'new' && (
              <div className="contact-list">
                {contacts.data?.data.map((contact) =>
                  editingContact === contact.id ? (
                    <ContactEditor
                      key={contact.id}
                      clientId={clientId}
                      contact={contact}
                      onDone={() => setEditingContact(null)}
                    />
                  ) : (
                    <div className="contact-row" key={contact.id}>
                      <div>
                        <strong>{contact.name}</strong>
                        <p>
                          {contact.job_title || 'Contact'}
                          {contact.email && ` · ${contact.email}`}
                        </p>
                      </div>
                      <div className="button-row">
                        <Button
                          variant="ghost"
                          onClick={() => setEditingContact(contact.id)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="danger"
                          disabled={deleteContact.isPending}
                          onClick={() => {
                            if (window.confirm(`Delete ${contact.name}?`))
                              deleteContact.mutate(contact.id)
                          }}
                        >
                          Delete
                        </Button>
                      </div>
                    </div>
                  ),
                )}
              </div>
            )}
            {archived && (
              <p>This client is archived. Restore it to manage contacts.</p>
            )}
            {deleteContact.isError && (
              <Alert>Unable to delete the contact. Please try again.</Alert>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  )
}

function ContactEditor({
  clientId,
  contact,
  onDone,
}: {
  clientId: number
  contact: import('../../../api/generated').ClientContactResource
  onDone: () => void
}) {
  const mutation = useUpdateContactMutation(clientId, contact.id)
  return (
    <ContactForm
      contact={contact}
      onCancel={onDone}
      onSubmit={async (input) => {
        await mutation.mutateAsync(input)
        onDone()
      }}
      error={mutation.isError ? 'Unable to update contact.' : undefined}
    />
  )
}
