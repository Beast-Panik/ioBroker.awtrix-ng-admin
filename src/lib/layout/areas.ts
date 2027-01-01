/**
 * Apps of the app editor: the display is split into areas, each area shows one content or several in turn (values of
 * states, own texts, time, icons, bars, charts). Shared by the adapter and the editor (no imports of Node APIs).
 *
 * An area is turned into the elements of a layout for the content it shows at the moment, so both renderers
 * (region layout and classic app) and the data sources are used unchanged.
 */
import type { DrawCommand } from 'awtrix-ng-api';
import type { Align, Box, LayoutElement, TextElement, Thresholds } from './model';
import { ELEMENT_ID_PATTERN, MAX_ELEMENTS, clampBox, normalizeElement, parseSizeKey } from './model';
import type { ResolvedElement, StateInfo, ValueContext } from './resolve';
import { resolveElement } from './resolve';
import { fontMetrics, textWidth } from './fonts';
import { cutPieces, fitsDoubled } from './render';
import { glyphRows } from './glyphs';
import type { ClockKind, ClockOptions, ClockSource, TextPart } from './clock';
import {
    CLOCK_KINDS,
    clockCommands,
    clockText,
    drawnWidth,
    normalizeClockOptions,
    canDraw,
    partCommands,
    partsWidth,
    timeParts,
} from './clock';
import type { TimerText } from './timer';
import { formatLeft, secondsLeft } from './timer';

export type ContentKind = 'text' | 'iconText' | 'icon' | 'progress' | 'chart' | ClockKind;
/**
 * state: value of a state, text: own text, time / date / weekday: clock, timer: running timer of Alexa,
 * input: written by a script, history: chart
 */
export type ContentSource = 'state' | 'text' | 'time' | 'date' | 'weekday' | 'timer' | 'input' | 'history';
/** auto: scrolls if the text is too long, always, never */
export type ContentScroll = 'auto' | 'always' | 'never';
export type ContentSpeed = 'slow' | 'normal' | 'fast';
/** auto: as large as the area allows, small: 5 pixels, bold: 5 pixels with wide digits, medium: 8 pixels, large: 10 pixels high */
export type ContentSize = 'auto' | 'small' | 'bold' | 'medium' | 'large';

/** Text before / after a value: as large as the value, or small at its bottom or top */
export type PartSize = 'same' | 'bottom' | 'top';

/** The options of ClockOptions belong to the sources time, date and weekday */
export interface AreaContent extends ClockOptions {
    /** unique within the app (part of the state id of the source input) */
    id: string;
    kind: ContentKind;
    source: ContentSource;
    /** source state / history */
    oid?: string;
    /** source text */
    text?: string;
    /** shown before / after the value */
    before?: string;
    after?: string;
    /** own colors of these texts (missing = color of the value) */
    beforeColor?: string;
    afterColor?: string;
    beforeSize?: PartSize;
    afterSize?: PartSize;
    /** show the unit of the state (default true) */
    unit?: boolean;
    decimals?: number;
    /** source state: minutes after which a value that was not written again is not shown anymore */
    maxAge?: number;
    color?: string;
    thresholds?: Thresholds;
    icon?: string;
    /** value range of bars */
    min?: number;
    max?: number;
    historyInstance?: string;
    scroll?: ContentScroll;
    speed?: ContentSpeed;
    size?: ContentSize;
    /** source timer: shown text (default left) */
    timerText?: TimerText;
}

export interface AreaPlace {
    box: Box;
    /** the area is not shown on displays of this size */
    hidden?: boolean;
}

export interface Area {
    id: string;
    /** seconds each content is shown (scrolling texts always run through once) */
    interval: number;
    align: Align;
    contents: AreaContent[];
    /** key: "<width>x<height>" */
    places: Record<string, AreaPlace>;
}

/** Percent of the scroll speed of the device (100 = 21 pixels per second) */
export const SCROLL_SPEED: Readonly<Record<ContentSpeed, number>> = { slow: 50, normal: 100, fast: 200 };
const PIXELS_PER_SECOND = 21;
/** pause of the device before a text starts to move */
export const SCROLL_HOLD_MS = 1000;
/** pixels between two runs of a text */
export const SCROLL_GAP = 8;

