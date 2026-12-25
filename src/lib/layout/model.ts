/**
 * Layout of an app, drawn in the layout editor - shared by the adapter and the editor (no imports, no Node APIs).
 *
 * A layout has one variant per display size ("32x8" for the TC001, "52x16" for the TC002, ...). Each variant is a
 * list of elements with a box in pixels; the adapter turns the variant into a region layout (TC002) or into a
 * classic app with draw commands (devices without region layouts, e.g. TC001).
 */

export const LAYOUT_VERSION = 1;

/** Maximum number of elements of one variant (region layouts of the device allow 16 regions) */
export const MAX_ELEMENTS = 16;

/** Display sizes the editor always offers (other sizes are added when a device reports them) */
export const STANDARD_SIZES: ReadonlyArray<{ width: number; height: number; label: string }> = [
    { width: 32, height: 8, label: 'TC001 (32×8)' },
    { width: 52, height: 16, label: 'TC002 (52×16)' },
];

export type ElementType = 'text' | 'icon' | 'progress' | 'chart' | 'rect' | 'line';

/**
 * Where the value of an element comes from:
 * - static: the value entered in the editor
 * - state: a state of ioBroker (oids)
 * - history: values of a history adapter instance (charts only)
 * - app: the value the app type has anyway (custom app: formatted value, history app: chart data, expert app: its inputs)
 * - input: an own input state below the instance (expert apps only): <namespace>.apps.<app>.layout.<elementId>
 */
export type ValueSource = 'static' | 'state' | 'history' | 'app' | 'input';

export type Align = 'start' | 'center' | 'end';
export type TextCase = 'inherit' | 'upper' | 'asTyped';
/** auto: scrolls if the text does not fit (TC002), never: always still, always: scrolls (TC001: the main text) */
export type ScrollOption = 'auto' | 'never' | 'always';

/** [x, y, width, height] in pixels of the variant */
export type Box = [number, number, number, number];

/** Overrides of an element if its value is below / above a limit */
export interface ThresholdRule {
    value: number;
    color?: string;
    icon?: string;
}

export interface Thresholds {
    below?: ThresholdRule;
    above?: ThresholdRule;
}

interface ElementBase {
    /** unique within the layout (same id in all variants = same element, e.g. the same input state) */
    id: string;
    type: ElementType;
    box: Box;
    /** '#RRGGBB' */
    color?: string;
}

export interface TextElement extends ElementBase {
    type: 'text';
    source: 'static' | 'state' | 'app' | 'input';
    /** %s / %u = value / unit of oids[0], {1} {2} ... = value of oids[0], oids[1] ... ({u1} = unit) */
    text: string;
    oids?: string[];
    /** decimals of numbers (default: as delivered) */
    decimals?: number;
    font?: string;
    align?: Align;
    valign?: Align;
    scroll?: ScrollOption;
    /** scroll speed in percent of the default of the device (undefined: setting of the device) */
    speed?: number;
    textCase?: TextCase;
    thresholds?: Thresholds;
}

export interface IconElement extends ElementBase {
    type: 'icon';
    source: 'static' | 'state' | 'app' | 'input';
    /** icon id (static source) */
    icon: string;
    /** state with the icon id (source state) or the value for the thresholds (source static) */
    oid?: string;
    thresholds?: Thresholds;
}

export interface ProgressElement extends ElementBase {
    type: 'progress';
    source: 'static' | 'state' | 'app' | 'input';
    value?: number;
    oid?: string;
    /** value range, mapped to 0..100 % (default 0..100) */
    min?: number;
    max?: number;
    trackColor?: string;
    thresholds?: Thresholds;
}

export interface ChartElement extends ElementBase {
    type: 'chart';
    source: 'history' | 'state' | 'app' | 'input';
    chartType: 'line' | 'bar';
    /** source history: history instance (e.g. history.0) and settings like the history apps */
    historyInstance?: string;
    oid?: string;
    mode?: 'last' | 'aggregate';
    aggregation?: 'average' | 'min' | 'max' | 'count';
    /** seconds */
    step?: number;
    /** number of values (default: one per column, max. 128) */
    count?: number;
    /** fixed range - both or none (autoscale) */
    min?: number;
    max?: number;
}

