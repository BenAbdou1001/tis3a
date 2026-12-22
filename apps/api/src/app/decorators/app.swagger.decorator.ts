import { applyDecorators } from '@nestjs/common';
import { ApiOperation, ApiResponse } from '@nestjs/swagger';
import type { ZodType } from 'zod';
import {
    ApiErrorResponse,
    toOpenApiSchema,
} from '@common/response/utils/response.openapi.util';
import { z } from 'zod';

/**
 * Documents a JSON success response
 * @public
 */
export const ApiSuccessResponse = (
    summary: string,
    schema: ZodType,
    status: number,
    shape: 'single' | 'list' | 'paginated' = 'single',
): MethodDecorator => {
    const dataSchema =
        shape === 'list' || shape === 'paginated' ? z.array(schema) : schema;
    const responseSchema =
        shape === 'paginated'
            ? z.object({
                  data: dataSchema,
                  total: z.number().int(),
                  page: z.number().int(),
                  pageSize: z.number().int(),
              })
            : z.object({ data: dataSchema });

    return applyDecorators(
        ApiOperation({ summary }),
        ApiResponse({
            status,
            description: 'Success response.',
            schema: toOpenApiSchema(responseSchema, 'output'),
        }),
        ApiErrorResponse('default'),
    );
};

/**
 * Documents redirects using the actual HTTP response and a shared error
 * envelope.
 * @public
 */
export const ApiRedirectResponse = (summary: string): MethodDecorator =>
    applyDecorators(
        ApiOperation({ summary }),
        ApiResponse({ status: 302, description: 'Redirect response.' }),
        ApiErrorResponse('default'),
    );

/**
 * Documents a PNG image response.
 * @public
 */
export const ApiPngResponse = (summary: string): MethodDecorator =>
    applyDecorators(
        ApiOperation({ summary }),
        ApiResponse({
            status: 200,
            description: 'PNG image.',
            content: {
                'image/png': { schema: { type: 'string', format: 'binary' } },
            },
        }),
        ApiErrorResponse('default'),
    );

/**
 * Documents a JPEG image answer.
 * @public
 */
export const ApiJpegResponse = (summary: string): MethodDecorator =>
    applyDecorators(
        ApiOperation({ summary }),
        ApiResponse({
            status: 200,
            description: 'JPEG image.',
            content: {
                'image/jpeg': { schema: { type: 'string', format: 'binary' } },
            },
        }),
        ApiErrorResponse('default'),
    );

/**
 * Documents empty responses using the actual HTTP status and a shared error
 * envelope.
 * @public
 */
export const ApiNoContentResponse = (
    summary: string,
    status: number,
): MethodDecorator =>
    applyDecorators(
        ApiOperation({ summary }),
        ApiResponse({ status, description: 'No response body.' }),
        ApiErrorResponse('default'),
    );
