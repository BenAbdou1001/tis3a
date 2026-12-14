import type { IGeocodingPlace } from '@common/geocoding/interfaces/geocoding.interface';
import type {
    ILocationsCache,
    ILocationsCacheKind,
} from '@modules/locations/interfaces/locations.interface';

/** The cache holds public geodata shared by every user, so its methods take no `userId`. */
export interface ILocationsRepository {
    findCache(
        kind: ILocationsCacheKind,
        queryKey: string,
        locale: string,
    ): Promise<ILocationsCache | null>;
    /** Inserts or refreshes an entry (new results, `createdAt` reset). */
    upsertCache(
        kind: ILocationsCacheKind,
        queryKey: string,
        locale: string,
        results: IGeocodingPlace[],
    ): Promise<void>;
}
