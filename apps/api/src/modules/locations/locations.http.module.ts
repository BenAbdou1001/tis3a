import { Module } from '@nestjs/common';
import { LocationsDomainModule } from '@modules/locations/locations.domain.module';
import { LocationsHttpService } from '@modules/locations/services/locations.http.service';
import { UsersDomainModule } from '@modules/users/users.domain.module';

@Module({
    controllers: [],
    providers: [LocationsHttpService],
    exports: [LocationsHttpService],
    imports: [LocationsDomainModule, UsersDomainModule],
})
export class LocationsHttpModule {}
