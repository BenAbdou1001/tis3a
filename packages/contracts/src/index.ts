// Keep this package dependency-free: wire types and constants only. Rules: guides/contracts.md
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
  message: string
  errors?: { path: string; message: string }[]
}
