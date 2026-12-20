import { ACCOUNT_EXPORT_FORMATS } from '@tis3a/contracts';
import { z } from 'zod';

/**
 * Validates the query of the account export.
 * @public
 */
export const AccountExportRequestSchema = z.object({
    format: z.enum(ACCOUNT_EXPORT_FORMATS).default('json'),
});

/**
 * Query of the account export.
 * @public
 */
export type AccountExportRequestDto = z.infer<
    typeof AccountExportRequestSchema
>;
