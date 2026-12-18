import { Controller, HttpCode, Post } from '@nestjs/common';
import { AppPublic } from '@app/decorators/app.decorator';
import { ApiNoContentResponse } from '@app/decorators/app.swagger.decorator';
import { Body } from '@common/request/decorators/request.decorator';
import { SessionsTimerActionRequestSchema } from '@modules/sessions/dtos/request/sessions.timer-action.request.dto';
import type { SessionsTimerActionRequestDto } from '@modules/sessions/dtos/request/sessions.timer-action.request.dto';
import { SessionsHttpService } from '@modules/sessions/services/sessions.http.service';

@Controller({ version: '1', path: '/sessions' })
export class SessionsPublicController {
    constructor(private readonly sessionsHttpService: SessionsHttpService) {}

    @Post('/timer/action')
    @HttpCode(204)
    @AppPublic({
        reason: 'A notification action has no session; its single-use token authenticates it',
    })
    @ApiNoContentResponse(
        "Pause or stop the timer from a reminder's action token (5 min, single use)",
        204,
    )
    async performTimerAction(
        @Body({ schema: SessionsTimerActionRequestSchema })
        body: SessionsTimerActionRequestDto,
    ): Promise<void> {
        return this.sessionsHttpService.performTimerAction(body.token);
    }
}
