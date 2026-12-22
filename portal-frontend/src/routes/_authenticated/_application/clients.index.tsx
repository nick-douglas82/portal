import { createFileRoute } from '@tanstack/react-router'

import { ClientListView } from '../../../domains/clients/components/ClientListView'
import type { ClientSort } from '../../../domains/clients/api'

export type ClientSearch = {
  search?: string
  status?: 'active' | 'archived' | 'all'
  page?: number
  pageSize?: number
  type?: string
  sort?: ClientSort
  columns?: string
}

const clientSorts = [
  'name',
  '-name',
  'type',
  '-type',
  'email',
  '-email',
  'created_at',
  '-created_at',
] satisfies readonly ClientSort[]

function parseClientSearch(search: Record<string, unknown>): ClientSearch {
  const parsed: ClientSearch = {}
  if (typeof search.search === 'string') parsed.search = search.search
  if (
    search.status === 'active' ||
    search.status === 'archived' ||
    search.status === 'all'
  )
    parsed.status = search.status
  if (Number.isInteger(search.page) && Number(search.page) > 0)
    parsed.page = Number(search.page)
  if (Number.isInteger(search.pageSize) && Number(search.pageSize) > 0)
    parsed.pageSize = Number(search.pageSize)
  if (
    typeof search.type === 'string' &&
    ['company', 'individual'].includes(search.type)
  )
    parsed.type = search.type
  if (clientSorts.includes(String(search.sort) as ClientSort))
    parsed.sort = String(search.sort) as ClientSort
  if (typeof search.columns === 'string') parsed.columns = search.columns
  return parsed
}

export const Route = createFileRoute('/_authenticated/_application/clients/')({
  validateSearch: parseClientSearch,
  component: ClientListView,
})
