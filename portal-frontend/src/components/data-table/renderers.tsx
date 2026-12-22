import type { ReactNode } from 'react'

export type StandardCellValue = string | number | boolean | null | undefined

export function renderText(value: StandardCellValue): ReactNode {
  return value == null || value === '' ? '—' : String(value)
}

export function renderNumber(value: StandardCellValue): ReactNode {
  return typeof value === 'number' ? value.toLocaleString() : renderText(value)
}

export function renderDate(value: StandardCellValue): ReactNode {
  if (!value) return '—'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
    new Date(String(value)),
  )
}

export function renderDatetime(value: StandardCellValue): ReactNode {
  if (!value) return '—'
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(String(value)))
}

export function renderCurrency(value: StandardCellValue): ReactNode {
  if (typeof value !== 'number') return renderText(value)
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: 'USD',
  }).format(value)
}

export function renderBoolean(value: StandardCellValue): ReactNode {
  return value ? 'Yes' : 'No'
}

export function renderBadge(value: StandardCellValue): ReactNode {
  return <span className="badge">{renderText(value)}</span>
}

export function renderLink(value: StandardCellValue): ReactNode {
  if (!value) return '—'
  return (
    <a href={`mailto:${String(value)}`} className="table-link">
      {String(value)}
    </a>
  )
}

export const standardCellRenderers = {
  text: renderText,
  number: renderNumber,
  date: renderDate,
  datetime: renderDatetime,
  currency: renderCurrency,
  boolean: renderBoolean,
  badge: renderBadge,
  link: renderLink,
} as const
