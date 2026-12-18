import { Module } from '@nestjs/common';
import { CacheService } from '@common/cache/services/cache.service';

@Module({
    providers: [CacheService],
    exports: [CacheService],
})
export class CacheModule {}
