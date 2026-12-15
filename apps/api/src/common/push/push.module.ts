import { Module } from '@nestjs/common';
import { PushService } from '@common/push/services/push.service';

@Module({
    providers: [PushService],
    exports: [PushService],
})
export class PushModule {}