/**
 * Pixels per second of a scrolling text
 *
 * @param percent - speed in percent of the default speed
 */
export function pixelsPerSecond(percent = 100): number {
    return (PIXELS_PER_SECOND * percent) / 100;
}

export const MIN_INTERVAL = 2;
export const MAX_INTERVAL = 600;
const MAX_CONTENTS = 12;
/** One week */
const MAX_AGE_MINUTES = 10_080;
/** Shown instead of an outdated value */
const OUTDATED_VALUE = '--';
export const ICON_WIDTH = 8;
const ICON_GAP = 2;

const KINDS: readonly ContentKind[] = ['text', 'iconText', 'icon', 'progress', 'chart'];
/** Font of medium texts */
const MEDIUM_FONT = 'matrix-chunky8x6';
/** Small font with wide digits, drawn by the adapter */
const BOLD_FONT = 'bold';
const SOURCES: readonly ContentSource[] = ['state', 'text', 'time', 'date', 'weekday', 'timer', 'input', 'history'];

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
    return allowed.includes(value as T) ? (value as T) : fallback;
}

function text(value: unknown, max = 400): string | undefined {
    return typeof value === 'string' && value !== '' ? value.slice(0, max) : undefined;
}

/** The source is the clock of the system */
export function isClockSource(source: ContentSource): source is ClockSource {
    return source === 'time' || source === 'date' || source === 'weekday';
}

/** The kind is drawn from the time or date */
export function isClockKind(kind: ContentKind): kind is ClockKind {
    return !KINDS.includes(kind);
}

/** The content changes every second */
export function ticks(content: AreaContent): boolean {
    if (content.source === 'timer') {
        return content.kind === 'progress' || (content.kind !== 'icon' && (content.timerText ?? 'left') === 'left');
    }
    if (content.source !== 'time' || content.kind === 'icon') {
        return false;
    }
    return content.kind === 'seconds' || !!content.seconds || (content.kind !== 'binary' && !!content.blink);
}

/** Time from which on the value of a content is outdated (undefined: never) */
function outdatedAt(content: AreaContent, state: StateInfo | undefined): number | undefined {
    const applies = content.source === 'state' && (content.kind === 'text' || content.kind === 'iconText');
    return applies && content.maxAge && state?.ts ? state.ts + content.maxAge * 60_000 : undefined;
}

/**
 * The value of a content is too old to be shown, see maxAge
 *
 * @param content - the content
 * @param state - its state
 * @param now - current time
 */
export function isOutdated(content: AreaContent, state: StateInfo | undefined, now: number): boolean {
    const at = outdatedAt(content, state);
    return at !== undefined && now >= at;
}

