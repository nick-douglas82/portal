import { useState } from 'react'
import {
  Link,
  Outlet,
  useNavigate,
  useRouterState,
} from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import axios from 'axios'

import { cn } from '../lib/utils'
import { Alert, AlertDescription } from '../components/ui/Alert'
import { ApplicationSidebar } from './ApplicationSidebar'
import { logout } from '../domains/users/api'
import { currentUserQueryKey } from '../domains/users/queries/current-user'
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '../components/ui/sidebar'

type Breadcrumb = {
  label: string
  to?: '/dashboard' | '/clients'
}

type PageHeader = {
  title: string
  description: string
  breadcrumbs: Breadcrumb[]
  contentWidth?: 'narrow'
}

function getPageHeader(pathname: string): PageHeader {
  if (pathname === '/dashboard') {
    return {
      title: 'Dashboard',
      description: 'Overview of your Portal workspace.',
      breadcrumbs: [{ label: 'Dashboard' }],
    }
  }

  if (pathname === '/clients') {
    return {
      title: 'Clients',
      description: 'Manage your client records.',
      breadcrumbs: [
        { label: 'Dashboard', to: '/dashboard' },
        { label: 'Clients' },
      ],
    }
  }

  if (pathname === '/clients/new') {
    return {
      title: 'Add client',
      contentWidth: 'narrow',
      description: 'Create a new client record.',
      breadcrumbs: [
        { label: 'Dashboard', to: '/dashboard' },
        { label: 'Clients', to: '/clients' },
        { label: 'Add client' },
      ],
    }
  }

  if (/^\/clients\/[^/]+\/edit$/.test(pathname)) {
    return {
      title: 'Edit client',
      contentWidth: 'narrow',
      description: 'Update the client record.',
      breadcrumbs: [
        { label: 'Dashboard', to: '/dashboard' },
        { label: 'Clients', to: '/clients' },
        { label: 'Edit client' },
      ],
    }
  }

  if (/^\/clients\/[^/]+$/.test(pathname)) {
    return {
      title: 'Client details',
      description: 'View client information and contacts.',
      breadcrumbs: [
        { label: 'Dashboard', to: '/dashboard' },
        { label: 'Clients', to: '/clients' },
        { label: 'Client details' },
      ],
    }
  }

  return {
    title: 'Portal',
    description: 'Manage your workspace.',
    breadcrumbs: [{ label: 'Dashboard', to: '/dashboard' }],
  }
}

export function ApplicationLayout() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState<string | null>(null)
  const pageHeader = getPageHeader(pathname)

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
        <header className="sticky top-0 z-30 shrink-0 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="flex h-14 items-center gap-2 px-4">
            <SidebarTrigger aria-label="Toggle navigation" />
            <span className="text-sm font-medium text-muted-foreground md:hidden">
              Portal
            </span>
          </div>
          <div className="space-y-1 px-6 pb-4">
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                {pageHeader.breadcrumbs.map((breadcrumb, index) => (
                  <li
                    key={breadcrumb.label}
                    className="flex items-center gap-2"
                  >
                    {index > 0 && <span aria-hidden="true">/</span>}
                    {breadcrumb.to ? (
                      <Link
                        className="underline-offset-4 hover:underline"
                        to={breadcrumb.to}
                      >
                        {breadcrumb.label}
                      </Link>
                    ) : (
                      <span aria-current="page">{breadcrumb.label}</span>
                    )}
                  </li>
                ))}
              </ol>
            </nav>
            <h1 className="text-2xl font-semibold tracking-tight">
              {pageHeader.title}
            </h1>
            <p className="text-sm text-muted-foreground">
              {pageHeader.description}
            </p>
          </div>
        </header>
        <div
          className={cn(
            'mx-auto w-full min-w-0 space-y-4 p-6',
            pageHeader.contentWidth === 'narrow' ? 'max-w-2xl' : 'max-w-7xl',
          )}
        >
          {logoutError && (
            <Alert variant="destructive">
              <AlertDescription>{logoutError}</AlertDescription>
            </Alert>
          )}
          <Outlet />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
