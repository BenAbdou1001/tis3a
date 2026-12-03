import { Module } from '@nestjs/common';
import { ClockService } from '@common/clock/services/clock.service';

@Module({
    providers: [ClockService],
    exports: [ClockService],
})
export class ClockModule {}
