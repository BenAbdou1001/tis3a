/** An SVG arc around (`centre`, `centre`): degrees clockwise from the top, `sweep` under 180. */
export function arcPath(
  centre: number,
  radius: number,
  from: number,
  sweep: number,
): string {
  const at = (degrees: number) => {
    const angle = ((degrees - 90) * Math.PI) / 180
    return [Math.cos(angle), Math.sin(angle)]
      .map((side) => (centre + radius * side).toFixed(2))
      .join(',')
  }
  return `M${at(from)} A${radius} ${radius} 0 0 1 ${at(from + sweep)}`
}
