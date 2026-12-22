import { useState, type FormEvent } from 'react'
import { useNavigate } from '@tanstack/react-router'
import axios from 'axios'

import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Checkbox } from '../../../components/ui/checkbox'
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
    <main className="mx-auto max-w-sm space-y-4 p-6">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <form className="grid gap-4" onSubmit={handleSubmit}>
        <label className="grid gap-2 text-sm font-medium">
          Email
          <Input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoComplete="email"
          />
        </label>
        <label className="grid gap-2 text-sm font-medium">
          Password
          <Input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            autoComplete="current-password"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={remember}
            onCheckedChange={(checked) => setRemember(checked === true)}
          />
          Remember me
        </label>
        {errorMessage && <p role="alert">{errorMessage}</p>}
        <Button type="submit" disabled={loginMutation.isPending}>
          {loginMutation.isPending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </main>
  )
}
