import { useState } from 'react'

import type {
  ClientContactResource,
  StoreClientContactRequest,
} from '../../../api/generated'
import { Alert, AlertDescription } from '../../../components/ui/Alert'
import { Button } from '../../../components/ui/Button'
import { Input } from '../../../components/ui/Input'

export function ContactForm({
  contact,
  onSubmit,
  onCancel,
  error,
}: {
  contact?: ClientContactResource
  onSubmit: (input: StoreClientContactRequest) => Promise<void>
  onCancel: () => void
  error?: string
}) {
  const [values, setValues] = useState({
    name: contact?.name ?? '',
    email: contact?.email ?? '',
    phone: contact?.phone ?? '',
    job_title: contact?.job_title ?? '',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const update = (field: keyof typeof values, value: string) =>
    setValues((current) => ({ ...current, [field]: value }))
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!values.name.trim()) return
    setIsSubmitting(true)
    try {
      await onSubmit({
        ...values,
        name: values.name.trim(),
        email: values.email || null,
        phone: values.phone || null,
        job_title: values.job_title || null,
      })
    } finally {
      setIsSubmitting(false)
    }
  }
  return (
    <form className="grid gap-4" onSubmit={(event) => void submit(event)}>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <label className="grid gap-2 text-sm font-medium">
        Name
        <Input
          required
          value={values.name}
          onChange={(event) => update('name', event.target.value)}
        />
      </label>
      <label className="grid gap-2 text-sm font-medium">
        Job title
        <Input
          value={values.job_title}
          onChange={(event) => update('job_title', event.target.value)}
        />
      </label>
      <label className="grid gap-2 text-sm font-medium">
        Email
        <Input
          type="email"
          value={values.email}
          onChange={(event) => update('email', event.target.value)}
        />
      </label>
      <label className="grid gap-2 text-sm font-medium">
        Phone
        <Input
          value={values.phone}
          onChange={(event) => update('phone', event.target.value)}
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving…' : 'Save contact'}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  )
}
