import { AnalyticsModule } from '@common/analytics/analytics.module';
import { RenderModule } from '@common/render/render.module';
import { CacheModule } from '@common/cache/cache.module';
import { GeocodingModule } from '@common/geocoding/geocoding.module';
import { Global, Module } from '@nestjs/common';
import { ClockModule } from '@common/clock/clock.module';
import { DatabaseModule } from '@common/database/database.module';
import { EmailModule } from '@common/email/email.module';
import { PaginationModule } from '@common/pagination/pagination.module';
import { PrayerModule } from '@common/prayer/prayer.module';
import { PushModule } from '@common/push/push.module';
import { SecretModule } from '@common/secret/secret.module';
import { TokenModule } from '@common/token/token.module';
import { WorkerModule } from '@common/worker/worker.module';

@Global()
@Module({
    imports: [
        DatabaseModule,
        PaginationModule,
        SecretModule,
        WorkerModule,
        EmailModule,
        ClockModule,
        PrayerModule,
        TokenModule,
        GeocodingModule,
        PushModule,
        CacheModule,
        RenderModule,
        AnalyticsModule,
    ],
    exports: [
        PaginationModule,
        SecretModule,
        WorkerModule,
        EmailModule,
        ClockModule,
        PrayerModule,
        TokenModule,
        GeocodingModule,
        PushModule,
        CacheModule,
        RenderModule,
        AnalyticsModule,
    ],
})
export class CommonModule {}
