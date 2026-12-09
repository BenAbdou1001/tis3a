import { Module } from '@nestjs/common';
import { PrayerService } from '@common/prayer/services/prayer.service';

@Module({
    providers: [PrayerService],
    exports: [PrayerService],
})
export class PrayerModule {}
