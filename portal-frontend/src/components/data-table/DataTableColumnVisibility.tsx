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
  const allColumnsValue = dataColumns.map((column) => column.id).join(',')
  const visibleColumnsValue = visibleHideableColumns
    .map((column) => column.id)
    .join(',')
  const hasPresetValue =
    visibleColumnsValue === allColumnsValue ||
    dataColumns.some(
      (column) => column.getCanHide() && column.id === visibleColumnsValue,
    )
  return (
    <label>
      Columns
      <Select
        aria-label="Visible columns"
        value={visibleColumnsValue}
        onChange={(event) => {
          const visible = new Set(event.target.value.split(','))
          table.getAllLeafColumns().forEach((column) => {
            if (column.getCanHide())
              column.toggleVisibility(visible.has(column.id))
          })
        }}
      >
        {!hasPresetValue && (
          <option value={visibleColumnsValue}>Selected columns</option>
        )}
        <option value={allColumnsValue}>All columns</option>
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
