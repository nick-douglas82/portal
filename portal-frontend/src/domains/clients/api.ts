import type {
  ClientContactResource,
  ClientResource,
  ClientsContactsIndexResponses,
  ClientsIndexResponses,
  ClientsMetadataResponse,
  StoreClientContactRequest,
  StoreClientRequest,
  UpdateClientContactRequest,
  UpdateClientRequest,
} from '../../api/generated'
import { api } from '../../api/http'

export type ClientStatus = 'active' | 'archived' | 'all'
export type ClientSort =
  | 'name'
  | '-name'
  | 'type'
  | '-type'
  | 'email'
  | '-email'
  | 'created_at'
  | '-created_at'
export type ClientPage = ClientsIndexResponses[200]
export type ContactPage = ClientsContactsIndexResponses[200]
export type ClientMetadata = ClientsMetadataResponse

export async function listClients(params: {
  status: ClientStatus
  search: string
  page: number
  pageSize: number
  filters: Record<string, string>
  sort: ClientSort
}): Promise<ClientPage> {
  const response = await api.get<ClientPage>('/api/clients', {
    params: {
      status: params.status,
      search: params.search || undefined,
      page: params.page,
      per_page: params.pageSize,
      sort: params.sort,
      ...Object.fromEntries(
        Object.entries(params.filters).map(([key, value]) => [
          key,
          value || undefined,
        ]),
      ),
    },
  })
  return response.data
}

export async function getClientMetadata(): Promise<ClientMetadata> {
  const response = await api.get<ClientMetadata>('/api/clients/metadata')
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
  const response = await api.put<{ data: ClientResource }>(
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
  const response = await api.put<{ data: ClientContactResource }>(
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
