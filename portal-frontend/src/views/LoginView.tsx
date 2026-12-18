import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import axios from 'axios'

import { currentUserQueryKey, currentUserQueryOptions, login } from '../auth'

type ValidationErrorResponse = {
  message?: string
  errors?: Record<string, string[]>
}

export function LoginView() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage(null)
    setIsSubmitting(true)

    try {
      await login({ email, password, remember })
      await queryClient.invalidateQueries({ queryKey: currentUserQueryKey })
      await queryClient.fetchQuery(currentUserQueryOptions())
      await navigate({ to: '/dashboard' })
    } catch (error) {
      if (axios.isAxiosError<ValidationErrorResponse>(error)) {
        const validationErrors = error.response?.data.errors
        const firstValidationError = validationErrors
          ? Object.values(validationErrors).flat()[0]
          : undefined

        setErrorMessage(
          firstValidationError ??
            error.response?.data.message ??
            'Unable to sign in with those credentials.',
        )
      } else {
        setErrorMessage('Unable to sign in right now. Please try again.')
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main>
      <h1>Sign in</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoComplete="email"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            autoComplete="current-password"
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={remember}
            onChange={(event) => setRemember(event.target.checked)}
          />
          Remember me
        </label>
        {errorMessage && <p role="alert">{errorMessage}</p>}
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  )
}
