import { Injectable } from '@nestjs/common';
import { SWATCHES } from '@tis3a/contracts';
import type { Swatch } from '@tis3a/contracts';
import type { AreasDto } from '@modules/areas/dtos/areas.dto';
import type {
    IAreas,
    IAreasWithSubCategories,
    ISubCategory,
} from '@modules/areas/interfaces/areas.interface';

@Injectable()
export class AreasUtil {
    /** The least used swatch, first in swatch order on a tie: the first unused one, cycling once all 8 are used. */
    nextSwatch(used: Swatch[]): Swatch {
        const uses = (swatch: Swatch) =>
            used.filter(candidate => candidate === swatch).length;

        return SWATCHES.reduce((best, swatch) =>
            uses(swatch) < uses(best) ? swatch : best,
        );
    }

    /** The ids in their new order once `id` moves to index `position` (clamped to the list). */
    moveTo(ids: string[], id: string, position: number): string[] {
        const others = ids.filter(candidate => candidate !== id);
        others.splice(Math.min(position, others.length), 0, id);

        return others;
    }

    withSubCategories(
        areas: IAreas[],
        subCategories: ISubCategory[],
    ): IAreasWithSubCategories[] {
        return areas.map(area => ({
            ...area,
            subCategories: subCategories.filter(sub => sub.areaId === area.id),
        }));
    }

    mapDto(area: IAreasWithSubCategories): AreasDto {
        return {
            id: area.id,
            name: area.name,
            swatch: area.swatch,
            position: area.position,
            subCategories: area.subCategories.map(({ id, name }) => ({
                id,
                name,
            })),
        };
    }
}
