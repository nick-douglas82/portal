import { api } from '../../api/http'

export type LoginCredentials = {
  email: string
  password: string
  remember: boolean
}

export async function login(credentials: LoginCredentials): Promise<void> {
  await api.get('/sanctum/csrf-cookie')
  await api.post('/login', credentials)
}

export function logout(): Promise<void> {
  return api.post('/logout').then(() => undefined)
}
