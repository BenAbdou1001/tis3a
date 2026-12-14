import { sql } from 'drizzle-orm';
import {
    check,
    jsonb,
    pgTable,
    text,
    timestamp,
    unique,
    uuid,
} from 'drizzle-orm/pg-core';
import type { IGeocodingPlace } from '@common/geocoding/interfaces/geocoding.interface';

/** Shared cache of Nominatim answers: public geodata, no user column. */
export const geocodeCacheTable = pgTable(
    'geocode_cache',
    {
        id: uuid('id').primaryKey().defaultRandom(),
        kind: text('kind').notNull(),
        /** Normalised query, or `lat,lng` at 3 decimals. */
        queryKey: text('query_key').notNull(),
        locale: text('locale').notNull(),
        results: jsonb('results').$type<IGeocodingPlace[]>().notNull(),
        createdAt: timestamp('created_at', { withTimezone: true })
            .notNull()
            .defaultNow(),
    },
    table => [
        unique('geocode_cache_kind_query_key_locale_key').on(
            table.kind,
            table.queryKey,
            table.locale,
        ),
        check(
            'geocode_cache_kind_check',
            sql`${table.kind} in ('search', 'reverse')`,
        ),
    ],
);
