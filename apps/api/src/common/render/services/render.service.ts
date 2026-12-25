import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Injectable } from '@nestjs/common';
import { Resvg } from '@resvg/resvg-js';
import { RenderFailedException } from '@common/render/exceptions/render.failed.exception';
import type { IRenderCard } from '@common/render/interfaces/render.interface';
import { cardSvg } from '@common/render/utils/render.card.util';

// The same depth from src/ and dist/: apps/api/assets.
const assets = new URL('../../../../assets/', import.meta.url);
const asset = (file: string): string => fileURLToPath(new URL(file, assets));

/** Renders the card of a day or a week: an SVG whose text resvg shapes with the bundled fonts and rasterises to PNG. */
@Injectable()
export class RenderService {
    private readonly marks = {
        ink: readFileSync(asset('tis3a-mark-ink.svg'), 'utf8'),
        paper: readFileSync(asset('tis3a-mark-paper.svg'), 'utf8'),
    };
    private readonly font = {
        loadSystemFonts: false,
        fontFiles: [
            asset('fonts/Alexandria-Regular.ttf'),
            asset('fonts/Alexandria-Bold.ttf'),
        ],
    };

    private resvg(card: IRenderCard): Resvg {
        return new Resvg(cardSvg(card, this.marks), { font: this.font });
    }

    /** The card as SVG (text drawn as paths), what the golden test compares. */
    outlined(card: IRenderCard): string {
        return this.resvg(card).toString();
    }

    /** The card as PNG. */
    card(card: IRenderCard): Buffer {
        try {
            return this.resvg(card).render().asPng();
        } catch {
            throw new RenderFailedException();
        }
    }
}
