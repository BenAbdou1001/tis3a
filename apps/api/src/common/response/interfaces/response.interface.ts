import type { ApiResponse, PaginatedResponse } from '@tis3a/contracts';

export type IResponseReturn<T> = ApiResponse<T>;

export type IResponsePaginationReturn<T> = PaginatedResponse<T>;
