import { useMutation, useQueryClient } from '@tanstack/react-query'

import { login, type LoginCredentials } from '../api'
import { currentUserQuery, currentUserQueryKey } from '../queries/current-user'

export function useLoginMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (credentials: LoginCredentials) => login(credentials),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: currentUserQueryKey })
      await queryClient.fetchQuery(currentUserQuery)
    },
  })
}
