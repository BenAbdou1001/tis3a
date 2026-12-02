import type { HttpStatus } from '@nestjs/common';

export interface IAppBaseExceptionOptions {
    metadata?: Record<string, unknown>;
    rawError?: unknown;
}

export interface IAppErrorResponse {
    statusCode: number;
    statusCodeKey: string;
    module: string;
    message: string;
    metadata?: Record<string, unknown>;
    errors?: unknown[];
}

export interface IAppErrorPayload {
    httpStatus: HttpStatus;
    body: IAppErrorResponse;
}

/** The signed-in caller, set on the request by AppAuthGuard. */
export interface IAppRequestUser {
    id: string;
    permissions: string[];
}

/** The parts of the Express request the guards read. */
export interface IAppRequest {
    method: string;
    headers: Record<string, string | string[] | undefined>;
    user?: IAppRequestUser;
}
