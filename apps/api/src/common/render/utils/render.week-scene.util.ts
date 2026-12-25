import {
    RenderColors,
    RenderLights,
    RenderObjects,
} from '@common/render/constants/render.constant';
import type {
    IRenderCard,
    IRenderLight,
} from '@common/render/interfaces/render.interface';
import {
    box,
    cloud,
    dot,
    line,
    roomSvg,
    shape,
    sleepingCat,
} from '@common/render/utils/render.scene.util';

const { ink, paper, lapis, white } = RenderColors;
const { violet, green, leaf, ochre, rose } = RenderObjects;

/** Every plant and the cat: three stages of seven plants, then the cat. */
const HoursPerStage = 7;
const FullHours = 3 * HoursPerStage;
/** Which plant the next hour helps: scattered, so the desk never looks like a chart. */
const TurnOf = [3, 0, 5, 1, 6, 2, 4];
const PotColors = [rose, white, ochre, violet, white, rose, ochre];
/** A plant that is not full yet is drawn at this size. */
const YoungScale = 0.7;

/** Plants are drawn from the top of their pot up; `scale` keeps their outline as thick as the rest of the card. */
const outline = (scale: number, width = 6): string =>
    `stroke="${ink}" stroke-width="${width / scale}" stroke-linejoin="round" stroke-linecap="round"`;
const part = (d: string, fill: string, scale: number): string =>
    `<path d="${d}" fill="${fill}" ${outline(scale)}/>`;
const stem = (d: string, scale: number, width = 4): string =>
    `<path d="${d}" fill="none" ${outline(scale, width)}/>`;
const oval = (
    [x, y, rx, ry]: readonly [number, number, number, number],
    fill: string,
    scale: number,
    turn = 0,
): string =>
    `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${outline(scale)} transform="rotate(${turn} ${x} ${y})"/>`;
const mirrored = (svg: string): string =>
    `${svg}<g transform="scale(-1 1)">${svg}</g>`;

type Plant = (scale: number, full: boolean) => string;

const broadLeaves: Plant = scale =>
    mirrored(
        part(
            'M0 0 C-14 -72 -58 -102 -86 -96 C-86 -48 -48 -6 0 0 Z',
            green,
            scale,
        ),
    ) +
    part('M0 0 C-32 -62 -22 -126 0 -150 C22 -126 32 -62 0 0 Z', leaf, scale) +
    stem('M0 0 V-100', scale);

const tulip: Plant = (scale, full) =>
    stem('M0 0 V-124', scale, 7) +
    mirrored(
        part(
            'M0 0 C-16 -30 -46 -62 -50 -100 C-20 -84 -2 -44 0 0 Z',
            green,
            scale,
        ),
    ) +
    (full
        ? part(
              'M-30 -172 L-15 -148 L0 -178 L15 -148 L30 -172 C36 -128 20 -112 0 -112 C-20 -112 -36 -128 -30 -172 Z',
              rose,
              scale,
          )
        : oval([0, -134, 13, 22], leaf, scale));

const cactus: Plant = (scale, full) =>
    part('M-26 0 V-116 a26 26 0 0 1 52 0 V0 Z', green, scale) +
    part(
        'M26 -44 H40 V-78 a11 11 0 0 1 22 0 V-40 a18 18 0 0 1 -18 18 H26 Z',
        green,
        scale,
    ) +
    stem('M-8 -30 v-12 M8 -64 v-12 M-8 -98 v-12', scale) +
    (full ? oval([0, -148, 15, 12], rose, scale) : '');

const lemonTree: Plant = (scale, full) =>
    stem('M0 0 V-70', scale, 9) +
    oval([0, -112, 56, 56], leaf, scale) +
    (full
        ? oval([-24, -128, 11, 11], ochre, scale) +
          oval([20, -140, 11, 11], ochre, scale) +
          oval([26, -96, 11, 11], ochre, scale) +
          oval([-14, -88, 11, 11], ochre, scale)
        : stem(
              'M-22 -118 q8 10 16 0 M10 -138 q8 10 16 0 M8 -92 q8 10 16 0',
              scale,
          ));

const blades: Plant = scale =>
    part(
        'M-22 0 C-42 -50 -52 -96 -46 -128 C-20 -100 -8 -50 -6 0 Z',
        leaf,
        scale,
    ) +
    part('M22 0 C42 -56 50 -88 42 -114 C20 -92 8 -48 6 0 Z', leaf, scale) +
    part(
        'M-16 0 C-22 -70 -12 -132 2 -166 C18 -130 24 -66 16 0 Z',
        green,
        scale,
    ) +
    stem('M1 -20 V-116', scale);

const daisy: Plant = (scale, full) =>
    stem('M0 0 C4 -40 -4 -80 0 -116', scale, 7) +
    part(
        'M0 -30 C-20 -58 -48 -62 -60 -56 C-54 -32 -26 -20 0 -30 Z',
        green,
        scale,
    ) +
    part('M0 -50 C18 -76 44 -80 56 -74 C50 -50 26 -40 0 -50 Z', green, scale) +
    (full
        ? [0, 45, 90, 135]
              .map(turn => oval([0, -134, 46, 14], white, scale, turn))
              .join('') + oval([0, -134, 17, 17], ochre, scale)
        : oval([0, -126, 17, 17], leaf, scale));

