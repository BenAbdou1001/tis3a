// Keep this package dependency-free: wire types and constants only. Rules: guides/contracts.md
//
// Layout: one file per API module (areas.ts, plans.ts, …) re-exported below, plus shared.ts for the enums and
// constants several modules use. A module's wire types are added in the same PR as its endpoint.
export * from './shared.js'
export * from './auth.js'
export * from './users.js'
export * from './locations.js'
export * from './blocks.js'
export * from './days.js'
export * from './reminders.js'
export * from './areas.js'
export * from './tasks.js'
export * from './notes.js'
export * from './dayparts.js'
export * from './plans.js'
export * from './sessions.js'
export * from './today.js'
export * from './weeks.js'
export * from './reviews.js'
export * from './habits.js'
export * from './closes.js'
export * from './insights.js'
export * from './account.js'

export interface ApiResponse<T> {
  data: T
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
}

/** Error body every API error returns (apps/api app/filters). `statusCode` is the app status code, not the HTTP one. */
export interface ApiErrorBody {
  statusCode: number
  statusCodeKey: string
  module: string
  message: string
  metadata?: Record<string, unknown>
  errors?: { path: string; message: string }[]
}
