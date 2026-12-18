import { useId } from 'react'
import { Dot } from '@/shared/components/common/Dot'
import { Label } from '@/shared/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/select'
import type { TaskArea } from '../types'

interface AreaSelectProps {
  label: string
  value: string
  areas: readonly TaskArea[]
  onChange: (areaId: string) => void
}

// The area of a task, each option with its dot (the trigger repeats the chosen one's).
export function AreaSelect({ label, value, areas, onChange }: AreaSelectProps) {
  const id = useId()
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Select dir="rtl" value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-full data-[size=default]:h-11">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {areas.map((area) => (
            <SelectItem key={area.id} value={area.id}>
              <Dot swatch={area.swatch} />
              {area.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
