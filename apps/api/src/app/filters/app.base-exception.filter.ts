import { Catch, Logger } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import type { IAppErrorResponse } from '@app/interfaces/app.interface';
import {
    captureServerError,
    requestIdOf,
    withRequestId,
} from '@common/observability/utils/observability.sentry.util';

/** Maps every typed application error to the error envelope. */
@Catch(AppBaseException)
export class AppBaseExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(AppBaseExceptionFilter.name);

    catch(exception: AppBaseException, host: ArgumentsHost): void {
        const response = host.switchToHttp().getResponse<Response>();
        if (exception.httpStatus >= 500) {
            this.logger.error(exception.message, exception.rawError);
            captureServerError(
                exception.rawError ?? exception,
                requestIdOf(response),
            );
        }
        const body: IAppErrorResponse = {
            statusCode: exception.statusCode,
            statusCodeKey: exception.statusCodeKey,
            module: exception.module,
            message: exception.message,
            metadata: withRequestId(exception.metadata, response),
        };
        response.status(exception.httpStatus).json(body);
    }
}
