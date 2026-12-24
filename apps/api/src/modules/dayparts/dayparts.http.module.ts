import { Module } from '@nestjs/common';
import { DaypartsDomainModule } from '@modules/dayparts/dayparts.domain.module';
import { DaypartsHttpService } from '@modules/dayparts/services/dayparts.http.service';

@Module({
    controllers: [],
    providers: [DaypartsHttpService],
    exports: [DaypartsHttpService],
    imports: [DaypartsDomainModule],
})
export class DaypartsHttpModule {}