function normalizeContent(raw: unknown): AreaContent | undefined {
    if (!raw || typeof raw !== 'object') {
        return undefined;
    }
    const c = raw as Record<string, unknown>;
    const id = typeof c.id === 'string' ? c.id.trim() : '';
    if (!ELEMENT_ID_PATTERN.test(id)) {
        return undefined;
    }
    const source = oneOf(c.source, SOURCES, 'state');
    const kinds = isClockSource(source) ? [...KINDS, ...CLOCK_KINDS[source]] : KINDS;
    const result: AreaContent = {
        id,
        kind: oneOf(c.kind, kinds, 'text'),
        source,
        scroll: oneOf(c.scroll, ['auto', 'always', 'never'] as const, 'auto'),
        speed: oneOf(c.speed, ['slow', 'normal', 'fast'] as const, 'normal'),
        unit: c.unit !== false,
        ...(isClockSource(source) ? normalizeClockOptions(c) : {}),
    };
    if (['small', 'bold', 'medium', 'large'].includes(c.size as string)) {
        result.size = c.size as ContentSize;
    }
    if (source === 'state' && typeof c.maxAge === 'number' && c.maxAge > 0) {
        result.maxAge = Math.min(Math.max(Math.round(c.maxAge), 1), MAX_AGE_MINUTES);
    }
    if (source === 'timer') {
        if (result.kind === 'chart') {
            result.kind = 'text';
        }
        if (c.timerText === 'name' || c.timerText === 'end') {
            result.timerText = c.timerText;
        }
    }
    // colors, limits, decimals and the value range are checked like those of a layout element
    const checked = normalizeElement({ ...c, id, type: 'text', box: [0, 0, 1, 1] }, 1, 1);
    const range = normalizeElement({ ...c, id, type: 'progress', box: [0, 0, 1, 1] }, 1, 1);
    if (checked?.type === 'text') {
        result.color = checked.color;
        result.decimals = checked.decimals;
        result.thresholds = checked.thresholds;
    }
    if (range?.type === 'progress') {
        result.min = range.min;
        result.max = range.max;
    }
    result.oid = text(c.oid)?.trim();
    result.text = text(c.text);
    result.before = text(c.before, 100);
    result.after = text(c.after, 100);
    for (const key of ['before', 'after'] as const) {
        const color = c[`${key}Color`];
        if (typeof color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(color)) {
            result[`${key}Color`] = color.toUpperCase();
        }
        const size = c[`${key}Size`];
        if (size === 'bottom' || size === 'top') {
            result[`${key}Size`] = size;
        }
    }
    result.icon = text(c.icon, 100)?.trim();
    result.historyInstance = text(c.historyInstance, 100)?.trim();
    for (const key of Object.keys(result) as Array<keyof AreaContent>) {
        if (result[key] === undefined) {
            delete result[key];
        }
    }
    return result;
}

/**
 * Checks and cleans the areas of an app: invalid areas and contents are dropped, ids are unique within the app
 *
 * @param raw - areas from the configuration
 */
export function normalizeAreas(raw: unknown): Area[] {
    const areas: Area[] = [];
    const areaIds = new Set<string>();
    const contentIds = new Set<string>();
    for (const entry of Array.isArray(raw) ? raw : []) {
        const a = (entry ?? {}) as Record<string, unknown>;
        const id = typeof a.id === 'string' ? a.id.trim() : '';
        if (!ELEMENT_ID_PATTERN.test(id) || areaIds.has(id) || areas.length >= MAX_ELEMENTS) {
            continue;
        }
        const contents: AreaContent[] = [];
        for (const rawContent of Array.isArray(a.contents) ? a.contents : []) {
            const content = normalizeContent(rawContent);
            if (content && !contentIds.has(content.id) && contents.length < MAX_CONTENTS) {
                contentIds.add(content.id);
                contents.push(content);
            }
        }
        const places: Record<string, AreaPlace> = {};
        for (const [key, value] of Object.entries((a.places ?? {}) as Record<string, AreaPlace | null>)) {
            const size = parseSizeKey(key);
            if (size && value && typeof value === 'object') {
                places[key] = {
                    box: clampBox(value.box, size.width, size.height),
                    ...(value.hidden === true ? { hidden: true } : {}),
                };
            }
        }
        const interval = Number(a.interval);
        areaIds.add(id);
        areas.push({
            id,
            interval: Number.isFinite(interval) ? Math.min(Math.max(interval, MIN_INTERVAL), MAX_INTERVAL) : 5,
            align: oneOf(a.align, ['start', 'center', 'end'] as const, 'center'),
            contents,
            places,
        });
    }
    return areas;
}

/** Areas shown on a display of this size (without empty and hidden ones) */
export function visibleAreas(areas: readonly Area[], size: string): Area[] {
    return areas.filter(a => a.contents.length > 0 && a.places[size] && !a.places[size].hidden);
}

/** The app shows the time or date and has to be transferred every minute */
export function usesClock(areas: readonly Area[]): boolean {
    return areas.some(a => a.contents.some(c => isClockSource(c.source)));
}

/** The app shows a running timer */
export function usesTimer(areas: readonly Area[]): boolean {
    return areas.some(a => a.contents.some(c => c.source === 'timer'));
}

