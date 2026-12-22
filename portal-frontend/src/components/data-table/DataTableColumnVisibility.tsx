import type { RowData, Table } from '@tanstack/react-table'

import { Select } from '../ui/Select'

export function DataTableColumnVisibility<TData extends RowData>({
  table,
}: {
  table: Table<TData>
}) {
  const dataColumns = table
    .getAllLeafColumns()
    .filter((column) => column.id !== 'actions')
  const visibleHideableColumns = table
    .getVisibleLeafColumns()
    .filter((column) => column.id !== 'actions')
  return (
    <label>
      Columns
      <Select
        aria-label="Visible columns"
        value={visibleHideableColumns.map((column) => column.id).join(',')}
        onChange={(event) => {
          const visible = new Set(event.target.value.split(','))
          table.getAllLeafColumns().forEach((column) => {
            if (column.getCanHide())
              column.toggleVisibility(visible.has(column.id))
          })
        }}
      >
        <option value={dataColumns.map((column) => column.id).join(',')}>
          All columns
        </option>
        {dataColumns
          .filter((column) => column.getCanHide())
          .map((column) => (
            <option key={column.id} value={column.id}>
              {column.id}
            </option>
          ))}
      </Select>
    </label>
  )
}
