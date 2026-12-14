import { Injectable } from '@nestjs/common';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { LocationsDomain } from '@modules/locations/domains/locations.domain';
import type { LocationsCoordinatesRequestDto } from '@modules/locations/dtos/request/locations.coordinates.request.dto';
import type { LocationsPreviewRequestDto } from '@modules/locations/dtos/request/locations.preview.request.dto';
import type { LocationsSearchRequestDto } from '@modules/locations/dtos/request/locations.search.request.dto';
import type { LocationsPlaceResponseDto } from '@modules/locations/dtos/response/locations.place.response.dto';
import type { LocationsPreviewResponseDto } from '@modules/locations/dtos/response/locations.preview.response.dto';
import { LocationsUtil } from '@modules/locations/utils/locations.util';

@Injectable()
export class LocationsHttpService {
    constructor(
        private readonly locationsDomain: LocationsDomain,
        private readonly locationsUtil: LocationsUtil,
    ) {}

    async search(
        { q }: LocationsSearchRequestDto,
        acceptLanguage: string | undefined,
    ): Promise<IResponseReturn<LocationsPlaceResponseDto[]>> {
        const locale = this.locationsUtil.localeOf(acceptLanguage);

        return { data: await this.locationsDomain.search(q, locale) };
    }

    async reverse(
        { lat, lng }: LocationsCoordinatesRequestDto,
        acceptLanguage: string | undefined,
    ): Promise<IResponseReturn<LocationsPlaceResponseDto>> {
        const locale = this.locationsUtil.localeOf(acceptLanguage);

        return { data: await this.locationsDomain.reverse(lat, lng, locale) };
    }

    preview({
        lat,
        lng,
        timezone,
        method,
    }: LocationsPreviewRequestDto): IResponseReturn<LocationsPreviewResponseDto> {
        const { times } = this.locationsDomain.preview(
            lat,
            lng,
            timezone,
            method,
        );

        return {
            data: {
                method,
                methodLabel: this.locationsUtil.methodLabel(method),
                times,
            },
        };
    }
}
