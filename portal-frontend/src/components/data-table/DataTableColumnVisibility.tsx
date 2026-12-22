import type { RowData, Table } from '@tanstack/react-table'

import { Input } from '../ui/Input'

export function DataTableColumnVisibility<TData extends RowData>({
  table,
  label = 'Columns',
}: {
  table: Table<TData>
  label?: string
}) {
  const dataColumns = table.getAllLeafColumns()
  return (
    <fieldset className="column-visibility">
      <legend>{label}</legend>
      {dataColumns.map((column, index) => (
        <label key={column.id}>
          <Input
            type="checkbox"
            aria-label={`Column toggle ${index + 1}`}
            checked={column.getIsVisible()}
            disabled={!column.getCanHide()}
            onChange={(event) => column.toggleVisibility(event.target.checked)}
          />
          {String(
            (column.columnDef.meta as { label?: string } | undefined)?.label ??
              column.id,
          )}
        </label>
      ))}
    </fieldset>
  )
}
