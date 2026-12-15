import { Module } from '@nestjs/common';
import { DaysDomainModule } from '@modules/days/days.domain.module';
import { DaysHttpService } from '@modules/days/services/days.http.service';

@Module({
    controllers: [],
    providers: [DaysHttpService],
    exports: [DaysHttpService],
    imports: [DaysDomainModule],
})
export class DaysHttpModule {}
