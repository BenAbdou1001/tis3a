import {
    RenderColors,
    RenderLights,
    RenderObjects,
    RenderSizes,
} from '@common/render/constants/render.constant';
import type {
    IRenderCard,
    IRenderLight,
} from '@common/render/interfaces/render.interface';

const { ink, paper, lapis, white } = RenderColors;
const { violet, green, leaf, ochre, rose, cat, glow } = RenderObjects;
const Outline = `stroke="${ink}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"`;

export const shape = (d: string, fill: string = white): string =>
    `<path d="${d}" fill="${fill}" ${Outline}/>`;
export const line = (d: string, color: string = ink, width = 6): string =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
/** A thin coloured stick with an ink edge: a pen, an arm of the lamp, the band of the headphones. */
const stick = (d: string, color: string, edge: number, width: number): string =>
    line(d, ink, edge) + line(d, color, width);
export const box = (
    x: number,
    y: number,
    width: number,
    height: number,
    radius: number,
    fill: string = white,
): string =>
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${fill}" ${Outline}/>`;
export const dot = (
    x: number,
    y: number,
    radius: number,
    fill: string,
    edge = 0,
): string =>
    `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}"${edge ? ` stroke="${ink}" stroke-width="${edge}"` : ''}/>`;

/** Where the desk's top edge sits down the card, and the room above it with it. */
export const roomTop = (format: IRenderCard['format']): number =>
    format === 'story' ? 20 : -178;

export const cloud = (x: number, y: number, scale: number): string =>
    `<path transform="translate(${x} ${y}) scale(${scale})" d="M0 0 a20 20 0 0 1 8 -38 a34 34 0 0 1 64 -8 a26 26 0 0 1 34 46 Z" fill="${white}" opacity=".85"/>`;

/** The view: the sun of the prayer (or the moon and its stars) over two hills. */
function view(light: IRenderLight, night: boolean): string {
    const { color, x, y } = light.sun;
    const sky = night
        ? dot(x, y, 62, color) +
          dot(x - 26, y - 14, 53, light.sky) +
          [
              [400, 660, 4],
              [455, 740, 5],
              [520, 680, 3],
              [560, 820, 4],
              [420, 850, 3],
              [790, 660, 4],
              [800, 840, 5],
              [640, 880, 3],
          ]
              .map(([a = 0, b = 0, radius = 0]) => dot(a, b, radius, paper))
              .join('')
        : dot(x, y, 74, color) +
          cloud(395, 735, 1) +
          cloud(705, 884, 0.72) +
          line('M470 830 q12 -14 22 0 q10 -14 22 0', ink, 4);
    const tree = (a: number, b: number, scale: number): string =>
        `<g transform="translate(${a} ${b}) scale(${scale})"><path d="M0 40 V-6" stroke="${night ? paper : ink}" stroke-width="5"/><ellipse cx="0" cy="-34" rx="22" ry="36" fill="${light.tree}"/></g>`;

    return `<clipPath id="view"><rect x="352" y="612" width="494" height="450" rx="16"/></clipPath><g clip-path="url(#view)"><rect x="352" y="612" width="494" height="450" fill="${light.sky}"/>${sky}<path d="M340 985 C440 890 560 930 650 975 C720 1005 790 940 860 930 V1070 H340 Z" fill="${light.farHill}"/><path d="M340 1030 C450 985 560 1030 660 1035 C740 1038 800 1005 860 1010 V1070 H340 Z" fill="${light.nearHill}"/>${tree(745, 985, 1)}${tree(790, 1000, 0.75)}</g>`;
}

/** The window; `inside` sits on its sill, in front of the glass and behind the curtains. */
function frame(light: IRenderLight, inside: string): string {
    const frameLine = (color: string, edge: number, bar: number): string =>
        `<rect x="352" y="612" width="494" height="450" rx="16" fill="none" stroke="${color}" stroke-width="${edge}"/><path d="M599 612 V1062 M352 800 H846" stroke="${color}" stroke-width="${bar}"/>`;

    return (
        frameLine(ink, 30, 24) +
        frameLine(white, 18, 12) +
        inside +
        box(318, 1062, 562, 24, 10) +
        shape(
            'M300 588 C352 600 372 640 366 760 C362 880 340 960 304 1010 Z',
            light.curtain,
        ) +
        shape(
            'M898 588 C846 600 826 640 832 760 C836 880 858 960 894 1010 Z',
            light.curtain,
        ) +
        line(
            'M322 600 C338 700 332 850 312 960 M876 600 C860 700 866 850 886 960',
            ink,
            4,
        ) +
        line('M276 584 H922', ink, 10) +
        dot(272, 584, 13, lapis) +
        dot(926, 584, 13, lapis)
    );
}

