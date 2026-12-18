import { useId } from 'react'
import { Label } from '@/shared/components/ui/label'
import { Switch } from '@/shared/components/ui/switch'
import { RTL_SWITCH } from '@/shared/lib/rtl'
import { cn } from '@/shared/lib/utils'

interface SwitchRowProps {
  label: string
  hint: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}

// A 44 px row: the switch is named by its label and described by its hint; label and switch both toggle.
export function SwitchRow({
  label,
  hint,
  checked,
  onCheckedChange,
}: SwitchRowProps) {
  const id = useId()
  return (
    <div className="flex min-h-11 items-center gap-3">
      <Switch
        id={id}
        aria-describedby={`${id}-hint`}
        // The 18 px switch gets a 44 px hit area.
        className={cn(
          RTL_SWITCH,
          'relative after:absolute after:-inset-x-1.5 after:-inset-y-[13px]',
        )}
        checked={checked}
        onCheckedChange={onCheckedChange}
      />
      <Label htmlFor={id} className="font-normal">
        {label}
      </Label>
      <span id={`${id}-hint`} className="text-xs text-muted-foreground">
        {hint}
      </span>
    </div>
  )
}
