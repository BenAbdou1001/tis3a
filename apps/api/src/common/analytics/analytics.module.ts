import { Module } from '@nestjs/common';
import { AnalyticsService } from '@common/analytics/services/analytics.service';

@Module({
    providers: [AnalyticsService],
    exports: [AnalyticsService],
})
export class AnalyticsModule {}
