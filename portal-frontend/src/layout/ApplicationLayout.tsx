import { useState } from 'react'
import { Outlet } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import axios from 'axios'

import { currentUserQueryKey, logout } from '../auth'

export function ApplicationLayout() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState<string | null>(null)

  async function handleLogout(): Promise<void> {
    setLogoutError(null)
    setIsLoggingOut(true)

    try {
      await logout()
      queryClient.removeQueries({ queryKey: currentUserQueryKey })
      await navigate({ to: '/login' })
    } catch (error) {
      if (
        axios.isAxiosError(error) &&
        (error.response?.status === 401 || error.response?.status === 419)
      ) {
        queryClient.removeQueries({ queryKey: currentUserQueryKey })
        await navigate({ to: '/login' })
      } else {
        setLogoutError('Unable to sign out right now. Please try again.')
      }
    } finally {
      setIsLoggingOut(false)
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => void handleLogout()}
        disabled={isLoggingOut}
      >
        {isLoggingOut ? 'Signing out…' : 'Sign out'}
      </button>
      {logoutError && <p role="alert">{logoutError}</p>}
      <Outlet />
    </>
  )
}
