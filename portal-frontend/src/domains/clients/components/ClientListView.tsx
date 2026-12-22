import { useEffect, useMemo } from 'react'
import {
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type VisibilityState,
} from '@tanstack/react-table'
import { Link, useNavigate, useSearch } from '@tanstack/react-router'
import { DataTable } from '../../../components/data-table/DataTable'
import { DataTableActions } from '../../../components/data-table/DataTableActions'
import { DataTableColumnVisibility } from '../../../components/data-table/DataTableColumnVisibility'
import { DataTableFilter } from '../../../components/data-table/DataTableFilter'
import { DataTablePagination } from '../../../components/data-table/DataTablePagination'
import { DataTableSearch } from '../../../components/data-table/DataTableSearch'
import { standardCellRenderers } from '../../../components/data-table/renderers'
import type { DataTableActionDefinition } from '../../../components/data-table/types'
import { Alert } from '../../../components/ui/Alert'
import { Button } from '../../../components/ui/Button'
import { Card, CardContent } from '../../../components/ui/Card'
import type {
  ClientResource,
  ClientsMetadataResponse,
} from '../../../api/generated'
import type { ClientSort } from '../api'
import {
  useArchiveClientMutation,
  useRestoreClientMutation,
} from '../mutations'
import { useClientMetadataQuery, useClientsQuery } from '../queries'

type ClientRow = ClientResource
type ClientActionId = ClientsMetadataResponse['actions'][number]['id']
type ClientColumnId = ClientsMetadataResponse['columns'][number]['id']

function ClientActions({
  row,
  actions,
  onMutationSuccess,
}: {
  row: ClientRow
  actions: readonly DataTableActionDefinition[]
  onMutationSuccess: (actionId: ClientActionId) => void
}) {
  const navigate = useNavigate()
  const archive = useArchiveClientMutation(row.id)
  const restore = useRestoreClientMutation(row.id)
  const registry: Record<ClientActionId, (row: ClientRow) => void> = {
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
    archive: () =>
      archive.mutate(undefined, {
        onSuccess: () => onMutationSuccess('archive'),
      }),
    restore: () =>
      restore.mutate(undefined, {
        onSuccess: () => onMutationSuccess('restore'),
      }),
  }
  return (
    <>
      <DataTableActions row={row} actions={actions} registry={registry} />
      {archive.isError && (
        <Alert>Unable to archive this client. Please try again.</Alert>
      )}
      {restore.isError && (
        <Alert>Unable to restore this client. Please try again.</Alert>
      )}
    </>
  )
}

