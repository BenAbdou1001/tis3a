import { useId } from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import { SettingsItem } from './SettingsItem'

interface LabeledSelectProps<Value extends string> {
  label: string
  value: Value
  options: readonly { value: Value; label: string }[]
  onChange: (value: Value) => void
  disabled?: boolean
}

/** A settings row whose control is a select that opens right to left (Radix reads `ltr` without a direction). */
export function LabeledSelect<Value extends string>({
  label,
  value,
  options,
  onChange,
  disabled,
}: LabeledSelectProps<Value>) {
  const id = useId()
  return (
    <SettingsItem label={label} htmlFor={id}>
      <Select
        value={value}
        disabled={disabled}
        onValueChange={(next) => onChange(next as Value)}
      >
        <SelectTrigger
          id={id}
          className="w-full data-[size=default]:h-11 sm:w-72"
        >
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
    </SettingsItem>
  )
}
