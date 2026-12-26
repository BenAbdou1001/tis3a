import { useEffect, useState } from 'react'
import { GuideDot } from '@/shared/components/common/GuideDot'

const STEP_MS = 260
/** At now, before it goes back; then long enough to reach the logo. */
const STAY_MS = 900
const HOME_MS = 1600

interface DayWalkProps {
  onEnd: () => void
}

/** Each new morning: the logo's dot walks down the rows of the day to the one of now, and goes back. */
export function DayWalk({ onEnd }: DayWalkProps) {
  /** The row it stands at, from 1; 0 in the logo. */
  const [row, setRow] = useState(0)
  const [isOver, setIsOver] = useState(false)

  useEffect(() => {
    const rows = [...document.querySelectorAll('[data-day] > *')]
    const last = rows.findIndex((entry) => entry.matches('[data-now]')) + 1
    const wait = isOver ? HOME_MS : row > 0 && row >= last ? STAY_MS : STEP_MS
    const timer = setTimeout(() => {
      if (isOver) {
        onEnd()
      } else if (row < last) {
        setRow(row + 1)
      } else {
        setIsOver(true)
      }
    }, wait)
    return () => clearTimeout(timer)
  }, [row, isOver, onEnd])

  return (
    <GuideDot
      home={row === 0 || isOver}
      target={`[data-day] > :nth-child(${row})`}
    />
  )
}
