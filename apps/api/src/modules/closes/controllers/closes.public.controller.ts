import { Controller, Get, Res } from '@nestjs/common';
import { AppPublic } from '@app/decorators/app.decorator';
import { ApiPngResponse } from '@app/decorators/app.swagger.decorator';
import { Param } from '@common/request/decorators/request.decorator';
import { ClosesShareTokenRequestSchema } from '@modules/closes/dtos/request/closes.share-token.request.dto';
import type { ClosesShareTokenRequestDto } from '@modules/closes/dtos/request/closes.share-token.request.dto';
import type { IClosesImageWriter } from '@modules/closes/interfaces/closes.interface';
import { ClosesHttpService } from '@modules/closes/services/closes.http.service';

@Controller({ version: '1', path: '/share' })
export class ClosesPublicController {
    constructor(private readonly closesHttpService: ClosesHttpService) {}

    /** FR-03: streams the PNG of a signed, unexpired link; a tampered or expired one is 404 `closes.notFound`. */
    @Get('/:token.png')
    @ApiPngResponse(
        'The day card behind a signed share link; tampered, expired or the close undone: 404 closes.notFound',
    )
    @AppPublic({
        reason: 'A share link is opened by anyone it is sent to; its HMAC signature and 15-minute expiry authenticate it',
    })
    async image(
        @Param({ schema: ClosesShareTokenRequestSchema })
        params: ClosesShareTokenRequestDto,
        @Res() response: IClosesImageWriter,
    ): Promise<void> {
        const png = await this.closesHttpService.image(params.token);
        response.setHeader('Content-Type', 'image/png');
        response.setHeader('Cache-Control', 'private, max-age=900');
        response.send(png);
    }
}
