import {
    RenderColors,
    RenderCopy,
    RenderSizes,
} from '@common/render/constants/render.constant';
import type {
    IRenderCard,
    IRenderMarks,
} from '@common/render/interfaces/render.interface';
import { roomTop, sceneSvg } from '@common/render/utils/render.scene.util';

/** Opens a line that starts with a number, so it still runs right to left. */
const RightToLeft = '\u200F';
const InviteWidth = 560;
/** The average width of a bold Latin letter, in ems. */
const LetterWidth = 0.6;

/** A number, or the word that carries one, is set large; the unit after it small. */
const big = (value: number | string): string =>
    `<tspan font-size="88" font-weight="700">${value}</tspan>`;

/** One and two are the word itself, 3 to 10 take the plural, more the singular. */
const counted = (
    count: number,
    [one, two, few, many]: readonly [string, string, string, string],
): string =>
    count <= 2
        ? big(count === 1 ? one : two)
        : `${big(count)} ${count <= 10 ? few : many}`;

/** "3 ساعات و30 دقيقة" as text spans, by the Arabic number rules. */
export function timeSpans(minutes: number): string {
    if (!minutes) {
        return big(RenderCopy.rest);
    }
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;

    return [
        hours
            ? counted(hours, [
                  rest ? 'ساعة' : 'ساعة واحدة',
                  'ساعتان',
                  'ساعات',
                  'ساعة',
              ])
            : null,
        rest
            ? counted(rest, ['دقيقة واحدة', 'دقيقتان', 'دقائق', 'دقيقة'])
            : null,
    ]
        .filter(Boolean)
        .join(' و');
}

const text = (
    x: number,
    y: number,
    size: number,
    content: string,
    more = '',
): string =>
    `<text x="${x}" y="${y}" font-size="${size}" ${more}>${content}</text>`;

/** FR-01: the day card: how much the user focused, over a desk at a window (`sceneSvg`), and where to find tis3a. */
export function cardSvg(card: IRenderCard, marks: IRenderMarks): string {
    const { width, height } = RenderSizes[card.format];
    const { ink, paper, lapis } = RenderColors;
    const story = card.format === 'story';
    const night = card.prayer === 'isha';
    const top = roomTop(card.format);
    // The story leaves room for the app's own bar.
    const title = story ? 294 : 120;
    const invite = top + (story ? 1415 : 1385);
    const day = new Date(`${card.date}T00:00:00Z`);
    const month = new Intl.DateTimeFormat('ar', {
        month: 'long',
        timeZone: 'UTC',
    }).format(day);
    // A long address gets smaller instead of leaving the wall.
    const addressSize = Math.min(
        44,
        Math.floor(InviteWidth / (card.address.length * LetterWidth)),
    );
    const mark = Buffer.from(night ? marks.paper : marks.ink);

    return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Alexandria">${sceneSvg(card)}<image x="122" y="${top + (story ? 1326 : 1330)}" width="136" height="136" href="data:image/svg+xml;base64,${mark.toString('base64')}"/><g text-anchor="end" fill="${night ? paper : ink}">${
        text(996, title, 40, RenderCopy.title) +
        text(996, title + 120, 62, RightToLeft + timeSpans(card.minutes)) +
        (card.minutes ? text(996, title + 208, 40, RenderCopy.line) : '') +
        text(950, invite, 44, RenderCopy.invite) +
        text(
            950,
            invite + 71,
            addressSize,
            card.address,
            `font-weight="700" fill="${night ? paper : lapis}"`,
        )
    }</g><g text-anchor="middle" fill="${ink}">${
        text(
            992,
            top + 760,
            48,
            String(day.getUTCDate()),
            'font-weight="700"',
        ) + text(992, top + 788, 25, month)
    }</g></svg>`;
}
