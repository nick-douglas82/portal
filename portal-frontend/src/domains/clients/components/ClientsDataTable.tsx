import { useCallback, useEffect, useMemo } from 'react'
import { Archive, ArchiveRestore, Eye, Pencil } from 'lucide-react'
import {
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type VisibilityState,
} from '@tanstack/react-table'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'

import type { ClientResource } from '../../../api/generated'
import { DataTable } from '../../../components/data-table/DataTable'
import { DataTableActions } from '../../../components/data-table/DataTableActions'
import { DataTableColumnVisibility } from '../../../components/data-table/DataTableColumnVisibility'
import { DataTableFilter } from '../../../components/data-table/DataTableFilter'
import { DataTablePagination } from '../../../components/data-table/DataTablePagination'
import { DataTableSearch } from '../../../components/data-table/DataTableSearch'
import { type IconRegistry } from '../../../components/data-table/iconRegistry'
import {
  standardCellRenderers,
  type StandardCellValue,
} from '../../../components/data-table/renderers'
import type { DataTableActionDefinition } from '../../../components/data-table/types'
import type { CellFormat } from '../../../components/data-table/types'
import { Avatar, AvatarFallback } from '../../../components/ui/avatar'
import { Badge } from '../../../components/ui/badge'
import { Alert, AlertDescription } from '../../../components/ui/Alert'
import { Button } from '../../../components/ui/Button'
import { Card, CardContent } from '../../../components/ui/Card'
import type { ClientMetadata, ClientSort, ClientStatus } from '../api'
import {
  useArchiveClientMutation,
  useRestoreClientMutation,
} from '../mutations'
import { useClientMetadataQuery, useClientsQuery } from '../queries'

type ClientRow = ClientResource
type Metadata = ClientMetadata
type MetadataColumn = Omit<Metadata['columns'][number], 'format'> & {
  format: CellFormat
  currency?: string
  link_type?: 'email' | 'web'
  sort_labels?: { asc: string; desc: string }
}
type MetadataFilter = Metadata['filters'][number]

const clientSortValues: readonly ClientSort[] = [
  'name',
  '-name',
  'type',
  '-type',
  'email',
  '-email',
  'created_at',
  '-created_at',
]

function isClientSort(value: string | undefined): value is ClientSort {
  return value !== undefined && clientSortValues.includes(value as ClientSort)
}

function normalizeVisibleColumnIds(
  columns: readonly MetadataColumn[],
  requestedColumns?: string,
): string[] {
  const requestedIds = new Set(
    requestedColumns === undefined
      ? columns
          .filter((column) => column.default_visible)
          .map((column) => column.id)
      : requestedColumns.split(',').filter((id) => id !== ''),
  )
  const seenIds = new Set<string>()

  return columns.reduce<string[]>((visibleIds, column) => {
    if (
      (column.hideable === false || requestedIds.has(column.id)) &&
      !seenIds.has(column.id)
    ) {
      seenIds.add(column.id)
      visibleIds.push(column.id)
    }
    return visibleIds
  }, [])
}

const clientIconRegistry: IconRegistry = {
  eye: Eye,
  pencil: Pencil,
  archive: Archive,
  'archive-restore': ArchiveRestore,
}

function renderStandardCell(column: MetadataColumn, value: StandardCellValue) {
  const options = {
    currency: typeof column.currency === 'string' ? column.currency : undefined,
    linkType: 'link_type' in column ? column.link_type : undefined,
  } as const
  switch (String(column.format) as CellFormat) {
    case 'number':
      return standardCellRenderers.number(value, options)
    case 'date':
      return standardCellRenderers.date(value, options)
    case 'datetime':
      return standardCellRenderers.datetime(value, options)
    case 'currency':
      return standardCellRenderers.currency(value, options)
    case 'boolean':
      return standardCellRenderers.boolean(value)
    case 'badge':
      return standardCellRenderers.badge(value)
    case 'link':
      return standardCellRenderers.link(value, options)
    default:
      return standardCellRenderers.text(value)
  }
}

