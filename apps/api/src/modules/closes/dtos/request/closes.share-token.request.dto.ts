import { z } from 'zod';

/**
 * Validates the route params of GET /v1/share/:token.png; the signature and expiry are checked by the domain.
 * @public
 */
export const ClosesShareTokenRequestSchema = z
    .object({ token: z.string().min(1).max(200) })
    .strict();

/**
 * Route params of GET /v1/share/:token.png.
 * @public
 */
export type ClosesShareTokenRequestDto = z.infer<
    typeof ClosesShareTokenRequestSchema
>;
