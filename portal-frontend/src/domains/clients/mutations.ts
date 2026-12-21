import { useMutation, useQueryClient } from '@tanstack/react-query'

import {
  archiveClient,
  createClient,
  createContact,
  deleteContact,
  restoreClient,
  updateClient,
  updateContact,
} from './api'
import { clientQueryKey, contactsQueryKey } from './queries'

export function useCreateClientMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createClient,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['clients'] }),
  })
}

export function useUpdateClientMutation(clientId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: Parameters<typeof updateClient>[1]) =>
      updateClient(clientId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: clientQueryKey(clientId) })
      void queryClient.invalidateQueries({ queryKey: ['clients'] })
    },
  })
}

export function useArchiveClientMutation(clientId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => archiveClient(clientId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['clients'] })
      void queryClient.invalidateQueries({ queryKey: clientQueryKey(clientId) })
      void queryClient.invalidateQueries({
        queryKey: contactsQueryKey(clientId),
      })
    },
  })
}

export function useRestoreClientMutation(clientId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => restoreClient(clientId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['clients'] })
      void queryClient.invalidateQueries({ queryKey: clientQueryKey(clientId) })
      void queryClient.invalidateQueries({
        queryKey: contactsQueryKey(clientId),
      })
    },
  })
}

export function useCreateContactMutation(clientId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: Parameters<typeof createContact>[1]) =>
      createContact(clientId, input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: contactsQueryKey(clientId) }),
  })
}

export function useUpdateContactMutation(clientId: number, contactId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: Parameters<typeof updateContact>[2]) =>
      updateContact(clientId, contactId, input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: contactsQueryKey(clientId) }),
  })
}

export function useDeleteContactMutation(clientId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (contactId: number) => deleteContact(clientId, contactId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: contactsQueryKey(clientId) }),
  })
}