export interface ShapeElement extends ElementBase {
    type: 'rect' | 'line';
    /** rect: filled */
    fill?: boolean;
    /** line: from top right to bottom left instead of top left to bottom right */
    flip?: boolean;
}

export type LayoutElement = TextElement | IconElement | ProgressElement | ChartElement | ShapeElement;

export interface LayoutVariant {
    /** background color ('#RRGGBB') - ignored if effect is set */
    background?: string;
    /** background effect of the device */
    effect?: string;
    /** weather overlay of the device */
    overlay?: string;
    /** font of all still texts on devices without region layouts (they have one font per page) */
    font?: string;
    elements: LayoutElement[];
}

export interface AppLayout {
    version: number;
    /** key: "<width>x<height>" */
    variants: Record<string, LayoutVariant>;
}

/**
 * Key of a variant for a display size
 *
 * @param width - display width in pixels
 * @param height - display height in pixels
 */
export function sizeKey(width: number, height: number): string {
    return `${width}x${height}`;
}

/**
 * Size of a variant key ("52x16" -> 52, 16), undefined for invalid keys
 *
 * @param key - variant key
 */
export function parseSizeKey(key: string): { width: number; height: number } | undefined {
    const match = /^(\d{1,4})x(\d{1,4})$/.exec(key);
    if (!match) {
        return undefined;
    }
    const width = Number(match[1]);
    const height = Number(match[2]);
    return width > 0 && height > 0 ? { width, height } : undefined;
}

/**
 * The layout has at least one variant with at least one element (or a background) - then it replaces the classic app
 *
 * @param layout - layout of the app (may be anything from the configuration)
 */
export function hasLayout(layout: unknown): layout is AppLayout {
    if (!layout || typeof layout !== 'object') {
        return false;
    }
    const variants = (layout as AppLayout).variants;
    if (!variants || typeof variants !== 'object') {
        return false;
    }
    return Object.entries(variants).some(
        ([key, v]) =>
            !!parseSizeKey(key) &&
            !!v &&
            ((Array.isArray(v.elements) && v.elements.length > 0) || !!v.background || !!v.effect),
    );
}

/** Characters allowed in element ids (they are part of state ids) */
export const ELEMENT_ID_PATTERN = /^[A-Za-z0-9_-]{1,32}$/;

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/;

function color(value: unknown): string | undefined {
    return typeof value === 'string' && HEX_COLOR.test(value.trim()) ? value.trim().toUpperCase() : undefined;
}

function int(value: unknown, fallback: number): number {
    const n = Number(value);
    return Number.isFinite(n) ? Math.round(n) : fallback;
}

function optNumber(value: unknown): number | undefined {
    if (value === null || value === undefined || value === '') {
        return undefined;
    }
    const n = Number(value);
    return Number.isFinite(n) ? n : undefined;
}

function str(value: unknown): string {
    if (typeof value === 'string') {
        return value;
    }
    return typeof value === 'number' || typeof value === 'boolean' ? String(value) : '';
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
    return allowed.includes(value as T) ? (value as T) : fallback;
}

function thresholds(value: unknown): Thresholds | undefined {
    if (!value || typeof value !== 'object') {
        return undefined;
    }
    const result: Thresholds = {};
    for (const key of ['below', 'above'] as const) {
        const rule = (value as Record<string, unknown>)[key] as Record<string, unknown> | undefined;
        const limit = optNumber(rule?.value);
        if (rule && limit !== undefined) {
            result[key] = { value: limit };
            const c = color(rule.color);
            if (c) {
                result[key].color = c;
            }
            if (typeof rule.icon === 'string' && rule.icon.trim()) {
                result[key].icon = rule.icon.trim();
            }
        }
    }
    return result.below || result.above ? result : undefined;
}

