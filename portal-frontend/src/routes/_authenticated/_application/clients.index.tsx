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
  const status =
    search.status === 'archived' || search.status === 'all'
      ? search.status
      : 'active'
  const sort = clientSorts.includes(String(search.sort) as ClientSort)
    ? (String(search.sort) as ClientSort)
    : 'name'
  return {
    search: typeof search.search === 'string' ? search.search : '',
    status,
    page:
      Number.isInteger(search.page) && Number(search.page) > 0
        ? Number(search.page)
        : 1,
    pageSize:
      Number.isInteger(search.pageSize) && Number(search.pageSize) > 0
        ? Number(search.pageSize)
        : 10,
    type:
      typeof search.type === 'string' &&
      ['company', 'individual'].includes(search.type)
        ? search.type
        : '',
    sort,
    columns: typeof search.columns === 'string' ? search.columns : '',
  }
}

export const Route = createFileRoute('/_authenticated/_application/clients/')({
  validateSearch: parseClientSearch,
  component: ClientListView,
})
