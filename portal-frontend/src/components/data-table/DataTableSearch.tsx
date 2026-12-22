import { Input } from '../ui/Input'

export function DataTableSearch({
  value,
  onChange,
}: {
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="search-label">
      Search clients
      <Input
        aria-label="Search clients"
        placeholder="Name, email, or contact"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}
