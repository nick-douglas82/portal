import { createFileRoute } from '@tanstack/react-router'

import { LoginView } from '../domains/users/components/LoginView'

export const Route = createFileRoute('/login')({
  component: LoginView,
})
