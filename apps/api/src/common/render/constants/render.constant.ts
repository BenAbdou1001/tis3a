import type { Prayer, ShareFormat } from '@tis3a/contracts';
import type { IRenderLight } from '@common/render/interfaces/render.interface';

/**
 * Pixel size of each share format: Story 9:16, Post 3:4.
 * @public
 */
export const RenderSizes: Readonly<
    Record<ShareFormat, { width: number; height: number }>
> = {
    story: { width: 1080, height: 1920 },
    post: { width: 1080, height: 1440 },
};

/**
 * The brand's own colours on the card.
 * @public
 */
export const RenderColors = {
    ink: '#0E0E10',
    paper: '#F3F1EC',
    lapis: '#2F45E0',
    white: '#FFFFFF',
} as const;

/**
 * The colours of the things on the desk.
 * @public
 */
export const RenderObjects = {
    violet: '#B49AD6',
    green: '#98C6A4',
    leaf: '#B5D9BD',
    ochre: '#E6BC6C',
    rose: '#E5A3B4',
    cat: '#E9A05A',
    glow: '#FFE39A',
} as const;

/**
 * The room's light after each prayer.
 * @public
 */
export const RenderLights: Readonly<Record<Prayer, IRenderLight>> = {
    fajr: {
        wall: '#F1EAF6',
        sky: '#DCCBEA',
        farHill: '#C3AEDD',
        nearHill: '#A68CC9',
        tree: '#98C6A4',
        sun: { color: '#F2A992', x: 600, y: 935 },
        curtain: '#F5CFC3',
        deskTop: '#EBCFA4',
        deskFront: '#D9B47F',
    },
    dhuhr: {
        wall: '#E9F2F8',
        sky: '#BFDDF1',
        farHill: '#B5D6B4',
        nearHill: '#8DBD93',
        tree: '#98C6A4',
        sun: { color: '#F6D06B', x: 690, y: 722 },
        curtain: '#FFFFFF',
        deskTop: '#EFD6AE',
        deskFront: '#DDBB88',
    },
    asr: {
        wall: '#FBF2DF',
        sky: '#F8DDA5',
        farHill: '#E2BE7E',
        nearHill: '#C79C5C',
        tree: '#98C6A4',
        sun: { color: '#E9A23A', x: 520, y: 800 },
        curtain: '#F3C98B',
        deskTop: '#E8C795',
        deskFront: '#D2A76B',
    },
    maghrib: {
        wall: '#FBE8E1',
        sky: '#F4B7A2',
        farHill: '#C98399',
        nearHill: '#9B5F80',
        tree: '#98C6A4',
        sun: { color: '#DE6450', x: 600, y: 930 },
        curtain: '#E9A3A0',
        deskTop: '#E2B98E',
        deskFront: '#C99668',
    },
    isha: {
        wall: '#2A3060',
        sky: '#12152F',
        farHill: '#262C58',
        nearHill: '#1C2147',
        tree: '#3B4583',
        sun: { color: '#F3F1EC', x: 700, y: 742 },
        curtain: '#4A5290',
        deskTop: '#B98F67',
        // Dark enough for the paper mark.
        deskFront: '#6B4F39',
    },
};

/**
 * The card's Arabic copy.
 * @public
 */
export const RenderCopy = {
    title: 'حصيلة يومي',
    line: 'تركيزٌ هادئ، بعيدًا عن كل ما يشتّت',
    /** Instead of the time, on a day without sessions. */
    rest: 'يوم راحة',
    invite: 'نظّم يومك حول الصلوات',
    weekTitle: 'حصيلة أسبوعي',
    weekInvite: 'نظّم أسبوعك حول الصلوات',
} as const;
