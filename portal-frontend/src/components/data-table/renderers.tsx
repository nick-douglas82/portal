import type { ReactNode } from 'react'
import { Badge } from '../ui/badge'

export type StandardCellValue = string | number | boolean | null | undefined
export type LinkType = 'email' | 'web'
export type RendererOptions = {
  locale?: string
  currency?: string
  linkType?: LinkType
}

const defaultLocale = 'en-GB'

export function renderText(value: StandardCellValue): ReactNode {
  return value == null || value === '' ? '—' : String(value)
}

export function renderNumber(
  value: StandardCellValue,
  options: RendererOptions = {},
): ReactNode {
  return typeof value === 'number'
    ? new Intl.NumberFormat(options.locale ?? defaultLocale).format(value)
    : renderText(value)
}

function parseDate(value: StandardCellValue): Date | null {
  if (!value) return null
  const date = new Date(String(value))
  return Number.isNaN(date.getTime()) ? null : date
}

export function renderDate(
  value: StandardCellValue,
  options: RendererOptions = {},
): ReactNode {
  const date = parseDate(value)
  return date
    ? new Intl.DateTimeFormat(options.locale ?? defaultLocale, {
        dateStyle: 'medium',
      }).format(date)
    : renderText(value)
}

export function renderDatetime(
  value: StandardCellValue,
  options: RendererOptions = {},
): ReactNode {
  const date = parseDate(value)
  return date
    ? new Intl.DateTimeFormat(options.locale ?? defaultLocale, {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(date)
    : renderText(value)
}

export function renderCurrency(
  value: StandardCellValue,
  options: RendererOptions,
): ReactNode {
  if (typeof value !== 'number' || !options.currency) return renderText(value)
  return new Intl.NumberFormat(options.locale ?? defaultLocale, {
    style: 'currency',
    currency: options.currency,
  }).format(value)
}

export function renderBoolean(value: StandardCellValue): ReactNode {
  return value === true ? 'Yes' : value === false ? 'No' : '—'
}

export function renderBadge(value: StandardCellValue): ReactNode {
  return <Badge>{renderText(value)}</Badge>
}

export function renderLink(
  value: StandardCellValue,
  options: RendererOptions = {},
): ReactNode {
  if (typeof value !== 'string' || value.trim() === '') return '—'
  const trimmedValue = value.trim()
  const href =
    options.linkType === 'email'
      ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedValue)
        ? `mailto:${trimmedValue}`
        : null
      : options.linkType === 'web' && /^https?:\/\//i.test(trimmedValue)
        ? trimmedValue
        : null
  return href ? (
    <a href={href} className="underline underline-offset-4">
      {trimmedValue}
    </a>
  ) : (
    trimmedValue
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