const lavender: Plant = (scale, full) =>
    stem(
        'M0 0 V-120 M-4 0 C-10 -40 -30 -70 -40 -96 M4 0 C10 -40 30 -70 40 -96',
        scale,
        6,
    ) +
    (full
        ? oval([0, -128, 14, 38], violet, scale) +
          oval([-44, -106, 12, 32], violet, scale, -22) +
          oval([44, -106, 12, 32], violet, scale, 22)
        : oval([0, -124, 9, 20], leaf, scale) +
          oval([-42, -100, 8, 18], leaf, scale, -22) +
          oval([42, -100, 8, 18], leaf, scale, 22));

const plants: readonly Plant[] = [
    broadLeaves,
    tulip,
    cactus,
    lemonTree,
    blades,
    daisy,
    lavender,
];

const sprout =
    part('M0 -24 C-6 -46 -30 -52 -40 -46 C-36 -28 -18 -18 0 -24 Z', leaf, 1) +
    part('M0 -24 C6 -48 26 -58 38 -54 C36 -34 18 -20 0 -24 Z', green, 1) +
    stem('M0 0 V-24', 1, 6);

/** A plant in its pot after so many stages: the pot alone, a sprout, a young plant, a full one. */
function potted(plant: Plant, index: number, stage: number): string {
    const scale = stage === 2 ? YoungScale : 1;
    const color = PotColors[index];
    const grown = [
        '',
        sprout,
        `<g transform="scale(${scale})">${plant(scale, stage === 3)}</g>`,
    ][Math.min(stage, 2)];

    return `<g transform="translate(${112 + index * 143} 1240)"><g transform="translate(0 -96)">${grown}</g>${shape('M-44 -90 H44 L36 0 H-36 Z', color)}${box(-52, -106, 104, 24, 7, color)}${index % 2 ? line('M-40 -46 H40', lapis, 7) : ''}</g>`;
}

/** The view of the wider window: the sun of the prayer (or the moon and its stars) over two hills. */
function wideView(light: IRenderLight, night: boolean): string {
    const { color, x, y } = light.sun;
    const left = x - (night ? 240 : 150);
    const sky = night
        ? dot(left, y, 62, color) +
          dot(left - 26, y - 14, 53, light.sky) +
          dot(160, 660, 4, paper) +
          dot(230, 760, 5, paper) +
          dot(330, 690, 3, paper) +
          dot(700, 670, 4, paper) +
          dot(740, 800, 5, paper) +
          dot(270, 860, 3, paper)
        : dot(left, y, 80, color) +
          cloud(165, 745, 1.1) +
          cloud(600, 720, 0.85) +
          line(
              'M640 846 q12 -14 22 0 q10 -14 22 0 M694 822 q9 -11 17 0 q8 -11 17 0',
              ink,
              4,
          );

    return `<clipPath id="view"><rect x="110" y="612" width="690" height="450" rx="16"/></clipPath><g clip-path="url(#view)"><rect x="110" y="612" width="690" height="450" fill="${light.sky}"/>${sky}<path d="M90 985 C220 890 380 930 500 965 C600 995 700 900 820 910 V1070 H90 Z" fill="${light.farHill}"/><path d="M90 1030 C240 975 380 1020 520 1022 C640 1024 720 985 820 990 V1070 H90 Z" fill="${light.nearHill}"/></g>`;
}

/** The window in three; `inside` sits on its sill. */
function wideFrame(light: IRenderLight, inside: string): string {
    const frameLine = (color: string, edge: number, bar: number): string =>
        `<rect x="110" y="612" width="690" height="450" rx="16" fill="none" stroke="${color}" stroke-width="${edge}"/><path d="M340 612 V1062 M570 612 V1062 M110 770 H800" stroke="${color}" stroke-width="${bar}"/>`;

    return (
        frameLine(ink, 30, 24) +
        frameLine(white, 18, 12) +
        inside +
        box(76, 1062, 758, 24, 10) +
        shape(
            'M58 588 C110 600 130 640 124 760 C120 880 98 960 62 1010 Z',
            light.curtain,
        ) +
        shape(
            'M852 588 C800 600 780 640 786 760 C790 880 812 960 848 1010 Z',
            light.curtain,
        ) +
        line(
            'M80 600 C96 700 90 850 70 960 M830 600 C814 700 820 850 840 960',
            ink,
            4,
        ) +
        line('M34 584 H876', ink, 10) +
        dot(30, 584, 13, lapis) +
        dot(880, 584, 13, lapis)
    );
}

/**
 * The picture of a week: seven plants on the desk, one more step of one of them for each started hour, all in flower at 21.
 * After that the cat comes to sleep at the window. The light is the one of the prayer after which most of the focus was.
 */
export function weekSceneSvg(card: IRenderCard): string {
    const light = RenderLights[card.prayer];
    const started = Math.ceil(card.minutes / 60);
    const hours = Math.min(FullHours, started);
    const stage = (index: number): number =>
        Math.floor(hours / HoursPerStage) +
        (TurnOf.indexOf(index) < hours % HoursPerStage ? 1 : 0);

    return roomSvg(card, {
        glass:
            wideView(light, card.prayer === 'isha') +
            wideFrame(
                light,
                started > FullHours
                    ? `<g transform="translate(-20 0)">${sleepingCat}</g>`
                    : '',
            ),
        shine: 'M250 1168 H740 L830 1278 H290 Z',
        desk: plants
            .map((plant, index) => potted(plant, index, stage(index)))
            .join(''),
    });
}
