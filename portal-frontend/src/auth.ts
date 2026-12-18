import { queryOptions } from '@tanstack/react-query'
import axios from 'axios'

import type { UserCurrentResponses, UserResource } from './api/generated'
import { api } from './api/http'

export const currentUserQueryKey = ['current-user'] as const

export type LoginCredentials = {
  email: string
  password: string
  remember: boolean
}

type CurrentUserResponse = UserCurrentResponses[200]

export function currentUserQueryOptions() {
  return queryOptions({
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
  })
}

export async function login(credentials: LoginCredentials): Promise<void> {
  await api.get('/sanctum/csrf-cookie')
  await api.post('/login', credentials)
}

export function logout(): Promise<void> {
  return api.post('/logout').then(() => undefined)
}
