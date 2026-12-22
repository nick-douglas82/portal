import type { RowData, Table } from '@tanstack/react-table'

import { Select } from '../ui/Select'

export function DataTableColumnVisibility<TData extends RowData>({
  table,
}: {
  table: Table<TData>
}) {
  return (
    <label>
      Columns
      <Select
        aria-label="Visible columns"
        value={table.getVisibleLeafColumns().map((column) => column.id).join(',')}
        onChange={(event) => {
          const visible = new Set(event.target.value.split(','))
          table.getAllLeafColumns().forEach((column) => {
            if (column.getCanHide()) column.toggleVisibility(visible.has(column.id))
          })
        }}
      >
        <option value={table.getAllLeafColumns().map((column) => column.id).join(',')}>
          All columns
        </option>
        {table.getAllLeafColumns().filter((column) => column.getCanHide()).map((column) => (
          <option key={column.id} value={column.id}>{column.id}</option>
        ))}
      </Select>
    </label>
  )
}
