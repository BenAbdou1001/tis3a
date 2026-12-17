import { useId } from 'react'
import { Label } from '@/shared/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'

interface LabeledSelectProps<Value extends string> {
  label: string
  value: Value
  options: readonly { value: Value; label: string }[]
  onChange: (value: Value) => void
  disabled?: boolean
}

/** A labelled select that opens right to left (Radix reads `ltr` without a direction). */
export function LabeledSelect<Value extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: LabeledSelectProps<Value>) {
  const id = useId()
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Select
        dir="rtl"
        value={value}
        disabled={disabled}
        onValueChange={(next) => onChange(next as Value)}
      >
        <SelectTrigger id={id} className="w-full data-[size=default]:h-11">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