/**
 * Clamps a box into the display (at least 1x1 pixel)
 *
 * @param box - box of the element
 * @param width - display width
 * @param height - display height
 */
export function clampBox(box: unknown, width: number, height: number): Box {
    const b = Array.isArray(box) ? box : [];
    const w = Math.min(Math.max(int(b[2], 1), 1), width);
    const h = Math.min(Math.max(int(b[3], 1), 1), height);
    const x = Math.min(Math.max(int(b[0], 0), 0), width - w);
    const y = Math.min(Math.max(int(b[1], 0), 0), height - h);
    return [x, y, w, h];
}

/**
 * Checks and cleans one element - invalid values are dropped or replaced by defaults, unknown types give undefined
 *
 * @param raw - element from the configuration
 * @param width - display width of the variant
 * @param height - display height of the variant
 */
export function normalizeElement(raw: unknown, width: number, height: number): LayoutElement | undefined {
    if (!raw || typeof raw !== 'object') {
        return undefined;
    }
    const e = raw as Record<string, unknown>;
    const id = str(e.id).trim();
    if (!ELEMENT_ID_PATTERN.test(id)) {
        return undefined;
    }
    const box = clampBox(e.box, width, height);
    const base = { id, box, ...(color(e.color) ? { color: color(e.color) } : {}) };
    const oids = (Array.isArray(e.oids) ? e.oids : [])
        .map(o => str(o).trim())
        .filter(Boolean)
        .slice(0, 9);
    const oid = str(e.oid).trim() || undefined;
    const th = thresholds(e.thresholds);

    switch (e.type) {
        case 'text': {
            const decimals = optNumber(e.decimals);
            const result: TextElement = {
                ...base,
                type: 'text',
                source: oneOf(e.source, ['static', 'state', 'app', 'input'] as const, 'static'),
                text: str(e.text),
                align: oneOf(e.align, ['start', 'center', 'end'] as const, 'start'),
                valign: oneOf(e.valign, ['start', 'center', 'end'] as const, 'center'),
                scroll: oneOf(e.scroll, ['auto', 'never', 'always'] as const, 'auto'),
                textCase: oneOf(e.textCase, ['inherit', 'upper', 'asTyped'] as const, 'inherit'),
            };
            if (oids.length) {
                result.oids = oids;
            }
            if (decimals !== undefined) {
                result.decimals = Math.min(Math.max(Math.round(decimals), 0), 6);
            }
            if (typeof e.font === 'string' && e.font.trim()) {
                result.font = e.font.trim();
            }
            if (th) {
                result.thresholds = th;
            }
            return result;
        }
        case 'icon': {
            const result: IconElement = {
                ...base,
                type: 'icon',
                source: oneOf(e.source, ['static', 'state', 'app', 'input'] as const, 'static'),
                icon: str(e.icon).trim(),
            };
            if (oid) {
                result.oid = oid;
            }
            if (th) {
                result.thresholds = th;
            }
            return result;
        }
        case 'progress': {
            const result: ProgressElement = {
                ...base,
                type: 'progress',
                source: oneOf(e.source, ['static', 'state', 'app', 'input'] as const, 'static'),
            };
            const value = optNumber(e.value);
            if (value !== undefined) {
                result.value = value;
            }
            if (oid) {
                result.oid = oid;
            }
            const min = optNumber(e.min);
            const max = optNumber(e.max);
            if (min !== undefined && max !== undefined && min < max) {
                result.min = min;
                result.max = max;
            }
            const track = color(e.trackColor);
            if (track) {
                result.trackColor = track;
            }
            if (th) {
                result.thresholds = th;
            }
            return result;
        }
        case 'chart': {
            const result: ChartElement = {
                ...base,
                type: 'chart',
                source: oneOf(e.source, ['history', 'state', 'app', 'input'] as const, 'history'),
                chartType: oneOf(e.chartType, ['line', 'bar'] as const, 'line'),
            };
            if (typeof e.historyInstance === 'string' && e.historyInstance.trim()) {
                result.historyInstance = e.historyInstance.trim();
            }
            if (oid) {
                result.oid = oid;
            }
            result.mode = oneOf(e.mode, ['last', 'aggregate'] as const, 'last');
            if (result.mode === 'aggregate') {
                result.aggregation = oneOf(e.aggregation, ['average', 'min', 'max', 'count'] as const, 'average');
                const step = optNumber(e.step);
                result.step = step !== undefined && step >= 1 ? Math.round(step) : 3600;
            }
            const count = optNumber(e.count);
            if (count !== undefined && count >= 1) {
                result.count = Math.min(Math.round(count), 128);
            }
            const min = optNumber(e.min);
            const max = optNumber(e.max);
            if (min !== undefined && max !== undefined && min < max) {
                result.min = min;
                result.max = max;
            }
            return result;
        }
        case 'rect':
            return { ...base, type: 'rect', fill: e.fill === true };
        case 'line':
            return { ...base, type: 'line', flip: e.flip === true };
        default:
            return undefined;
    }
}

