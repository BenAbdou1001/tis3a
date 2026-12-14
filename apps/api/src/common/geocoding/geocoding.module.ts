import { Module } from '@nestjs/common';
import { GeocodingService } from '@common/geocoding/services/geocoding.service';

@Module({
    providers: [GeocodingService],
    exports: [GeocodingService],
})
export class GeocodingModule {}
