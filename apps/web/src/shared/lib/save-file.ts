/** Downloads `file` through a temporary object URL (a cross-origin link would ignore `download`). */
export function saveFile(file: File): void {
  const href = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = href
  link.download = file.name
  link.click()
  URL.revokeObjectURL(href)
}

/** Whether the browser can hand `file` to the system share sheet (Web Share API level 2). */
export const canShareFile = (file: File): boolean =>
  typeof navigator.canShare === 'function' &&
  navigator.canShare({ files: [file] })
