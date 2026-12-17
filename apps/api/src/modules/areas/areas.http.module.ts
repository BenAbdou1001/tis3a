import { Module } from '@nestjs/common';
import { AreasDomainModule } from '@modules/areas/areas.domain.module';
import { AreasHttpService } from '@modules/areas/services/areas.http.service';

@Module({
    controllers: [],
    providers: [AreasHttpService],
    exports: [AreasHttpService],
    imports: [AreasDomainModule],
})
export class AreasHttpModule {}
