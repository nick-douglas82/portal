import { useState } from 'react'

import type {
  ClientResource,
  StoreClientRequest,
  UpdateClientRequest,
} from '../../../api/generated'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'
import { Select } from '../../../components/ui/Select'
import { Alert } from '../../../components/ui/Alert'

type ClientFormProps = {
  client?: ClientResource
  onSubmit: (input: StoreClientRequest | UpdateClientRequest) => Promise<void>
  submitLabel: string
  error?: string
}

export function ClientForm({
  client,
  onSubmit,
  submitLabel,
  error,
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
      className="form-stack"
      onSubmit={(event) => void submit(event)}
      noValidate
    >
      {(validationError || error) && <Alert>{validationError || error}</Alert>}
      <label>
        Client type
        <Select
          value={values.type}
          onChange={(event) => update('type', event.target.value)}
        >
          <option value="company">Company</option>
          <option value="individual">Individual</option>
        </Select>
      </label>
      <label>
        Name
        <Input
          required
          value={values.name}
          onChange={(event) => update('name', event.target.value)}
        />
      </label>
      <label>
        Email
        <Input
          type="email"
          value={values.email}
          onChange={(event) => update('email', event.target.value)}
        />
      </label>
      <label>
        Phone
        <Input
          value={values.phone}
          onChange={(event) => update('phone', event.target.value)}
        />
      </label>
      <label>
        Website
        <Input
          type="url"
          value={values.website}
          onChange={(event) => update('website', event.target.value)}
        />
      </label>
      <label>
        Notes
        <textarea
          className="input textarea"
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