function getFilterKey(filter: MetadataFilter): string {
  return filter.parameter.startsWith('filter[')
    ? filter.parameter.slice(7, -1)
    : filter.parameter
}

function getFilterValue(
  filter: MetadataFilter,
  search: { status?: string; type?: string },
): string {
  const requestedValue =
    getFilterKey(filter) === 'status'
      ? (search.status ?? '')
      : (search.type ?? '')
  if (filter.options.some((option) => option.value === requestedValue))
    return requestedValue
  return getFilterKey(filter) === 'status'
    ? (filter.options[0]?.value ?? '')
    : ''
}

function getFilterDisplayValue(
  filter: MetadataFilter,
  search: { status?: string; type?: string },
): string {
  const value = getFilterValue(filter, search)
  if (value !== '') return value
  return filter.options.some((option) => option.value === 'all') ? 'all' : ''
}

function ClientActions({
  row,
  actions,
  onMutationSuccess,
}: {
  row: ClientRow
  actions: readonly DataTableActionDefinition[]
  onMutationSuccess: (actionId: string) => void
}) {
  const navigate = useNavigate()
  const archive = useArchiveClientMutation(row.id)
  const restore = useRestoreClientMutation(row.id)
  const registry: Record<string, (value: ClientRow) => void> = {
    view: (value) =>
      void navigate({
        to: '/clients/$clientId',
        params: { clientId: String(value.id) },
      }),
    edit: (value) =>
      void navigate({
        to: '/clients/$clientId/edit',
        params: { clientId: String(value.id) },
      }),
    archive: () => {
      if (archive.isPending) return
      archive.mutate(undefined, {
        onSuccess: () => onMutationSuccess('archive'),
      })
    },
    restore: () => {
      if (restore.isPending) return
      restore.mutate(undefined, {
        onSuccess: () => onMutationSuccess('restore'),
      })
    },
  }
  return (
    <>
      <DataTableActions
        row={row}
        actions={actions}
        registry={registry}
        permittedActionIds={row.permitted_actions ?? []}
        iconRegistry={clientIconRegistry}
        pendingActionIds={[
          ...(archive.isPending ? ['archive'] : []),
          ...(restore.isPending ? ['restore'] : []),
        ]}
        ariaLabel={`Open actions for ${row.name}`}
      />
      {archive.isError && (
        <Alert variant="destructive">
          <AlertDescription>
            Unable to archive this client. Please try again.
          </AlertDescription>
        </Alert>
      )}
      {restore.isError && (
        <Alert variant="destructive">
          <AlertDescription>
            Unable to restore this client. Please try again.
          </AlertDescription>
        </Alert>
      )}
    </>
  )
}

