import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from '@tanstack/react-router'
import './index.css'
import { setupAuthInterceptors } from './api/http'
import { currentUserQueryKey } from './domains/users/queries/current-user'
import { QueryProvider } from './providers/QueryProvider'
import { queryClient } from './providers/query-client'
import { router } from './router'

setupAuthInterceptors(
  () => {
    queryClient.removeQueries({ queryKey: currentUserQueryKey })
  },
  () => {
    void router.navigate({ to: '/login' })
  },
)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryProvider>
      <RouterProvider router={router} />
    </QueryProvider>
  </StrictMode>,
)
