import { Select } from '../ui/Select'

export type DataTableFilterOption = { value: string; label: string }

export function DataTableFilter({
  label,
  ariaLabel,
  value,
  options,
  onChange,
}: {
  label: string
  ariaLabel?: string
  value: string
  options: DataTableFilterOption[]
  onChange: (value: string) => void
}) {
  return (
    <label className="grid gap-2 text-sm font-medium">
      {label}
      <Select
        aria-label={ariaLabel ?? label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </label>
  )
}
