/**
 * Apps of the app editor: the display is split into areas, each area shows one content or several in turn (values of
 * states, own texts, time, icons, bars, charts). Shared by the adapter and the editor (no imports of Node APIs).
 *
 * An area is turned into the elements of a layout for the content it shows at the moment, so both renderers
 * (region layout and classic app) and the data sources are used unchanged.
 */
import type { Align, Box, LayoutElement, Thresholds } from './model';
import { ELEMENT_ID_PATTERN, MAX_ELEMENTS, clampBox, normalizeElement, parseSizeKey } from './model';
import type { ResolvedElement, ValueContext } from './resolve';
import { resolveElement } from './resolve';
import { textWidth } from './fonts';

export type ContentKind = 'text' | 'iconText' | 'icon' | 'progress' | 'chart';
/** state: value of a state, text: own text, time / date / weekday: clock, input: written by a script, history: chart */
export type ContentSource = 'state' | 'text' | 'time' | 'date' | 'weekday' | 'input' | 'history';
/** auto: scrolls if the text is too long, always, never */
export type ContentScroll = 'auto' | 'always' | 'never';
export type ContentSpeed = 'slow' | 'normal' | 'fast';

export interface AreaContent {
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
    /** show the unit of the state (default true) */
    unit?: boolean;
    decimals?: number;
    color?: string;
    thresholds?: Thresholds;
    icon?: string;
    /** value range of bars */
    min?: number;
    max?: number;
    historyInstance?: string;
    scroll?: ContentScroll;
    speed?: ContentSpeed;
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
const SCROLL_HOLD_MS = 1000;
/** pixels between two runs of a text */
const SCROLL_GAP = 8;

export const MIN_INTERVAL = 2;
export const MAX_INTERVAL = 600;
const MAX_CONTENTS = 12;
const ICON_WIDTH = 8;
const ICON_GAP = 2;

const KINDS: readonly ContentKind[] = ['text', 'iconText', 'icon', 'progress', 'chart'];
const SOURCES: readonly ContentSource[] = ['state', 'text', 'time', 'date', 'weekday', 'input', 'history'];

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
    return allowed.includes(value as T) ? (value as T) : fallback;
}

function text(value: unknown, max = 400): string | undefined {
    return typeof value === 'string' && value !== '' ? value.slice(0, max) : undefined;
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
    const result: AreaContent = {
        id,
        kind: oneOf(c.kind, KINDS, 'text'),
        source: oneOf(c.source, SOURCES, 'state'),
        scroll: oneOf(c.scroll, ['auto', 'always', 'never'] as const, 'auto'),
        speed: oneOf(c.speed, ['slow', 'normal', 'fast'] as const, 'normal'),
        unit: c.unit !== false,
    };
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
    return areas.some(a => a.contents.some(c => c.source === 'time' || c.source === 'date' || c.source === 'weekday'));
}

/**
 * Text of the clock sources
 *
 * @param source - time, date or weekday
 * @param now - date to show
 * @param lang - language of the system
 */
export function clockText(source: 'time' | 'date' | 'weekday', now: Date, lang: string): string {
    const two = (n: number): string => String(n).padStart(2, '0');
    if (source === 'time') {
        return `${two(now.getHours())}:${two(now.getMinutes())}`;
    }
    if (source === 'date') {
        return lang === 'en'
            ? `${two(now.getMonth() + 1)}/${two(now.getDate())}`
            : `${two(now.getDate())}.${two(now.getMonth() + 1)}.`;
    }
    return now.toLocaleDateString(lang || 'en', { weekday: 'long' });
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
            source: content.source === 'input' ? 'input' : 'state',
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
        source: content.source === 'state' || content.source === 'input' ? content.source : 'static',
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
 */
export function resolveArea(
    area: Area,
    content: AreaContent,
    size: string,
    ctx: ValueContext,
    clock: { now: Date; lang: string },
): ResolvedArea {
    const box = area.places[size].box;
    if (content.kind !== 'text' && content.kind !== 'iconText') {
        return { elements: [resolveElement(contentElement(content, box), ctx)], scrollMs: 0 };
    }

    const elements: ResolvedElement[] = [];
    let [x, , w] = box;
    const [, y, , h] = box;
    const element = contentElement(content, box);
    const resolved = resolveElement(element, ctx);
    let value = (resolved.text ?? '').trim();
    if (content.source === 'text') {
        value = content.text ?? '';
    } else if (content.source === 'time' || content.source === 'date' || content.source === 'weekday') {
        value = clockText(content.source, clock.now, clock.lang);
    }
    const shown = `${content.before ?? ''}${value}${content.after ?? ''}`;
    const width = textWidth(shown, 'small');

    let align = area.align;
    if (content.kind === 'iconText' && content.icon && w > ICON_WIDTH + ICON_GAP && h >= ICON_WIDTH) {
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
                icon: content.icon,
            },
            icon: content.icon,
        });
        w -= start - x + offset;
        x = start + offset;
        align = 'start';
    }

    const scrolls = content.scroll === 'always' || (content.scroll !== 'never' && width > w);
    const speed = SCROLL_SPEED[content.speed ?? 'normal'];
    if (shown.trim()) {
        elements.push({
            ...resolved,
            element: {
                ...element,
                box: [x, y, w, h],
                font: 'small',
                align: scrolls || width > w ? 'start' : align,
                scroll: scrolls ? 'always' : 'never',
                speed,
            } as LayoutElement,
            text: shown,
        });
    }
    return {
        elements,
        scrollMs: scrolls
            ? SCROLL_HOLD_MS + Math.ceil(((width + SCROLL_GAP) / ((PIXELS_PER_SECOND * speed) / 100)) * 1000)
            : 0,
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
