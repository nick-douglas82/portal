import { useState } from 'react'

import type {
  ClientResource,
  StoreClientRequest,
  UpdateClientRequest,
} from '../../../api/generated'
import { Button } from '../../../components/ui/Button'
import { Textarea } from '../../../components/ui/textarea'
import { Input } from '../../../components/ui/Input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../../components/ui/Select'
import { Alert, AlertDescription } from '../../../components/ui/Alert'

type ClientFormProps = {
  client?: ClientResource
  onSubmit: (input: StoreClientRequest | UpdateClientRequest) => Promise<void>
  submitLabel: string
  error?: string
  fieldErrors?: Record<string, string[]>
}

export function ClientForm({
  client,
  onSubmit,
  submitLabel,
  error,
  fieldErrors = {},
}: ClientFormProps) {
  const [values, setValues] = useState({
    type: (client?.type === 'individual' ? 'individual' : 'company') as
      'company' | 'individual',
    name: client?.name ?? '',
    email: client?.email ?? '',
    phone: client?.phone ?? '',
    website: client?.website ?? '',
    notes: client?.notes ?? '',
  })
  const [validationError, setValidationError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const update = (field: keyof typeof values, value: string) =>
    setValues((current) => ({ ...current, [field]: value }))

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!values.name.trim()) {
      setValidationError('Name is required.')
      return
    }
    if (values.email && !/^\S+@\S+\.\S+$/.test(values.email)) {
      setValidationError('Enter a valid email address.')
      return
    }
    if (values.website) {
      try {
        new URL(values.website)
      } catch {
        setValidationError('Enter a valid website URL.')
        return
      }
    }
    setValidationError('')
    setIsSubmitting(true)
    try {
      await onSubmit({
        ...values,
        name: values.name.trim(),
        email: values.email || null,
        phone: values.phone || null,
        website: values.website || null,
        notes: values.notes || null,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form
      className="grid gap-4"
      onSubmit={(event) => void submit(event)}
      noValidate
    >
      {(validationError || error) && (
        <Alert variant="destructive">
          <AlertDescription>{validationError || error}</AlertDescription>
        </Alert>
      )}
      <label className="grid gap-2 text-sm font-medium">
        Client type
        <Select
          value={values.type}
          onValueChange={(value) => update('type', value)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="company">Company</SelectItem>
            <SelectItem value="individual">Individual</SelectItem>
          </SelectContent>
        </Select>
      </label>
      <label className="grid gap-2 text-sm font-medium">
        Name
        <Input
          required
          aria-invalid={
            Boolean(validationError && !values.name.trim()) ||
            Boolean(fieldErrors.name?.length)
          }
          aria-describedby={
            fieldErrors.name?.length ? 'client-name-error' : undefined
          }
          value={values.name}
          onChange={(event) => update('name', event.target.value)}
        />
        {fieldErrors.name?.map((message) => (
          <span
            className="text-sm text-destructive"
            id="client-name-error"
            key={message}
          >
            {message}
          </span>
        ))}
      </label>
      <label className="grid gap-2 text-sm font-medium">
        Email
        <Input
          type="email"
          aria-invalid={Boolean(fieldErrors.email?.length)}
          aria-describedby={
            fieldErrors.email?.length ? 'client-email-error' : undefined
          }
          value={values.email}
          onChange={(event) => update('email', event.target.value)}
        />
        {fieldErrors.email?.map((message) => (
          <span
            className="text-sm text-destructive"
            id="client-email-error"
            key={message}
          >
            {message}
          </span>
        ))}
      </label>
      <label className="grid gap-2 text-sm font-medium">
        Phone
        <Input
          value={values.phone}
          onChange={(event) => update('phone', event.target.value)}
        />
      </label>
      <label className="grid gap-2 text-sm font-medium">
        Website
        <Input
          type="url"
          aria-invalid={Boolean(fieldErrors.website?.length)}
          aria-describedby={
            fieldErrors.website?.length ? 'client-website-error' : undefined
          }
          value={values.website}
          onChange={(event) => update('website', event.target.value)}
        />
        {fieldErrors.website?.map((message) => (
          <span
            className="text-sm text-destructive"
            id="client-website-error"
            key={message}
          >
            {message}
          </span>
        ))}
      </label>
      <label className="grid gap-2 text-sm font-medium">
        Notes
        <Textarea
          rows={5}
          value={values.notes}
          onChange={(event) => update('notes', event.target.value)}
        />
      </label>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Saving…' : submitLabel}
      </Button>
    </form>
  )
}
