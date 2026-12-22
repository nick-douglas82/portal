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
    <nav className="pagination" aria-label={ariaLabel ?? 'Pages'}>
      <Button
        variant="secondary"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        Previous
      </Button>
      <span>
        Page {page} of {pageCount}
      </span>
      <Button
        variant="secondary"
        disabled={page >= pageCount}
        onClick={() => onPageChange(page + 1)}
      >
        Next
      </Button>
    </nav>
  )
}