export function ClientListView() {
  const navigate = useNavigate()
  const search = useSearch({ from: '/_authenticated/_application/clients/' })
  const params = {
    status: search.status ?? 'active',
    search: search.search ?? '',
    page: search.page ?? 1,
    pageSize: search.pageSize ?? 10,
    type: search.type ?? '',
    sort: search.sort ?? 'name',
    columns: search.columns ?? '',
  } as const
  const metadata = useClientMetadataQuery()
  const query = useClientsQuery(
    params.status,
    params.search,
    params.page,
    params.pageSize,
    params.type,
    params.sort,
  )
  const updateSearch = (updates: Partial<typeof search>) =>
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
    })
  const handleMutationSuccess = (actionId: ClientActionId) => {
    const removesCurrentRow =
      (actionId === 'archive' && params.status === 'active') ||
      (actionId === 'restore' && params.status === 'archived')
    if (removesCurrentRow && params.page > 1 && query.data?.data.length === 1)
      updateSearch({ page: params.page - 1 })
  }
  const columns = useMemo<ColumnDef<ClientRow>[]>(() => {
    const clientColumnOverrides: Record<
      ClientColumnId,
      ColumnDef<ClientRow>
    > = {
      name: {
        accessorKey: 'name',
        header: 'Name',
        cell: ({ row }) => (
          <div className="client-name-cell">
            <span className="client-avatar" aria-hidden="true">
              {row.original.name
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0])
                .join('')
                .toUpperCase()}
            </span>
            <div>
              <Link
                className="client-name"
                to="/clients/$clientId"
                params={{ clientId: String(row.original.id) }}
              >
                {row.original.name}
              </Link>
              {row.original.email && (
                <span className="client-secondary">{row.original.email}</span>
              )}
            </div>
          </div>
        ),
      },
      type: {
        accessorKey: 'type',
        header: 'Type',
        cell: ({ getValue }) => standardCellRenderers.badge(getValue<string>()),
      },
      email: {
        accessorKey: 'email',
        header: 'Email',
        cell: ({ getValue }) =>
          standardCellRenderers.link(getValue<string | null>()),
      },
      phone: {
        accessorKey: 'phone',
        header: 'Phone',
        cell: ({ getValue }) =>
          standardCellRenderers.text(getValue<string | null>()),
      },
      created_at: {
        accessorKey: 'created_at',
        header: 'Created',
        cell: ({ getValue }) =>
          standardCellRenderers.date(getValue<string | null>()),
      },
    }
    return (metadata.data?.columns ?? [])
      .filter((column) => clientColumnOverrides[column.id])
      .map((column) => ({
        ...clientColumnOverrides[column.id],
        id: column.id,
        enableHiding: column.hideable,
        enableSorting: column.sortable,
        header: column.label,
      }))
  }, [metadata.data?.columns])
  const actionColumn: ColumnDef<ClientRow> = {
    id: 'actions',
    header: 'Actions',
    enableHiding: false,
    cell: ({ row }) => (
      <ClientActions
        row={row.original}
        actions={metadata.data?.actions ?? []}
        onMutationSuccess={handleMutationSuccess}
      />
    ),
  }
  const visibility = useMemo<VisibilityState | undefined>(
    () =>
      params.columns
        ? Object.fromEntries(
            columns.map((column) => [
              column.id,
              params.columns.split(',').includes(column.id as string),
            ]),
          )
        : undefined,
    [columns, params.columns],
  )
  const table = useReactTable({
    data: (query.data?.data ?? []) as ClientRow[],
    columns: [...columns, actionColumn],
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: query.data?.meta.last_page ?? 1,
    state: { columnVisibility: visibility },
    onColumnVisibilityChange: (updater) => {
      const current = table.getState().columnVisibility
      const next = typeof updater === 'function' ? updater(current) : updater
      void updateSearch({
        columns: Object.entries(next)
          .filter(([, visible]) => visible)
          .map(([id]) => id)
          .join(','),
      })
    },
  })
  useEffect(() => {
    if (params.columns && columns.length > 0) {
      table.setOptions((previous) => ({
        ...previous,
        state: {
          ...previous.state,
          columnVisibility: visibility ?? {},
        },
      }))
    }
  }, [columns.length, params.columns, table, visibility])
  return (
    <main className="page-shell">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Workspace</p>
          <h1>Clients</h1>
        </div>
        <Button
          onClick={() => void navigate({ to: '/clients/new', search: {} })}
        >
          Add client
        </Button>
      </div>
      <Card>
        <CardContent>
          <div className="toolbar">
            <DataTableSearch
              value={params.search}
              onChange={(value) => updateSearch({ search: value })}
            />
            <DataTableFilter
              label="Status"
              value={params.status}
              options={[
                { value: 'active', label: 'Active' },
                { value: 'archived', label: 'Archived' },
                { value: 'all', label: 'All clients' },
              ]}
              onChange={(value) =>
                updateSearch({ status: value as typeof params.status })
              }
            />
            <DataTableFilter
              label="Type"
              value={params.type}
              options={[
                { value: '', label: 'All types' },
                { value: 'company', label: 'Company' },
                { value: 'individual', label: 'Individual' },
              ]}
              onChange={(value) => updateSearch({ type: value })}
            />
            <DataTableFilter
              label="Sort by"
              value={params.sort}
              options={[
                { value: 'name', label: 'Name (A–Z)' },
                { value: '-name', label: 'Name (Z–A)' },
                { value: 'type', label: 'Type (A–Z)' },
                { value: '-type', label: 'Type (Z–A)' },
                { value: 'email', label: 'Email (A–Z)' },
                { value: '-email', label: 'Email (Z–A)' },
                { value: 'created_at', label: 'Created (oldest)' },
                { value: '-created_at', label: 'Created (newest)' },
              ]}
              onChange={(value) => updateSearch({ sort: value as ClientSort })}
            />
            <DataTableColumnVisibility table={table} />
          </div>
        </CardContent>
      </Card>
      {query.isLoading && <p className="state">Loading clients…</p>}
      {query.isError && (
        <Alert>
          Unable to load clients. Please try again.
          <Button variant="secondary" onClick={() => void query.refetch()}>
            Retry
          </Button>
        </Alert>
      )}
      <Card>
        <CardContent>
          <DataTable
            table={table}
            emptyMessage={
              params.search ? (
                <h2>No clients found</h2>
              ) : (
                'Add your first client to get started.'
              )
            }
            columns={columns}
          />
        </CardContent>
      </Card>
      {query.data && (
        <DataTablePagination
          page={params.page}
          pageCount={query.data.meta.last_page}
          onPageChange={(page) => void updateSearch({ page })}
        />
      )}
    </main>
  )
}