/**
 * Checks and cleans a layout from the configuration: invalid variants and elements are dropped, duplicate element ids
 * within a variant are dropped, at most MAX_ELEMENTS elements per variant
 *
 * @param raw - layout from the configuration
 */
export function normalizeLayout(raw: unknown): AppLayout {
    const layout: AppLayout = { version: LAYOUT_VERSION, variants: {} };
    if (!raw || typeof raw !== 'object') {
        return layout;
    }
    const variants = (raw as Record<string, unknown>).variants;
    if (!variants || typeof variants !== 'object') {
        return layout;
    }
    for (const [key, value] of Object.entries(variants as Record<string, unknown>)) {
        const size = parseSizeKey(key);
        if (!size || !value || typeof value !== 'object') {
            continue;
        }
        const v = value as Record<string, unknown>;
        const ids = new Set<string>();
        const elements: LayoutElement[] = [];
        for (const rawElement of Array.isArray(v.elements) ? v.elements : []) {
            const element = normalizeElement(rawElement, size.width, size.height);
            if (element && !ids.has(element.id) && elements.length < MAX_ELEMENTS) {
                ids.add(element.id);
                elements.push(element);
            }
        }
        const variant: LayoutVariant = { elements };
        const bg = color(v.background);
        if (bg) {
            variant.background = bg;
        }
        for (const key of ['effect', 'overlay', 'font'] as const) {
            if (typeof v[key] === 'string' && v[key].trim()) {
                variant[key] = v[key].trim();
            }
        }
        layout.variants[key] = variant;
    }
    return layout;
}

/**
 * All element ids of a layout with their type (first occurrence) - e.g. for the input states of expert apps
 *
 * @param layout - normalized layout
 */
export function layoutElements(layout: AppLayout): Map<string, LayoutElement> {
    const result = new Map<string, LayoutElement>();
    for (const variant of Object.values(layout.variants)) {
        for (const element of variant.elements) {
            if (!result.has(element.id)) {
                result.set(element.id, element);
            }
        }
    }
    return result;
}

/**
 * Copies a variant to another display size: boxes are moved by the offset (centered) and clamped into the display
 *
 * @param variant - source variant
 * @param from - size of the source
 * @param from.width - width of the source
 * @param from.height - height of the source
 * @param to - target size
 * @param to.width - width of the target
 * @param to.height - height of the target
 */
export function copyVariant(
    variant: LayoutVariant,
    from: { width: number; height: number },
    to: { width: number; height: number },
): LayoutVariant {
    const dx = Math.floor((to.width - from.width) / 2);
    const dy = Math.floor((to.height - from.height) / 2);
    const copy = JSON.parse(JSON.stringify(variant)) as LayoutVariant;
    copy.elements = copy.elements.map(element => ({
        ...element,
        box: clampBox([element.box[0] + dx, element.box[1] + dy, element.box[2], element.box[3]], to.width, to.height),
    }));
    return copy;
}
