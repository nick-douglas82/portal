import { Button } from '../ui/Button'

export function DataTablePagination({
  ariaLabel,
  page,
  pageCount,
  onPageChange,
}: {
  ariaLabel?: string
  page: number
  pageCount: number
  onPageChange: (page: number) => void
}) {
  return (
    <nav
      className="flex items-center justify-end space-x-2 py-4"
      aria-label={ariaLabel ?? 'Pages'}
    >
      <Button
        variant="outline"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Previous
      </Button>
      <span>
        Page {page} of {pageCount}
      </span>
      <Button
        variant="outline"
        disabled={page >= pageCount}
        onClick={() => onPageChange(page + 1)}
      >
        Next
      </Button>
    </nav>
  )
}
