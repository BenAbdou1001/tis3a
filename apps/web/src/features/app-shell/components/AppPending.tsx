// What the `_app` layout shows while a page's loader runs: the shape of a page, no spinner, no layout shift.
export function AppPending() {
  return (
    <div
      aria-busy="true"
      className="flex flex-col gap-6 motion-safe:animate-pulse"
    >
      <div className="h-8 w-40 rounded-md bg-muted" />
      <div className="h-48 rounded-2xl bg-muted" />
    </div>
  )
}