/** Element of the layout that reads the value of a content (also used to subscribe the states) */
export function contentElement(content: AreaContent, box: Box = [0, 0, 1, 1]): LayoutElement {
    const base = { id: content.id, box, ...(content.color ? { color: content.color } : {}) };
    if (content.kind === 'icon') {
        return {
            ...base,
            type: 'icon',
            source: 'static',
            icon: content.icon ?? '',
            ...(content.source === 'state' && content.oid ? { oid: content.oid } : {}),
            thresholds: content.thresholds,
        };
    }
    if (content.kind === 'progress') {
        return {
            ...base,
            type: 'progress',
            source: content.source === 'input' || content.source === 'timer' ? 'input' : 'state',
            oid: content.oid,
            min: content.min,
            max: content.max,
            thresholds: content.thresholds,
        };
    }
    if (content.kind === 'chart') {
        return {
            ...base,
            type: 'chart',
            source: content.source === 'history' ? 'history' : content.source === 'input' ? 'input' : 'state',
            chartType: 'bar',
            historyInstance: content.historyInstance,
            oid: content.oid,
            mode: 'last',
        };
    }
    return {
        ...base,
        type: 'text',
        source: content.source === 'state' ? 'state' : ['input', 'timer'].includes(content.source) ? 'input' : 'static',
        text: content.source === 'state' && content.unit !== false ? '%s %u' : '%s',
        oids: content.source === 'state' && content.oid ? [content.oid] : undefined,
        decimals: content.decimals,
        valign: 'center',
        textCase: 'asTyped',
        thresholds: content.thresholds,
    };
}

/** What an area shows at the moment */
export interface ResolvedArea {
    elements: ResolvedElement[];
    /** time one run of the scrolling text takes (0: the text stands still) */
    scrollMs: number;
    /** shown text */
    text?: string;
    /** small: the area is too small for the content, cut: the text is cut off */
    problem?: 'small' | 'cut';
}

/**
 * Parts of a text: the text before, the value (a time has several parts) and the text after it
 *
 * @param content - the content
 * @param value - text of the value
 * @param now - time to show
 * @param small - small parts are drawn small
 */
function textParts(content: AreaContent, value: string, now: Date, small: boolean): TextPart[] {
    const extra = (key: 'before' | 'after'): TextPart => {
        const size = content[`${key}Size`];
        return {
            text: content[key] ?? '',
            color: content[`${key}Color`],
            ...(small && (size === 'bottom' || size === 'top') ? { small: size } : {}),
        };
    };
    return [
        extra('before'),
        ...(content.source === 'time'
            ? timeParts(now, content, small && isSmall(content.secondsSize))
            : [{ text: value }]),
        extra('after'),
    ].filter(part => part.text);
}

/** Text of a timer */
function timerValue(content: AreaContent, ctx: ValueContext, clock: { now: Date; lang: string }): string {
    const { timer } = ctx;
    if (!timer) {
        return '';
    }
    switch (content.timerText) {
        case 'name':
            return timer.label ?? timer.deviceName ?? 'Timer';
        case 'end':
            return clockText('time', new Date(timer.end), clock.lang, {});
        default:
            return formatLeft(secondsLeft(timer, clock.now.getTime()));
    }
}

/** A time or the time left: may be drawn with less space between its digits */
function isDigits(content: AreaContent): boolean {
    return content.source === 'time' || (content.source === 'timer' && (content.timerText ?? 'left') !== 'name');
}

function isSmall(size: PartSize | undefined): boolean {
    return size === 'bottom' || size === 'top';
}

/**
 * Font of a text with small parts: the largest one that fits - undefined if there is no room for characters which are
 * larger than the small ones (then all parts are shown in the same size)
 *
 * @param content - the content
 * @param value - text of the value
 * @param now - time to show
 * @param width - free width
 * @param height - height of the area
 */
