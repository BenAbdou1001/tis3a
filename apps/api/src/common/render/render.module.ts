import { Module } from '@nestjs/common';
import { RenderService } from '@common/render/services/render.service';

@Module({
    providers: [RenderService],
    exports: [RenderService],
})
export class RenderModule {}
