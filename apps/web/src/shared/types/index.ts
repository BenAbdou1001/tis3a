export type { ApiResponse, PaginatedResponse } from '@tis3a/contracts'
export type { DraftArea, PlanFormValues } from './plan-draft'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

/** An API failure. `module` + `statusCodeKey` come from the error envelope (guides/backend/exceptions-status-codes.md). */
export class ApiError extends Error {
  readonly module?: string
  readonly statusCodeKey?: string
  readonly metadata?: Record<string, unknown>

  constructor(
    public status: number,
    message: string,
    public body?: unknown,
  ) {
    super(message)
    if (!isRecord(body)) {
      return
    }
    if (typeof body.module === 'string') {
      this.module = body.module
    }
    if (typeof body.statusCodeKey === 'string') {
      this.statusCodeKey = body.statusCodeKey
    }
    if (isRecord(body.metadata)) {
      this.metadata = body.metadata
    }
  }
}
