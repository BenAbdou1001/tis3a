import { Injectable } from '@nestjs/common';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { LocationsDomain } from '@modules/locations/domains/locations.domain';
import type { LocationsCoordinatesRequestDto } from '@modules/locations/dtos/request/locations.coordinates.request.dto';
import type { LocationsPreviewRequestDto } from '@modules/locations/dtos/request/locations.preview.request.dto';
import type { LocationsSearchRequestDto } from '@modules/locations/dtos/request/locations.search.request.dto';
import type { LocationsPlaceResponseDto } from '@modules/locations/dtos/response/locations.place.response.dto';
import type { LocationsPreviewResponseDto } from '@modules/locations/dtos/response/locations.preview.response.dto';
import { LocationsUtil } from '@modules/locations/utils/locations.util';
import { UsersDomain } from '@modules/users/domains/users.domain';

@Injectable()
export class LocationsHttpService {
    constructor(
        private readonly locationsDomain: LocationsDomain,
        private readonly locationsUtil: LocationsUtil,
        private readonly usersDomain: UsersDomain,
    ) {}

    private async localeOf(userId: string): Promise<string> {
        const { user } = await this.usersDomain.getOneById(userId);

        return this.locationsUtil.localeOf(user.locale);
    }

    async search(
        userId: string,
        { q }: LocationsSearchRequestDto,
    ): Promise<IResponseReturn<LocationsPlaceResponseDto[]>> {
        const locale = await this.localeOf(userId);

        return { data: await this.locationsDomain.search(q, locale) };
    }

    async reverse(
        userId: string,
        { lat, lng }: LocationsCoordinatesRequestDto,
    ): Promise<IResponseReturn<LocationsPlaceResponseDto>> {
        const locale = await this.localeOf(userId);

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
