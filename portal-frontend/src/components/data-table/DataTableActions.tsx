import { MoreHorizontal } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'

import { Button } from '../ui/Button'
import { resolveActionIcon } from './iconRegistry'
import type {
  DataTableActionDefinition,
  DataTableActionRegistry,
} from './types'

export function DataTableActions<
  TData extends { permitted_actions?: string[] },
>({
  row,
  actions,
  registry,
}: {
  row: TData
  actions: readonly DataTableActionDefinition[]
  registry: DataTableActionRegistry<TData>
}) {
  const permitted = new Set(row.permitted_actions ?? [])
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button
          className="table-actions-trigger"
          variant="ghost"
          aria-label="Open actions"
        >
          <MoreHorizontal aria-hidden="true" size={18} />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          className="table-actions-menu"
          sideOffset={4}
        >
          {actions
            .filter((action) => permitted.has(action.id))
            .map((action) => {
              const Icon = resolveActionIcon(action.icon)
              return (
                <DropdownMenu.Item
                  key={action.id}
                  className={`table-action-item table-action-${action.variant}`}
                  onSelect={() => registry[action.id]?.(row)}
                >
                  <Icon aria-hidden="true" size={16} />
                  {action.label}
                </DropdownMenu.Item>
              )
            })}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
