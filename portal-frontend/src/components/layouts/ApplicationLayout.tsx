import { useState } from 'react'
import { Link, Outlet, useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import axios from 'axios'

import { logout } from '../../domains/users/api'
import { currentUserQueryKey } from '../../domains/users/queries/current-user'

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
    <div className="application-shell">
      <header className="app-header">
        <Link className="brand" to="/dashboard">
          Portal
        </Link>
        <nav aria-label="Primary navigation">
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/clients">Clients</Link>
        </nav>
        <button
          className="sign-out"
          type="button"
          onClick={() => void handleLogout()}
          disabled={isLoggingOut}
        >
          {isLoggingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </header>
      {logoutError && <p role="alert">{logoutError}</p>}
      <Outlet />
    </div>
  )
}
