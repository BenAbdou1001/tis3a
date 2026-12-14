import type { InferSelectModel } from 'drizzle-orm';
import type { geocodeCacheTable } from '@modules/locations/tables/locations.geocode-cache.table';

export type ILocationsCache = InferSelectModel<typeof geocodeCacheTable>;

export type ILocationsCacheKind = 'search' | 'reverse';
