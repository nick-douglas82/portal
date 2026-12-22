import { Select } from '../ui/Select'

export type DataTableFilterOption = { value: string; label: string }

export function DataTableFilter({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: DataTableFilterOption[]
  onChange: (value: string) => void
}) {
  return (
    <label>
      {label}
      <Select value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </label>
  )
}
