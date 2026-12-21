/** Whether the browser can hand `file` to the system share sheet (Web Share API level 2). */
export const canShareFile = (file: File): boolean =>
  typeof navigator.canShare === 'function' &&
  navigator.canShare({ files: [file] })
