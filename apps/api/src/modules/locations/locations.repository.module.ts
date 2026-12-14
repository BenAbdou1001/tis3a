import { Module } from '@nestjs/common';
import { LocationsRepository } from '@modules/locations/repositories/locations.repository';

@Module({
    controllers: [],
    providers: [LocationsRepository],
    exports: [LocationsRepository],
    imports: [],
})
export class LocationsRepositoryModule {}