/** The wall calendar's sheet; its day and month are text, laid out with the rest of the card's words. */
export const calendar =
    box(934, 676, 116, 128, 10) +
    `<path d="M937 710 V686 a7 7 0 0 1 7 -7 H1040 a7 7 0 0 1 7 7 V710 Z" fill="${lapis}"/>` +
    line('M964 664 V688 M1020 664 V688');

const book = (
    x: number,
    y: number,
    width: number,
    height: number,
    color: string,
): string =>
    box(x, y - height, width, height, 8, color) +
    line(`M${Math.round(x + width * 0.8)} ${y - height + 3} V${y - 3}`, ink, 5);

const lamp = (night: boolean): string =>
    (night
        ? `<path d="M262 938 L96 1278 H640 L352 900 Z" fill="${glow}" opacity=".34"/>`
        : '') +
    shape('M66 1216 a62 20 0 0 1 124 0 Z') +
    stick('M128 1196 L92 1020 L236 890', white, 16, 5) +
    dot(92, 1020, 14, lapis, 5) +
    dot(306, 926, night ? 26 : 24, night ? glow : white, 5) +
    shape(
        'M222 872 L262 838 C318 838 356 868 362 898 L256 944 C232 926 222 900 222 872 Z',
        violet,
    );

const notebook =
    shape(
        'M470 1262 L500 1216 C540 1206 570 1210 596 1222 C622 1210 656 1206 694 1216 L726 1262 C680 1250 630 1252 598 1264 C566 1252 516 1250 470 1262 Z',
    ) +
    line(
        'M596 1222 L598 1262 M514 1234 C540 1228 560 1230 578 1236 M620 1236 C640 1229 664 1228 686 1234',
        ink,
        4,
    ) +
    line('M640 1254 L724 1214', ink, 15) +
    line('M644 1252 L724 1214', ochre);

/** Face down and asleep: the distraction the day went without. */
const phone =
    shape(
        'M770 1252 L788 1222 Q792 1214 802 1214 H894 Q906 1214 902 1224 L888 1252 Q884 1262 872 1262 H778 Q764 1262 770 1252 Z',
    ) +
    line('M770 1258 Q768 1268 780 1268 H870 Q884 1268 890 1254', ink, 5) +
    dot(812, 1228, 5, lapis) +
    dot(830, 1228, 5, ink) +
    line('M850 1196 h13 l-13 -15 h13 M874 1172 h10 l-10 -12 h10', lapis, 5);

const cup =
    shape(
        'M318 1176 H408 V1214 a36 36 0 0 1 -36 38 H354 a36 36 0 0 1 -36 -38 Z',
    ) +
    line('M408 1188 h10 a18 18 0 0 1 0 36 h-14') +
    line(
        'M346 1160 c-9 -13 9 -19 0 -34 M378 1160 c-9 -13 9 -19 0 -34',
        lapis,
        5,
    );

const plant =
    shape(
        'M958 1112 C944 1040 900 1010 872 1016 C872 1064 910 1106 958 1112 Z',
        green,
    ) +
    shape(
        'M958 1112 C972 1040 1016 1010 1044 1016 C1044 1064 1006 1106 958 1112 Z',
        green,
    ) +
    shape(
        'M958 1112 C926 1050 936 986 958 962 C980 986 990 1050 958 1112 Z',
        leaf,
    ) +
    line('M958 1110 V1010', ink, 4) +
    shape('M906 1108 H1010 L996 1208 H920 Z', rose) +
    line('M912 1140 H1004', lapis, 8);

const books =
    book(386, 1204, 206, 40, violet) +
    line('M569 1167 V1201', lapis, 9) +
    book(398, 1164, 184, 36, ochre) +
    `<rect x="427" y="1142" width="63" height="9" rx="4" fill="${white}"/>`;

