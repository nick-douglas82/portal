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
  filters: Record<string, string>,
  sort: ClientSort,
) => ['clients', status, search, page, pageSize, filters, sort] as const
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
  filters: Record<string, string>,
  sort: ClientSort,
  enabled = true,
) {
  return useQuery({
    queryKey: clientsQueryKey(status, search, page, pageSize, filters, sort),
    queryFn: () =>
      listClients({ status, search, page, pageSize, filters, sort }),
    enabled,
  })
}

export function useClientMetadataQuery() {
  return useQuery({
    queryKey: clientMetadataQueryKey,
    queryFn: getClientMetadata,
    retry: false,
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
