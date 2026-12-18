import axios from 'axios'

export const API_ORIGIN =
  import.meta.env.VITE_API_ORIGIN ?? 'http://api.portal.localhost:8080'
export const API_BASE_URL = `${API_ORIGIN}/api`

export const api = axios.create({
  baseURL: API_ORIGIN,
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    Accept: 'application/json',
  },
})

export function setupAuthInterceptors(
  clearAuthState: () => void,
  redirectToLogin: () => void,
): void {
  const handleSessionExpiry = (error: unknown): Promise<never> => {
    if (
      axios.isAxiosError(error) &&
      (error.response?.status === 401 || error.response?.status === 419)
    ) {
      clearAuthState()
      redirectToLogin()
    }

    return Promise.reject(error)
  }

  api.interceptors.response.use(undefined, handleSessionExpiry)
}