const pens =
    stick('M648 1130 L636 1040', ochre, 17, 7) +
    stick('M668 1130 L670 1026', lapis, 17, 7) +
    stick('M688 1130 L704 1050', rose, 17, 7) +
    shape('M628 1112 H710 L702 1204 H636 Z') +
    line('M633 1150 H706', lapis, 8);

const clock =
    line('M758 1190 L746 1206 M820 1190 L832 1206') +
    `<circle cx="789" cy="1150" r="50" fill="${white}" ${Outline}/>` +
    line('M756 1106 L742 1094 M822 1106 L836 1094', ink, 10) +
    line('M789 1150 V1120') +
    line('M789 1150 L810 1160', lapis) +
    dot(789, 1150, 6, lapis);

const headphones =
    stick('M428 1102 C424 1016 556 1016 552 1102', white, 16, 5) +
    box(412, 1070, 32, 56, 14, lapis) +
    box(536, 1070, 32, 56, 14, lapis);

const glasses =
    [206, 270]
        .map(
            x =>
                `<circle cx="${x}" cy="1246" r="24" fill="${white}" fill-opacity=".6" ${Outline}/>`,
        )
        .join('') + line('M230 1242 q8 -8 16 0');

export const sleepingCat =
    shape(
        'M668 1062 C650 1010 676 968 716 962 L712 930 L734 946 H756 L778 930 L776 968 C800 990 806 1030 796 1062 Z',
        cat,
    ) +
    stick('M796 1050 C840 1056 838 1010 818 1004', cat, 16, 6) +
    line('M728 966 q6 6 12 0 M754 966 q6 6 12 0', ink, 4) +
    dot(747, 978, 4, lapis);

/** What stands on the desk, back to front, and the hours of focus that bring it: the desk fills with the day. */
const things: readonly { hours: number; svg: string }[] = [
    { hours: 3, svg: books },
    { hours: 6, svg: headphones },
    { hours: 4, svg: pens },
    { hours: 5, svg: clock },
    { hours: 2, svg: plant },
    { hours: 0, svg: notebook + phone },
    { hours: 1, svg: cup },
    { hours: 7, svg: glasses },
];
const CatHours = 8;

/**
 * The room around the desk: the wall, what is at the window, the calendar, the floor, a drawer for the mark, the light on
 * the desk (`shine`, by day) and what stands on it. The open wall is for the words.
 */
export function roomSvg(
    { format, prayer }: IRenderCard,
    { glass, shine, desk }: { glass: string; shine: string; desk: string },
): string {
    const { width, height } = RenderSizes[format];
    const light = RenderLights[prayer];
    const story = format === 'story';
    const top = roomTop(format);
    const floor = height - top - (story ? 150 : 60);

    return `<rect width="${width}" height="${height}" fill="${light.wall}"/><g transform="translate(0 ${top})">${
        glass + calendar
    }<rect x="-10" y="${floor}" width="1100" height="400" fill="${light.farHill}"/>${line(`M-10 ${floor} H1090`)}${box(40, 1278, 300, floor - 1266, 0, light.deskFront)}${
        story ? line('M40 1514 H340') + box(148, 1568, 84, 24, 12) : ''
    }${shape(`M1000 1274 H1040 L1030 ${floor + 14} H1010 Z`, light.deskTop)}<path d="M-10 1168 H1090 V1278 H-10 Z" fill="${light.deskTop}"/>${
        prayer === 'isha'
            ? ''
            : `<path d="${shine}" fill="${white}" opacity=".28"/>`
    }${line('M-10 1168 H1090 M-10 1278 H1090')}${desk}</g>`;
}

/**
 * The picture of a day: a desk at a window. The light is the one of the prayer after which most of the focus was, and each
 * started hour puts one more thing on the desk.
 */
export function sceneSvg(card: IRenderCard): string {
    const light = RenderLights[card.prayer];
    const night = card.prayer === 'isha';
    const hours = Math.ceil(card.minutes / 60);

    return roomSvg(card, {
        glass:
            view(light, night) +
            frame(light, hours >= CatHours ? sleepingCat : ''),
        shine: 'M430 1168 H790 L880 1278 H470 Z',
        desk:
            lamp(night) +
            things
                .filter(thing => hours >= thing.hours)
                .map(({ svg }) => svg)
                .join(''),
    });
}
