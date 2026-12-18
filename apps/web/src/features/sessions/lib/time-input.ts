/**
 * A typed clock time as the minute of the day, or `null` when it is not one. Accepts `14:05`, `14.05`, `1405`, `905`
 * and `9:5` (one-digit minutes read as `09:05`); hours 0–23, minutes 0–59.
 */
export function parseClockInput(text: string): number | null {
  const value = text.trim()
  const match =
    /^(\d{1,2})[:.](\d{1,2})$/.exec(value) ?? /^(\d{1,2})(\d{2})$/.exec(value)
  if (!match) {
    return null
  }
  const hours = Number(match[1])
  const minutes = Number(match[2])
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : null
}
