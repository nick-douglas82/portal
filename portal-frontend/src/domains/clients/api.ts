import type {
  ClientContactResource,
  ClientResource,
  ClientsContactsIndexResponses,
  ClientsIndexResponses,
  StoreClientContactRequest,
  StoreClientRequest,
  UpdateClientContactRequest,
  UpdateClientRequest,
} from '../../api/generated'
import { api } from '../../api/http'

export type ClientStatus = 'active' | 'archived' | 'all'
export type ClientPage = ClientsIndexResponses[200]
export type ContactPage = ClientsContactsIndexResponses[200]

export async function listClients(params: {
  status: ClientStatus
  search: string
  page: number
}): Promise<ClientPage> {
  const response = await api.get<ClientPage>('/api/clients', {
    params: {
      status: params.status,
      search: params.search || undefined,
      page: params.page,
      per_page: 10,
    },
  })
  return response.data
}

export async function getClient(clientId: number): Promise<ClientResource> {
  const response = await api.get<{ data: ClientResource }>(
    `/api/clients/${clientId}`,
  )
  return response.data.data
}

export async function createClient(
  input: StoreClientRequest,
): Promise<ClientResource> {
  const response = await api.post<{ data: ClientResource }>(
    '/api/clients',
    input,
  )
  return response.data.data
}

export async function updateClient(
  clientId: number,
  input: UpdateClientRequest,
): Promise<ClientResource> {
  const response = await api.patch<{ data: ClientResource }>(
    `/api/clients/${clientId}`,
    input,
  )
  return response.data.data
}

export async function archiveClient(clientId: number): Promise<void> {
  await api.delete(`/api/clients/${clientId}`)
}

export async function restoreClient(clientId: number): Promise<ClientResource> {
  const response = await api.post<{ data: ClientResource }>(
    `/api/clients/${clientId}/restore`,
  )
  return response.data.data
}

export async function listContacts(clientId: number): Promise<ContactPage> {
  const response = await api.get<ContactPage>(
    `/api/clients/${clientId}/contacts`,
  )
  return response.data
}

export async function createContact(
  clientId: number,
  input: StoreClientContactRequest,
): Promise<ClientContactResource> {
  const response = await api.post<{ data: ClientContactResource }>(
    `/api/clients/${clientId}/contacts`,
    input,
  )
  return response.data.data
}

export async function updateContact(
  clientId: number,
  contactId: number,
  input: UpdateClientContactRequest,
): Promise<ClientContactResource> {
  const response = await api.patch<{ data: ClientContactResource }>(
    `/api/clients/${clientId}/contacts/${contactId}`,
    input,
  )
  return response.data.data
}

export async function deleteContact(
  clientId: number,
  contactId: number,
): Promise<void> {
  await api.delete(`/api/clients/${clientId}/contacts/${contactId}`)
}
