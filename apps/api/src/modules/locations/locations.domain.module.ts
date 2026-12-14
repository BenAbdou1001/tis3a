import { Module } from '@nestjs/common';
import { LocationsDomain } from '@modules/locations/domains/locations.domain';
import { LocationsRepositoryModule } from '@modules/locations/locations.repository.module';
import { LocationsUtil } from '@modules/locations/utils/locations.util';

@Module({
    controllers: [],
    providers: [LocationsDomain, LocationsUtil],
    exports: [LocationsDomain, LocationsUtil],
    imports: [LocationsRepositoryModule],
})
export class LocationsDomainModule {}
