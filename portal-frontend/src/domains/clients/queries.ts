import { useQuery } from '@tanstack/react-query'

import {
  getClient,
  getClientMetadata,
  listClients,
  listContacts,
  type ClientSort,
  type ClientStatus,
} from './api'

export const clientsQueryKey = (
  status: ClientStatus,
  search: string,
  page: number,
  pageSize: number,
  type: string,
  sort: ClientSort,
) => ['clients', status, search, page, pageSize, type, sort] as const
export const clientMetadataQueryKey = ['client-metadata'] as const
export const clientQueryKey = (clientId: number) =>
  ['client', clientId] as const
export const contactsQueryKey = (clientId: number) =>
  ['client-contacts', clientId] as const

export function useClientsQuery(
  status: ClientStatus,
  search: string,
  page: number,
  pageSize: number,
  type: string,
  sort: ClientSort,
) {
  return useQuery({
    queryKey: clientsQueryKey(status, search, page, pageSize, type, sort),
    queryFn: () => listClients({ status, search, page, pageSize, type, sort }),
  })
}

export function useClientMetadataQuery() {
  return useQuery({
    queryKey: clientMetadataQueryKey,
    queryFn: getClientMetadata,
  })
}

export function useClientQuery(clientId: number) {
  return useQuery({
    queryKey: clientQueryKey(clientId),
    queryFn: () => getClient(clientId),
  })
}

export function useContactsQuery(clientId: number, enabled = true) {
  return useQuery({
    queryKey: contactsQueryKey(clientId),
    queryFn: () => listContacts(clientId),
    enabled,
  })
}
