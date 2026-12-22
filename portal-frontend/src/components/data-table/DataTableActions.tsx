import { Button } from '../ui/Button'
import type { DataTableActionDefinition, DataTableActionRegistry } from './types'

export function DataTableActions<TData extends { permitted_actions?: string[] }>({
  row,
  actions,
  registry,
}: {
  row: TData
  actions: DataTableActionDefinition[]
  registry: DataTableActionRegistry
}) {
  const permitted = new Set(row.permitted_actions ?? [])
  return (
    <details className="table-actions">
      <summary aria-label="Actions">Actions</summary>
      <div className="table-actions-menu">
        {actions.filter((action) => permitted.has(action.id)).map((action) => (
          <Button
            key={action.id}
            variant={action.variant}
            onClick={() => registry[action.id]?.(row)}
          >
            {action.label}
          </Button>
        ))}
      </div>
    </details>
  )
}