export function ClientsDataTable() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/_application/clients/' })
  const metadata = useClientMetadataQuery()
  const configuredMetadata = metadata.data
  const status = (
    configuredMetadata?.filters.find(
      (filter) => getFilterKey(filter) === 'status',
    )
      ? getFilterValue(
          configuredMetadata.filters.find(
            (filter) => getFilterKey(filter) === 'status',
          )!,
          search,
        )
      : (search.status ?? 'active')
  ) as ClientStatus
  const page = search.page ?? 1
  const sort = isClientSort(search.sort) ? search.sort : 'name'
  const metadataPageSizes = configuredMetadata?.page_sizes ?? []
  const pageSize = metadataPageSizes.some((size) => size === search.pageSize)
    ? (search.pageSize ?? 10)
    : (configuredMetadata?.page_size.default ?? 10)
  const filterValues = useMemo(() => {
    if (!configuredMetadata) return {}
    return Object.fromEntries(
      configuredMetadata.filters
        .map((filter) => [filter.parameter, getFilterValue(filter, search)])
        .filter(([, value]) => value !== ''),
    )
  }, [configuredMetadata, search])
  const query = useClientsQuery(
    status,
    search.search ?? '',
    page,
    pageSize,
    filterValues,
    sort,
    metadata.isSuccess,
  )

  const updateSearch = useCallback(
    (updates: Partial<typeof search>) =>
      void navigate({
        to: '/clients',
        search: {
          ...search,
          ...updates,
          ...(updates.search !== undefined ||
          updates.status !== undefined ||
          updates.type !== undefined ||
          updates.sort !== undefined ||
          updates.pageSize !== undefined
            ? { page: 1 }
            : {}),
        },
      }),
    [navigate, search],
  )

  useEffect(() => {
    if (!configuredMetadata) return
    const normalizedColumns = normalizeVisibleColumnIds(
      configuredMetadata.columns,
      search.columns,
    ).join(',')
    const updates: Partial<typeof search> = {}
    if (search.columns !== undefined && normalizedColumns !== search.columns)
      updates.columns = normalizedColumns || undefined
    if (search.pageSize !== undefined && search.pageSize !== pageSize)
      updates.pageSize = pageSize
    if (search.sort !== undefined && search.sort !== sort) updates.sort = sort
    if (Object.keys(updates).length > 0) updateSearch(updates)
  }, [
    configuredMetadata,
    pageSize,
    search.columns,
    search.pageSize,
    search.sort,
    sort,
    updateSearch,
  ])

  const columns = useMemo<ColumnDef<ClientRow>[]>(() => {
    if (!configuredMetadata) return []
    const overrides: Partial<Record<string, ColumnDef<ClientRow>>> = {
      name: {
        accessorKey: 'name',
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <Avatar aria-hidden="true">
              <AvatarFallback data-testid="client-avatar">
                {row.original.name
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join('')
                  .toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <Link
                className="font-medium"
                to="/clients/$clientId"
                params={{ clientId: String(row.original.id) }}
              >
                {row.original.name}
              </Link>
              {row.original.email && (
                <span className="block text-sm text-muted-foreground">
                  {row.original.email}
                </span>
              )}
            </div>
          </div>
        ),
      },
    }
    return [...configuredMetadata.columns]
      .sort((left, right) => left.order - right.order)
      .map((column) => ({
        ...(overrides[column.id] ?? {
          accessorKey: column.id,
          cell: ({ getValue, row }) => {
            if (column.id === 'status') {
              const status = row.original.archived_at ? 'archived' : 'active'
              return (
                <Badge
                  variant={status === 'archived' ? 'secondary' : 'default'}
                >
                  {status}
                </Badge>
              )
            }

            return renderStandardCell(column, getValue() as StandardCellValue)
          },
        }),
        id: column.id,
        header: column.label,
        enableHiding: column.hideable,
        enableSorting: column.sortable,
        meta: {
          label: column.label,
          hideable: column.hideable,
          format: column.format,
        },
      }))
  }, [configuredMetadata])

  const visibleColumnIds = useMemo(() => {
    if (!configuredMetadata) return []
    return normalizeVisibleColumnIds(configuredMetadata.columns, search.columns)
  }, [configuredMetadata, search.columns])
  const visibility = useMemo<VisibilityState>(() => {
    const state = Object.fromEntries(
      columns.map((column) => [
        column.id ?? '',
        visibleColumnIds.includes(column.id ?? ''),
      ]),
    )
    state.actions = true
    return state
  }, [columns, visibleColumnIds])
  const actionColumn = useMemo<ColumnDef<ClientRow>>(
    () => ({
      id: 'actions',
      header: 'Actions',
      enableHiding: false,
      meta: { label: 'Actions', hideable: false },
      cell: ({ row }) => (
        <ClientActions
          row={row.original}
          actions={configuredMetadata?.actions ?? []}
          onMutationSuccess={(actionId) => {
            const removesCurrentRow =
              (actionId === 'archive' && status === 'active') ||
              (actionId === 'restore' && status === 'archived')
            if (removesCurrentRow && page > 1 && query.data?.data.length === 1)
              updateSearch({ page: page - 1 })
          }}
        />
      ),
    }),
    [configuredMetadata, page, query.data?.data.length, status, updateSearch],
  )
  const table = useReactTable({
    data: (query.data?.data ?? []) as ClientRow[],
    columns: [...columns, actionColumn],
    getRowId: (row) => String(row.id),
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: query.data?.meta.last_page ?? 1,
    state: { columnVisibility: visibility },
    onColumnVisibilityChange: (updater) => {
      const current = table.getState().columnVisibility
      const next = typeof updater === 'function' ? updater(current) : updater
      updateSearch({
        columns: columns
          .filter((column) => next[column.id ?? ''] !== false)
          .map((column) => column.id ?? '')
          .join(','),
      })
    },
  })

  if (metadata.isLoading)
    return (
      <p className="py-4 text-muted-foreground">Loading table configuration…</p>
    )
  if (metadata.isError)
    return (
      <main className="mx-auto w-full max-w-7xl space-y-4 p-6">
        <Alert variant="destructive">
          <AlertDescription>
            Unable to load table configuration. Please try again.
            <Button variant="secondary" onClick={() => void metadata.refetch()}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      </main>
    )

  const sortOptions = (configuredMetadata!.columns as readonly MetadataColumn[])
    .filter((column) => column.sortable && column.sort_labels)
    .flatMap((column) => [
      { value: column.id, label: column.sort_labels!.asc },
      { value: `-${column.id}`, label: column.sort_labels!.desc },
    ])

  return (
    <main className="mx-auto w-full max-w-7xl space-y-4 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Workspace</p>
          <h1 className="text-2xl font-semibold">Clients</h1>
        </div>
        <Button
          onClick={() => void navigate({ to: '/clients/new', search: {} })}
        >
          Add client
        </Button>
      </div>
      <Card>
        <CardContent>
          <div className="flex flex-wrap items-end gap-4">
            <DataTableSearch
              label={configuredMetadata!.search.label}
              ariaLabel={configuredMetadata!.search.label}
              placeholder={configuredMetadata!.search.placeholder}
              value={search.search ?? ''}
              onChange={(value) => updateSearch({ search: value })}
            />
            {configuredMetadata!.filters.map((filter) => (
              <DataTableFilter
                key={filter.id}
                label={filter.label}
                value={getFilterDisplayValue(filter, search)}
                options={filter.options}
                onChange={(value) =>
                  updateSearch({
                    [getFilterKey(filter)]: value || undefined,
                  })
                }
              />
            ))}
            <DataTableFilter
              label="Sort by"
              value={sort}
              options={sortOptions}
              onChange={(value) => updateSearch({ sort: value as ClientSort })}
            />
            <DataTableFilter
              label="Rows per page"
              value={String(pageSize)}
              options={configuredMetadata!.page_sizes.map((size) => ({
                value: String(size),
                label: String(size),
              }))}
              onChange={(value) => updateSearch({ pageSize: Number(value) })}
            />
            <DataTableColumnVisibility table={table} label="Visible columns" />
          </div>
        </CardContent>
      </Card>
      {query.isLoading && (
        <p className="py-4 text-muted-foreground">Loading clients…</p>
      )}
      {query.isError && (
        <Alert variant="destructive">
          <AlertDescription>
            Unable to load clients. Please try again.
            <Button variant="secondary" onClick={() => void query.refetch()}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {!query.isLoading && !query.isError && (
        <Card>
          <CardContent>
            <DataTable
              table={table}
              emptyMessage={
                search.search ? (
                  <h2>No clients found</h2>
                ) : (
                  'Add your first client to get started.'
                )
              }
            />
          </CardContent>
        </Card>
      )}
      {query.data && (
        <DataTablePagination
          page={page}
          pageCount={query.data.meta.last_page}
          onPageChange={(nextPage) => void updateSearch({ page: nextPage })}
          ariaLabel="Client pages"
        />
      )}
    </main>
  )
}