function fitSmallParts(
    content: AreaContent,
    value: string,
    now: Date,
    width: number,
    height: number,
): { font: string; scale: number; tight: boolean } | undefined {
    const size = content.size ?? 'auto';
    // measured with two digits for the hour, so the size stays the same all day
    const parts = textParts({ ...content, leadingZero: true }, value, now, true);
    if (size === 'small' || size === 'bold' || !parts.some(part => part.small) || parts.every(part => part.small)) {
        return undefined;
    }
    const styles = [
        ...(size !== 'medium'
            ? [
                  { font: 'small', scale: 2, tight: false },
                  ...(isDigits(content) ? [{ font: 'small', scale: 2, tight: true }] : []),
              ]
            : []),
        { font: MEDIUM_FONT, scale: 1, tight: false },
    ];
    return styles.find(
        style =>
            height >= (style.scale === 2 ? fontMetrics('small').capHeight * 2 : 8) &&
            partsWidth(parts, style) <= width &&
            parts.every(part => canDraw(part.text, part.small ? 'small' : style.font)),
    );
}

/**
 * Elements of an area for one of its contents with the current values
 *
 * @param area - the area
 * @param content - content to show
 * @param size - size of the display, e.g. 52x16
 * @param ctx - values of the states
 * @param clock - current time and language
 * @param clock.now - current time
 * @param clock.lang - language of the system
 * @param clock.once - the page is sent once and not every second
 */
