import type { LucideIcon } from 'lucide-react'
import { Ellipsis } from 'lucide-react'

export type IconRegistry = Record<string, LucideIcon>

export function resolveActionIcon(
  icon: string,
  registry: IconRegistry,
): LucideIcon {
  return registry[icon] ?? Ellipsis
}
