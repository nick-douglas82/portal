import axios from 'axios'

import type { UserCurrentResponses, UserResource } from '../../../api/generated'
import { api } from '../../../api/http'

export const currentUserQueryKey = ['current-user'] as const

type CurrentUserResponse = UserCurrentResponses[200]

export const currentUserQuery = {
  queryKey: currentUserQueryKey,
  queryFn: async (): Promise<UserResource | null> => {
    try {
      const response = await api.get<CurrentUserResponse>('/api/user')

      return response.data.data
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        return null
      }

      throw error
    }
  },
  retry: false,
  staleTime: 5 * 60 * 1000,
}