export function resolveArea(
    area: Area,
    content: AreaContent,
    size: string,
    ctx: ValueContext,
    clock: { now: Date; lang: string; once?: boolean },
): ResolvedArea {
    if (clock.once && content.blink && !content.fade) {
        // the colon could be missing all the time
        content = { ...content, blink: undefined };
    }
    const box = area.places[size].box;
    const { timer } = ctx;
    if (content.source === 'timer' && timer) {
        // the seconds left are the value of bars and limits
        const left = secondsLeft(timer, clock.now.getTime());
        ctx = { ...ctx, input: () => left };
        content = { ...content, min: 0, max: Math.max(timer.duration / 1000, 1) };
    }
    if (isClockKind(content.kind)) {
        const commands = clockCommands(content.kind, box, area.align, clock, content);
        return commands
            ? { elements: [{ element: { id: content.id, type: 'draw', box }, commands }], scrollMs: 0 }
            : { elements: [], scrollMs: 0, problem: 'small' };
    }
    if (content.kind !== 'text' && content.kind !== 'iconText') {
        return { elements: [resolveElement(contentElement(content, box), ctx)], scrollMs: 0 };
    }

    const elements: ResolvedElement[] = [];
    let [x, , w] = box;
    const [, y, , h] = box;
    const element = contentElement(content, box);
    let resolved = resolveElement(element, ctx);
    let value = (resolved.text ?? '').trim();
    if (content.source === 'text') {
        value = content.text ?? '';
    } else if (isEmptyInput(content, ctx)) {
        value = '';
    } else if (content.source === 'timer') {
        value = timerValue(content, ctx, clock);
    } else if (isClockSource(content.source)) {
        value = clockText(content.source, clock.now, clock.lang, content);
    } else if (content.oid && isOutdated(content, ctx.state(content.oid), clock.now.getTime())) {
        // without a unit and without the color of a limit
        value = OUTDATED_VALUE;
        content = { ...content, after: undefined };
        resolved = { ...resolved, color: content.color ?? '#FFFFFF' };
    }
    const shown = `${content.before ?? ''}${value}${content.after ?? ''}`;
    const small = textWidth(shown, 'small');
    const hasIcon = content.kind === 'iconText' && !!content.icon && w > ICON_WIDTH + ICON_GAP && h >= ICON_WIDTH;
    const room = hasIcon ? w - ICON_WIDTH - ICON_GAP : w;
    // a text that changes every second would start again and again, so it does not scroll
    const moving = ticks(content) ? 'never' : (content.scroll ?? 'auto');
    const wanted = content.size ?? 'auto';
    const wantsDouble = moving !== 'always' && (wanted === 'auto' || wanted === 'large');
    // a time that is too wide in double size is drawn with less space between its digits
    const mini = moving === 'always' ? undefined : fitSmallParts(content, value, clock.now, room, h);
    const tight = mini
        ? mini.tight
        : wantsDouble &&
          isDigits(content) &&
          h >= 10 &&
          !fitsDoubled(shown, room, h) &&
          drawnWidth(shown, 'small', 2, true) <= room;
    const doubled = mini ? mini.scale === 2 : tight || (wantsDouble && fitsDoubled(shown, room, h));
    const fitsMedium = h >= 8 && (moving !== 'never' || textWidth(shown, MEDIUM_FONT) <= room);
    // a text that always scrolls uses the large font of the device if there is room
    const medium =
        !doubled &&
        (!!mini || fitsMedium) &&
        (!!mini || wanted === 'medium' || wanted === 'large' || (wanted === 'auto' && moving === 'always' && h >= 10));
    // wide digits only if the whole text fits, else the small font (which may scroll)
    const bold =
        wanted === 'bold' &&
        moving !== 'always' &&
        drawnWidth(shown, BOLD_FONT) <= room &&
        [...shown].every(char => char === ' ' || !!glyphRows(BOLD_FONT, char)?.length);
    const font = medium ? MEDIUM_FONT : bold ? BOLD_FONT : 'small';
    const parts = textParts(content, value, clock.now, !!mini);
    const drawnParts = partsWidth(parts, { font, scale: doubled ? 2 : 1, tight });
    const width = mini
        ? drawnParts
        : tight
          ? drawnWidth(shown, 'small', 2, true)
          : doubled
            ? small * 2
            : textWidth(shown, font);

    let align = area.align;
    if (hasIcon) {
        const offset = ICON_WIDTH + ICON_GAP;
        const free = w - offset - width;
        // icon and text are aligned together
        const start = free <= 0 || align === 'start' ? x : align === 'end' ? x + free : x + Math.floor(free / 2);
        elements.push({
            element: {
                id: `${content.id}-i`,
                type: 'icon',
                box: [start, y + Math.floor((h - ICON_WIDTH) / 2), ICON_WIDTH, ICON_WIDTH],
                source: 'static',
                icon: content.icon ?? '',
            },
            icon: content.icon,
        });
        w -= start - x + offset;
        x = start + offset;
        align = 'start';
    }

    const scrolls = moving === 'always' || (moving !== 'never' && width > w);
    const speed = SCROLL_SPEED[content.speed ?? 'normal'];
    const colored = parts.some(part => part.color !== undefined);
    // small parts, wide digits, parts with their own colors and blinking colons: drawn by the adapter
    const drawn =
        !scrolls &&
        (!!mini ||
            tight ||
            bold ||
            (content.source === 'time' && !!content.blink) ||
            (colored && parts.every(part => canDraw(part.text, font))));
    if (drawn) {
        const scale = doubled ? 2 : 1;
        const free = w - drawnParts;
        const draw = (shownParts: TextPart[]): DrawCommand[] =>
            partCommands([x, y, w, h], shownParts, {
                x: free <= 0 || align === 'start' ? 0 : align === 'end' ? free : Math.floor(free / 2),
                top: Math.floor((h - fontMetrics(font).capHeight * scale) / 2),
                color: resolved.color ?? '#FFFFFF',
                font,
                scale,
                tight,
            });
        elements.push({
            element: { id: content.id, type: 'draw', box: [x, y, w, h] },
            commands: draw(parts.map(part => (part.pulse ? { ...part, color: null } : part))),
        });
        if (parts.some(part => part.pulse)) {
            elements.push({
                element: { id: `${content.id}-p`, type: 'draw', box: [x, y, w, h] },
                commands: draw(parts.map(part => (part.pulse ? part : { ...part, color: null }))),
                pulse: clock.once ? 'loop' : clock.now.getSeconds() % 2 ? 'down' : 'up',
            });
        }
    } else if (shown.trim()) {
        elements.push({
            ...resolved,
            element: {
                ...element,
                box: [x, y, w, h],
                font,
                align: scrolls || width > w ? 'start' : align,
                scroll: scrolls ? 'always' : 'never',
                speed,
                ...(doubled ? { scale: 2 } : {}),
            } as LayoutElement,
            text: shown,
            ...(colored && !doubled
                ? { pieces: parts.map(part => ({ text: part.text, color: part.color ?? resolved.color ?? '#FFFFFF' })) }
                : {}),
        });
    }
    return {
        elements,
        scrollMs: scrolls ? SCROLL_HOLD_MS + Math.ceil(((width + SCROLL_GAP) / pixelsPerSecond(speed)) * 1000) : 0,
        text: shown,
        ...(drawn && drawnParts > w ? { problem: 'cut' as const } : {}),
    };
}

