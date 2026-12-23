import { createFileRoute } from '@tanstack/react-router'

import { LoginView } from '../../domains/users/views/LoginView'

export const Route = createFileRoute('/_auth/login')({
  component: LoginView,
})
