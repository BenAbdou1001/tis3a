import { readFileSync } from 'node:fs';
import { Injectable } from '@nestjs/common';
import { Resvg } from '@resvg/resvg-js';
import satori from 'satori';
import { RenderSizes } from '@common/render/constants/render.constant';
import { RenderFailedException } from '@common/render/exceptions/render.failed.exception';
import type { IRenderCard } from '@common/render/interfaces/render.interface';
import { cardTree } from '@common/render/utils/render.card.util';

// The same depth from src/ and dist/: apps/api/assets.
const assets = new URL('../../../../assets/', import.meta.url);
const asset = (file: string): Buffer => readFileSync(new URL(file, assets));

/** Renders the day card: satori lays it out as SVG with the bundled fonts, resvg rasterises it to PNG. */
@Injectable()
export class RenderService {
    private readonly mark = asset('tis3a-mark-paper.svg').toString('utf8');
    private readonly fonts = [
        {
            name: 'Alexandria',
            data: asset('fonts/Alexandria-Regular.ttf'),
            weight: 400 as const,
            style: 'normal' as const,
        },
        {
            name: 'Alexandria',
            data: asset('fonts/Alexandria-Bold.ttf'),
            weight: 700 as const,
            style: 'normal' as const,
        },
        {
            name: 'Geist Mono',
            data: asset('fonts/GeistMono-Medium.ttf'),
            weight: 500 as const,
            style: 'normal' as const,
        },
    ];

    /** The card as SVG (text drawn as paths), what the golden test compares. */
    async cardSvg(card: IRenderCard): Promise<string> {
        const { width, height } = RenderSizes[card.format];

        return satori(
            cardTree(card, this.mark) as Parameters<typeof satori>[0],
            {
                width,
                height,
                fonts: this.fonts,
            },
        );
    }

    /** The card as PNG. */
    async card(card: IRenderCard): Promise<Buffer> {
        try {
            return new Resvg(await this.cardSvg(card)).render().asPng();
        } catch {
            throw new RenderFailedException();
        }
    }
}