/**
 * Time a content is shown before the next one: the interval of the area, scrolling texts run through completely
 *
 * @param area - the area
 * @param scrollMs - time of one run (0: the text stands still)
 */
export function contentDuration(area: Pick<Area, 'interval'>, scrollMs: number): number {
    const interval = area.interval * 1000;
    return scrollMs > 0 ? Math.ceil(interval / scrollMs) * scrollMs : interval;
}

/** What an area shows and since when (kept by the caller) */
export interface AreaState {
    index: number;
    /** time the content was shown first */
    since: number;
    /** shown text and the time of its last change (undefined: never changed) */
    text?: string;
    changed?: number;
}

export interface Page {
    elements: ResolvedElement[];
    /** time of the next change of a content (undefined: nothing to change) */
    next?: number;
    /** the page waits until its scrolling texts have run through once */
    wait: boolean;
    /** parts the display cannot show (English, for lastError) */
    warnings: string[];
}

/**
 * Content written by a script which has no value (yet) or timer that is not running - it is left out as long as the
 * area has other contents
 */
function isEmptyInput(content: AreaContent, ctx: ValueContext): boolean {
    if (content.source === 'timer') {
        return !ctx.timer;
    }
    const value = content.source === 'input' ? ctx.input(content.id) : 0;
    return value === undefined || value === null || value === '';
}

function shorten(value: string, width: number): string {
    let result = value;
    while (result && textWidth(result, 'small') > width) {
        result = [...result].slice(0, -1).join('');
    }
    return result.trimEnd();
}

/**
 * Devices without region layouts scroll one text only, across the whole display: a scrolling text has to fill the
 * display (apart from an icon at its left), all others are shortened to their area
 *
 * @param elements - elements of the page
 * @param width - width of the display
 */
function classicTexts(elements: ResolvedElement[], width: number): { elements: ResolvedElement[]; warnings: string[] } {
    const warnings: string[] = [];
    let scrolling = false;
    const result = elements.map(r => {
        const e = r.element as TextElement;
        if (e.type !== 'text' || !r.text) {
            return r;
        }
        const full = e.box[0] <= ICON_WIDTH + ICON_GAP && e.box[0] + e.box[2] === width;
        if (e.scroll === 'always' && full && !scrolling) {
            scrolling = true;
            return { ...r, element: { ...e, font: 'small' } };
        }
        // the app has one font for all texts, so a still text in another font is drawn
        if (e.font === MEDIUM_FONT && textWidth(r.text, MEDIUM_FONT) <= e.box[2] && canDraw(r.text, MEDIUM_FONT)) {
            const free = e.box[2] - drawnWidth(r.text, MEDIUM_FONT);
            return {
                element: { id: e.id, type: 'draw' as const, box: e.box },
                commands: partCommands(e.box, r.pieces ?? [{ text: r.text }], {
                    x: e.align === 'end' ? free : e.align === 'center' ? Math.floor(free / 2) : 0,
                    top: Math.floor((e.box[3] - fontMetrics(MEDIUM_FONT).capHeight) / 2),
                    color: r.color ?? '#FFFFFF',
                    font: MEDIUM_FONT,
                }),
            };
        }
        const text = shorten(r.text, e.box[2]);
        if (text !== r.text.trimEnd()) {
            warnings.push(`"${r.text}" is too long for its area and is cut off`);
        }
        if (r.pieces && canDraw(text, 'small')) {
            const free = e.box[2] - drawnWidth(text);
            return {
                element: { id: e.id, type: 'draw' as const, box: e.box },
                commands: partCommands(e.box, cutPieces(r.pieces, text.length), {
                    x: e.align === 'end' ? free : e.align === 'center' ? Math.floor(free / 2) : 0,
                    top: Math.floor((e.box[3] - fontMetrics('small').capHeight) / 2),
                    color: r.color ?? '#FFFFFF',
                }),
            };
        }
        return { ...r, text, pieces: undefined, element: { ...e, font: 'small', scroll: 'never' as const } };
    });
    return { elements: result, warnings };
}

