import { useState, type FormEvent } from 'react'
import { useNavigate } from '@tanstack/react-router'
import axios from 'axios'

import { useLoginMutation } from '../mutations/login'

type ValidationErrorResponse = {
  message?: string
  errors?: Record<string, string[]>
}

export function LoginView() {
  const navigate = useNavigate()
  const loginMutation = useLoginMutation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage(null)

    try {
      await loginMutation.mutateAsync({ email, password, remember })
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
        <button type="submit" disabled={loginMutation.isPending}>
          {loginMutation.isPending ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  )
}
