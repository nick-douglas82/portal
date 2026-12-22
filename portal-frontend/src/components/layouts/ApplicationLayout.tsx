import { useState } from 'react'
import { Outlet, useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import axios from 'axios'

import { Alert, AlertDescription } from '../ui/Alert'
import { ApplicationSidebar } from '../ApplicationSidebar'
import { logout } from '../../domains/users/api'
import { currentUserQueryKey } from '../../domains/users/queries/current-user'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '../ui/sidebar'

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
    <SidebarProvider>
      <ApplicationSidebar
        isLoggingOut={isLoggingOut}
        onLogout={() => void handleLogout()}
      />
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
          <SidebarTrigger aria-label="Toggle navigation" />
          <span className="text-sm font-medium text-muted-foreground md:hidden">
            Portal
          </span>
        </header>
        {logoutError && (
          <Alert variant="destructive">
            <AlertDescription>{logoutError}</AlertDescription>
          </Alert>
        )}
        <Outlet />
      </SidebarInset>
    </SidebarProvider>
  )
}
