import { Input } from '../ui/Input'

export function DataTableSearch({
  label,
  placeholder,
  ariaLabel,
  value,
  onChange,
}: {
  label: string
  placeholder?: string
  ariaLabel?: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="grid gap-2 text-sm font-medium">
      {label}
      <Input
        aria-label={ariaLabel ?? label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}
