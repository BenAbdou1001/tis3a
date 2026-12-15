import { Module } from '@nestjs/common';
import { BlocksDomainModule } from '@modules/blocks/blocks.domain.module';
import { DaysDomain } from '@modules/days/domains/days.domain';
import { DaysUtil } from '@modules/days/utils/days.util';
import { UsersDomainModule } from '@modules/users/users.domain.module';

@Module({
    controllers: [],
    providers: [DaysDomain, DaysUtil],
    exports: [DaysDomain, DaysUtil],
    imports: [UsersDomainModule, BlocksDomainModule],
})
export class DaysDomainModule {}