/**
 * Page of an app at a time: picks the content of each area (and moves on to the next one when its time is over)
 *
 * @param areas - areas of the app
 * @param states - current content of each area (changed by this function)
 * @param options - display, values and time
 * @param options.size - size of the display, e.g. 52x16
 * @param options.regions - the device supports region layouts
 * @param options.ctx - values of the states
 * @param options.now - current time
 * @param options.lang - language of the system
 * @param options.once - the page is sent once (preview, notification)
 */
export function resolvePage(
    areas: readonly Area[],
    states: Map<string, AreaState>,
    options: { size: string; regions: boolean; ctx: ValueContext; now: number; lang: string; once?: boolean },
): Page {
    const { size, regions, ctx, now, lang } = options;
    const clock = { now: new Date(now), lang, once: options.once };
    const page: Page = { elements: [], wait: false, warnings: [] };
    const later = (time: number): void => {
        page.next = page.next === undefined ? time : Math.min(page.next, time);
    };

    for (const area of visibleAreas(areas, size)) {
        const filled = area.contents.filter(c => !isEmptyInput(c, ctx));
        const contents = filled.length ? filled : area.contents.slice(0, 1);
        const state = states.get(area.id) ?? { index: 0, since: now };
        states.set(area.id, state);
        state.index %= contents.length;
        if (!filled.length && contents[0].source === 'timer') {
            state.text = undefined;
            state.changed = undefined;
            continue;
        }

        const [, , , height] = area.places[size].box;
        let resolved = resolveArea(area, contents[state.index], size, ctx, clock);
        if (contents.length > 1 && now >= state.since + contentDuration(area, resolved.scrollMs)) {
            state.index = (state.index + 1) % contents.length;
            state.since = now;
            state.text = undefined;
            state.changed = undefined;
            resolved = resolveArea(area, contents[state.index], size, ctx, clock);
        }
        if (state.text !== undefined && state.text !== resolved.text) {
            // the device starts a changed text again from the beginning
            state.changed = now;
            if (resolved.scrollMs) {
                state.since = now;
            }
        }
        state.text = resolved.text;

        // The page waits for a scrolling text - but not for texts of a rotation or values that change all the time
        let repeat = 0;
        if (resolved.scrollMs && contents.length === 1) {
            const calm = state.changed === undefined ? now : state.changed + resolved.scrollMs;
            if (calm <= now) {
                repeat = 1;
            } else {
                later(calm);
            }
        }
        const current = contents[state.index];
        const old = outdatedAt(current, current.oid ? ctx.state(current.oid) : undefined);
        if (old !== undefined && old > now) {
            later(old);
        }
        if (ticks(current)) {
            later((Math.floor(now / 1000) + 1) * 1000);
        }
        if (resolved.problem) {
            page.warnings.push(
                resolved.problem === 'small'
                    ? `area "${area.id}" is too small for its content`
                    : `"${resolved.text}" is too long for its area and is cut off`,
            );
        }
        page.wait ||= repeat > 0;
        if (contents.length > 1) {
            later(state.since + contentDuration(area, resolved.scrollMs));
        }
        if (height < 5 && resolved.text) {
            page.warnings.push(`area "${area.id}" is too low for a text`);
            continue;
        }
        page.elements.push(
            ...resolved.elements.map(r =>
                resolved.scrollMs && r.element.type === 'text' ? { ...r, element: { ...r.element, repeat } } : r,
            ),
        );
    }

    if (usesClock(areas)) {
        later((Math.floor(now / 60_000) + 1) * 60_000);
    }
    if (!regions) {
        const classic = classicTexts(page.elements, Number(size.split('x')[0]));
        page.elements = classic.elements;
        page.warnings.push(...classic.warnings);
        page.wait &&= page.elements.some(r => r.element.type === 'text' && r.element.scroll === 'always');
    }
    return page;
}
