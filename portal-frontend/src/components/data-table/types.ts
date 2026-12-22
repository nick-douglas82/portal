import type { ColumnDef, RowData, Table } from '@tanstack/react-table'
import type { ReactNode } from 'react'

export type CellFormat =
  | 'text'
  | 'number'
  | 'date'
  | 'datetime'
  | 'currency'
  | 'boolean'
  | 'badge'
  | 'link'

export type DataTableColumn<TData extends RowData> = ColumnDef<TData> & {
  id: string
  meta?: { label?: string; format?: CellFormat; hideable?: boolean }
}

export type DataTableActionVariant =
  'primary' | 'secondary' | 'ghost' | 'danger'

export type DataTableActionDefinition = {
  id: string
  label: string
  icon: string
  variant: DataTableActionVariant
}

export type DataTableActionRegistry<TData extends RowData> = Record<
  string,
  (row: TData) => void
>

export type DataTableProps<TData extends RowData> = {
  table: Table<TData>
  columns?: ColumnDef<TData>[]
  emptyMessage?: ReactNode
}
