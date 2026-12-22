import { createFileRoute } from '@tanstack/react-router'

import { ClientsDataTable } from '../../../domains/clients/components/ClientsDataTable'

export type ClientSearch = {
  search?: string
  status?: string
  page?: number
  pageSize?: number
  type?: string
  sort?: string
  columns?: string
}

function parseClientSearch(search: Record<string, unknown>): ClientSearch {
  const parsed: ClientSearch = {}
  if (typeof search.search === 'string') parsed.search = search.search
  if (typeof search.status === 'string') parsed.status = search.status
  if (Number.isInteger(search.page) && Number(search.page) > 0)
    parsed.page = Number(search.page)
  if (Number.isInteger(search.pageSize) && Number(search.pageSize) > 0)
    parsed.pageSize = Number(search.pageSize)
  if (typeof search.type === 'string') parsed.type = search.type
  if (typeof search.sort === 'string') parsed.sort = search.sort
  if (typeof search.columns === 'string') parsed.columns = search.columns
  return parsed
}

export const Route = createFileRoute('/_authenticated/_application/clients/')({
  validateSearch: parseClientSearch,
  component: ClientsDataTable,
})
