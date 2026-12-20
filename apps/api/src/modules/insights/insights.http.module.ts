import { Module } from '@nestjs/common';
import { InsightsDomainModule } from '@modules/insights/insights.domain.module';
import { InsightsHttpService } from '@modules/insights/services/insights.http.service';

@Module({
    controllers: [],
    providers: [InsightsHttpService],
    exports: [InsightsHttpService],
    imports: [InsightsDomainModule],
})
export class InsightsHttpModule {}
