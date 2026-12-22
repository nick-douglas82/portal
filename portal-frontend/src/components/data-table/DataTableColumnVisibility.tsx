import type { RowData, Table } from '@tanstack/react-table'

import { Checkbox } from '../ui/checkbox'

export function DataTableColumnVisibility<TData extends RowData>({
  table,
  label = 'Columns',
}: {
  table: Table<TData>
  label?: string
}) {
  const dataColumns = table.getAllLeafColumns()
  return (
    <fieldset className="flex flex-wrap gap-3">
      <legend>{label}</legend>
      {dataColumns.map((column) => {
        const columnLabel = String(
          (column.columnDef.meta as { label?: string } | undefined)?.label ??
            column.id,
        )

        return (
          <label key={column.id} className="flex items-center gap-2 text-sm">
            <Checkbox
              aria-label={`Toggle ${columnLabel} column visibility`}
              checked={column.getIsVisible()}
              disabled={!column.getCanHide()}
              onCheckedChange={(checked) =>
                column.toggleVisibility(checked === true)
              }
            />
            {columnLabel}
          </label>
        )
      })}
    </fieldset>
  )
}
