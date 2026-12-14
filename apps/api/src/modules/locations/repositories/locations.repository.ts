import { Injectable } from '@nestjs/common';
import { and, eq, sql } from 'drizzle-orm';
import { DatabaseService } from '@common/database/services/database.service';
import type { IGeocodingPlace } from '@common/geocoding/interfaces/geocoding.interface';
import type {
    ILocationsCache,
    ILocationsCacheKind,
} from '@modules/locations/interfaces/locations.interface';
import type { ILocationsRepository } from '@modules/locations/interfaces/locations.repository.interface';
import { geocodeCacheTable } from '@modules/locations/tables/locations.geocode-cache.table';

@Injectable()
export class LocationsRepository implements ILocationsRepository {
    constructor(private readonly databaseService: DatabaseService) {}

    async findCache(
        kind: ILocationsCacheKind,
        queryKey: string,
        locale: string,
    ): Promise<ILocationsCache | null> {
        const rows = await this.databaseService.client
            .select()
            .from(geocodeCacheTable)
            .where(
                and(
                    eq(geocodeCacheTable.kind, kind),
                    eq(geocodeCacheTable.queryKey, queryKey),
                    eq(geocodeCacheTable.locale, locale),
                ),
            )
            .limit(1);

        return rows[0] ?? null;
    }

    async upsertCache(
        kind: ILocationsCacheKind,
        queryKey: string,
        locale: string,
        results: IGeocodingPlace[],
    ): Promise<void> {
        await this.databaseService.client
            .insert(geocodeCacheTable)
            .values({ kind, queryKey, locale, results })
            .onConflictDoUpdate({
                target: [
                    geocodeCacheTable.kind,
                    geocodeCacheTable.queryKey,
                    geocodeCacheTable.locale,
                ],
                set: { results, createdAt: sql`now()` },
            });
    }
}
