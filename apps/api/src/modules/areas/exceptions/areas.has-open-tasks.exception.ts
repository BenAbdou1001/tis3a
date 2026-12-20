import { HttpStatus } from '@nestjs/common';
import type { AreaHasOpenTasksMetadata } from '@tis3a/contracts';
import { AppBaseException } from '@app/exceptions/app.base.exception';
import { EnumAreasStatusCodeError } from '@modules/areas/enums/areas.status-code.enum';

/**
 * Raised when an area to archive still has open tasks; `metadata.tasks` lists them.
 * @public
 */
export class AreasHasOpenTasksException extends AppBaseException {
    readonly module = 'areas';
    readonly statusCode = EnumAreasStatusCodeError.hasOpenTasks;
    readonly statusCodeKey = EnumAreasStatusCodeError[this.statusCode];
    readonly httpStatus = HttpStatus.CONFLICT;

    constructor(metadata: AreaHasOpenTasksMetadata) {
        super('The area still has open tasks', {
            metadata: { ...metadata },
        });
    }
}
