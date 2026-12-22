import { MoreHorizontal } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'

import { Button } from '../ui/Button'
import { resolveActionIcon, type IconRegistry } from './iconRegistry'
import type {
  DataTableActionDefinition,
  DataTableActionRegistry,
} from './types'

export function DataTableActions<TData>({
  row,
  actions,
  registry,
  permittedActionIds,
  iconRegistry,
  pendingActionIds = [],
  ariaLabel = 'Open actions',
}: {
  row: TData
  actions: readonly DataTableActionDefinition[]
  registry: DataTableActionRegistry<TData>
  permittedActionIds: readonly string[]
  iconRegistry: IconRegistry
  pendingActionIds?: readonly string[]
  ariaLabel?: string
}) {
  const permitted = new Set(permittedActionIds)
  const pending = new Set(pendingActionIds)
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button
          className="table-actions-trigger"
          variant="ghost"
          aria-label={ariaLabel}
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
              const Icon = resolveActionIcon(action.icon, iconRegistry)
              return (
                <DropdownMenu.Item
                  key={action.id}
                  className={`table-action-item table-action-${action.variant}`}
                  onSelect={() => registry[action.id]?.(row)}
                  disabled={pending.has(action.id)}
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
