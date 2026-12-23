import type { RowData, Table } from '@tanstack/react-table'

import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import { Button } from '../ui/Button'

export function DataTableColumnVisibility<TData extends RowData>({
  table,
  label = 'Columns',
}: {
  table: Table<TData>
  label?: string
}) {
  const dataColumns = table.getAllLeafColumns()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">{label}</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {dataColumns.map((column) => {
          const columnLabel = String(
            (column.columnDef.meta as { label?: string } | undefined)?.label ??
              column.id,
          )

          return (
            <DropdownMenuCheckboxItem
              key={column.id}
              checked={column.getIsVisible()}
              disabled={!column.getCanHide()}
              onSelect={(event) => event.preventDefault()}
              onCheckedChange={(checked) =>
                column.toggleVisibility(checked === true)
              }
            >
              {columnLabel}
            </DropdownMenuCheckboxItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
