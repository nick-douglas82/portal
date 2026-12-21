import { useQuery } from '@tanstack/react-query'

import { getClient, listClients, listContacts, type ClientStatus } from './api'

export const clientsQueryKey = (
  status: ClientStatus,
  search: string,
  page: number,
) => ['clients', status, search, page] as const
export const clientQueryKey = (clientId: number) =>
  ['client', clientId] as const
export const contactsQueryKey = (clientId: number) =>
  ['client-contacts', clientId] as const

export function useClientsQuery(
  status: ClientStatus,
  search: string,
  page: number,
) {
  return useQuery({
    queryKey: clientsQueryKey(status, search, page),
    queryFn: () => listClients({ status, search, page }),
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
