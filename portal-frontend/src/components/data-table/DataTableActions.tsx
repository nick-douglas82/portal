import { MoreHorizontal } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '../ui/dropdown-menu'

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
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="icon" variant="ghost" aria-label={ariaLabel}>
          <MoreHorizontal aria-hidden="true" size={18} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={4}>
        {actions
          .filter((action) => permitted.has(action.id))
          .map((action) => {
            const Icon = resolveActionIcon(action.icon, iconRegistry)
            return (
              <DropdownMenuItem
                key={action.id}
                variant={
                  action.variant === 'danger' ? 'destructive' : 'default'
                }
                onSelect={() => registry[action.id]?.(row)}
                disabled={pending.has(action.id)}
              >
                <Icon aria-hidden="true" size={16} />
                {action.label}
              </DropdownMenuItem>
            )
          })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
