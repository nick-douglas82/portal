import type { LucideIcon } from 'lucide-react'
import { Archive, ArchiveRestore, Ellipsis, Eye, Pencil } from 'lucide-react'

import type { ClientsMetadataResponse } from '../../api/generated'

export type BackendActionIcon =
  ClientsMetadataResponse['actions'][number]['icon']

export const actionIconRegistry: Record<BackendActionIcon, LucideIcon> = {
  eye: Eye,
  pencil: Pencil,
  archive: Archive,
  'archive-restore': ArchiveRestore,
}

export function resolveActionIcon(icon: string): LucideIcon {
  if (icon in actionIconRegistry) {
    return actionIconRegistry[icon as BackendActionIcon]
  }

  return Ellipsis
}
