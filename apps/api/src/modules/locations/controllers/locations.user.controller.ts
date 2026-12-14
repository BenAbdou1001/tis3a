import { Controller, Get, Headers } from '@nestjs/common';
import { ApiSuccessResponse } from '@app/decorators/app.swagger.decorator';
import { Query } from '@common/request/decorators/request.decorator';
import type { IResponseReturn } from '@common/response/interfaces/response.interface';
import { LocationsCoordinatesRequestSchema } from '@modules/locations/dtos/request/locations.coordinates.request.dto';
import type { LocationsCoordinatesRequestDto } from '@modules/locations/dtos/request/locations.coordinates.request.dto';
import { LocationsPreviewRequestSchema } from '@modules/locations/dtos/request/locations.preview.request.dto';
import type { LocationsPreviewRequestDto } from '@modules/locations/dtos/request/locations.preview.request.dto';
import { LocationsSearchRequestSchema } from '@modules/locations/dtos/request/locations.search.request.dto';
import type { LocationsSearchRequestDto } from '@modules/locations/dtos/request/locations.search.request.dto';
import { LocationsPlaceResponseSchema } from '@modules/locations/dtos/response/locations.place.response.dto';
import type { LocationsPlaceResponseDto } from '@modules/locations/dtos/response/locations.place.response.dto';
import { LocationsPreviewResponseSchema } from '@modules/locations/dtos/response/locations.preview.response.dto';
import type { LocationsPreviewResponseDto } from '@modules/locations/dtos/response/locations.preview.response.dto';
import { LocationsHttpService } from '@modules/locations/services/locations.http.service';

@Controller({ version: '1', path: '/locations' })
export class LocationsUserController {
    constructor(private readonly locationsHttpService: LocationsHttpService) {}

    @Get('/search')
    @ApiSuccessResponse(
        'Search cities by name (up to 8, cached Nominatim)',
        LocationsPlaceResponseSchema,
        200,
        'list',
    )
    async search(
        @Query({ schema: LocationsSearchRequestSchema })
        query: LocationsSearchRequestDto,
        @Headers('accept-language') acceptLanguage: string | undefined,
    ): Promise<IResponseReturn<LocationsPlaceResponseDto[]>> {
        return this.locationsHttpService.search(query, acceptLanguage);
    }

    @Get('/reverse')
    @ApiSuccessResponse(
        'The city and time zone at coordinates',
        LocationsPlaceResponseSchema,
        200,
    )
    async reverse(
        @Query({ schema: LocationsCoordinatesRequestSchema })
        query: LocationsCoordinatesRequestDto,
        @Headers('accept-language') acceptLanguage: string | undefined,
    ): Promise<IResponseReturn<LocationsPlaceResponseDto>> {
        return this.locationsHttpService.reverse(query, acceptLanguage);
    }

    @Get('/preview')
    @ApiSuccessResponse(
        "Today's five prayer times at a candidate location",
        LocationsPreviewResponseSchema,
        200,
    )
    preview(
        @Query({ schema: LocationsPreviewRequestSchema })
        query: LocationsPreviewRequestDto,
    ): IResponseReturn<LocationsPreviewResponseDto> {
        return this.locationsHttpService.preview(query);
    }
}
