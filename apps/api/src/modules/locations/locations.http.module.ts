import { Module } from '@nestjs/common';
import { LocationsDomainModule } from '@modules/locations/locations.domain.module';
import { LocationsHttpService } from '@modules/locations/services/locations.http.service';

@Module({
    controllers: [],
    providers: [LocationsHttpService],
    exports: [LocationsHttpService],
    imports: [LocationsDomainModule],
})
export class LocationsHttpModule {}
