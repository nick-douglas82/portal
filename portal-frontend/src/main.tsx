import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from '@tanstack/react-router'
import './index.css'
import { currentUserQueryKey } from './auth'
import { setupAuthInterceptors } from './api/http'
import { queryClient, router } from './router'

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
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
)
