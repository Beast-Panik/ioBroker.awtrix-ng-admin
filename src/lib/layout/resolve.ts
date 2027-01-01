/**
 * Resolves the elements of a layout with the current values: texts with placeholders, colors, icons, progress and
 * chart values. Pure functions - the values come from a context (states, inputs, history data, values of the app).
 */
import type { DrawCommand } from 'awtrix-ng-api';
import type { LayoutElement, TextElement, Thresholds } from './model';
import type { Pulse } from './pulse';
import type { TimerEntry } from './timer';

/** Value and unit of a state */
export interface StateInfo {
    val: unknown;
    unit?: string;
    /** time the state was written the last time */
    ts?: number;
}

/** Values the app type has anyway (source "app") */
export interface AppValues {
    /** formatted text of the app (e.g. custom app: text with the value) */
    text?: string;
    /** text color of the app (e.g. custom app with thresholds) */
    color?: string;
    /** icon of the app (e.g. custom app with thresholds) */
    icon?: string;
    /** numeric value (progress, thresholds) */
    value?: number;
    /** unit of the value */
    unit?: string;
    /** chart values (e.g. history app) */
    chart?: number[];
}

export interface ValueContext {
    /** current value of a state (undefined: unknown / not acknowledged yet) */
    state(oid: string): StateInfo | undefined;
    /** value of the input state of an element (expert apps) */
    input(elementId: string): unknown;
    /** history values of a chart element (source history) */
    history(elementId: string): number[] | undefined;
    /** values of the app (source app) */
    app?: AppValues;
    /** running timer to show (undefined: no timer) */
    timer?: TimerEntry;
    /** formats a number with the configured number format */
    formatNumber(value: number, decimals: number | undefined): string;
}

/** Part of a text with its color */
export interface TextPiece {
    text: string;
    color: string;
}

/** An element with its current values */
export interface ResolvedElement {
    element: LayoutElement;
    /** text elements: text to show */
    text?: string;
    /** color (element color, app color or threshold color) */
    color?: string;
    /** icon elements: icon id */
    icon?: string;
    /** progress elements: 0..100 */
    percent?: number;
    /** chart elements: values */
    values?: number[];
    /** text elements: parts of the text with their own colors (together they are the text) */
    pieces?: TextPiece[];
    /** draw elements: commands relative to the box */
    commands?: DrawCommand[];
    /** draw elements: dots that fade in or out */
    pulse?: Pulse;
}

/** Shown instead of a value which is not known (yet) */
export const MISSING_VALUE = '-';

const DEFAULT_COLOR = '#FFFFFF';

function toNumber(value: unknown): number | undefined {
    if (typeof value === 'number') {
        return Number.isFinite(value) ? value : undefined;
    }
    if (typeof value === 'string' && value.trim() !== '') {
        const n = Number(value.trim().replace(',', '.'));
        return Number.isFinite(n) ? n : undefined;
    }
    return undefined;
}

/**
 * Text of a value: numbers with the given decimals and the number format, booleans and objects as text
 *
 * @param value - value of the state
 * @param decimals - decimals of numbers (undefined: as delivered)
 * @param ctx - value context (number format)
 */
export function formatValue(value: unknown, decimals: number | undefined, ctx: ValueContext): string {
    if (value === null || value === undefined) {
        return MISSING_VALUE;
    }
    if (typeof value === 'number') {
        return Number.isFinite(value) ? ctx.formatNumber(value, decimals) : MISSING_VALUE;
    }
    if (typeof value === 'object') {
        return JSON.stringify(value);
    }
    if (typeof value === 'string') {
        return value;
    }
    return typeof value === 'boolean' || typeof value === 'bigint' ? String(value) : MISSING_VALUE;
}

/**
 * Applies the threshold rules: the rule "below" wins if both match
 *
 * @param thresholds - rules of the element
 * @param value - numeric value (undefined: no rule)
 */
export function matchThreshold(
    thresholds: Thresholds | undefined,
    value: number | undefined,
): { color?: string; icon?: string } | undefined {
    if (!thresholds || value === undefined) {
        return undefined;
    }
    if (thresholds.below && value < thresholds.below.value) {
        return thresholds.below;
    }
    if (thresholds.above && value > thresholds.above.value) {
        return thresholds.above;
    }
    return undefined;
}

/**
 * Text of a text element: %s / %u = value / unit of the first state, {1} {2} ... = value of the states, {u1} = unit.
 * Source app / input: %s and {1} are the value of the app / of the input, an empty text shows the value itself.
 *
 * @param element - text element
 * @param ctx - value context
 */
export function resolveText(element: TextElement, ctx: ValueContext): { text: string; value: number | undefined } {
    const values: Array<{ text: string; unit: string; raw: unknown }> = [];

    if (element.source === 'app') {
        const app = ctx.app ?? {};
        values.push({ text: app.text ?? MISSING_VALUE, unit: app.unit ?? '', raw: app.value });
    } else if (element.source === 'input') {
        const raw = ctx.input(element.id);
        values.push({ text: formatValue(raw, element.decimals, ctx), unit: '', raw });
    }
    for (const oid of element.oids ?? []) {
        const info = ctx.state(oid);
        values.push({
            text: formatValue(info?.val, element.decimals, ctx),
            unit: info?.unit ?? '',
            raw: info?.val,
        });
    }

    let text = element.text ?? '';
    if (!text.trim() && (element.source === 'app' || element.source === 'input')) {
        text = '%s';
    }
    const first = values[0];
    text = text
        .replace(/\{(u?)(\d)\}/g, (match, unit: string, index: string) => {
            const value = values[Number(index) - 1];
            if (!value) {
                return match;
            }
            return unit ? value.unit : value.text;
        })
        .replace(/%s/g, first ? first.text : MISSING_VALUE)
        .replace(/%u/g, first ? first.unit : '');

    return { text, value: first ? toNumber(first.raw) : undefined };
}

/**
 * Parses chart values: an array of numbers or of {val} objects, also as JSON text
 *
 * @param value - value of a state or an input
 */
export function parseChartValues(value: unknown): number[] | undefined {
    let data = value;
    if (typeof data === 'string') {
        try {
            data = JSON.parse(data);
        } catch {
            return undefined;
        }
    }
    if (!Array.isArray(data)) {
        return undefined;
    }
    const result = data
        .map(v => toNumber(v && typeof v === 'object' ? (v as { val?: unknown }).val : v))
        .filter((v): v is number => v !== undefined);
    return result.length ? result : undefined;
}

/**
 * Resolves one element with the current values
 *
 * @param element - element of the layout
 * @param ctx - value context
 */
export function resolveElement(element: LayoutElement, ctx: ValueContext): ResolvedElement {
    const resolved: ResolvedElement = { element };
    const baseColor = element.color ?? DEFAULT_COLOR;

    switch (element.type) {
        case 'text': {
            const { text, value } = resolveText(element, ctx);
            resolved.text = text;
            const appColor = element.source === 'app' && !element.color ? ctx.app?.color : undefined;
            resolved.color = matchThreshold(element.thresholds, value)?.color ?? appColor ?? baseColor;
            break;
        }
        case 'icon': {
            let icon: unknown = element.icon;
            let value: number | undefined;
            if (element.source === 'state' && element.oid) {
                icon = ctx.state(element.oid)?.val;
            } else if (element.source === 'app') {
                icon = ctx.app?.icon;
                value = ctx.app?.value;
            } else if (element.source === 'input') {
                icon = ctx.input(element.id);
            } else if (element.oid) {
                value = toNumber(ctx.state(element.oid)?.val);
            }
            const rule = matchThreshold(element.thresholds, value);
            const id =
                rule?.icon ?? (typeof icon === 'string' ? icon.trim() : typeof icon === 'number' ? String(icon) : '');
            resolved.icon = id;
            break;
        }
        case 'progress': {
            let value: number | undefined;
            if (element.source === 'state' && element.oid) {
                value = toNumber(ctx.state(element.oid)?.val);
            } else if (element.source === 'app') {
                value = ctx.app?.value;
            } else if (element.source === 'input') {
                value = toNumber(ctx.input(element.id));
            } else {
                value = element.value;
            }
            const min = element.min ?? 0;
            const max = element.max ?? 100;
            if (value !== undefined) {
                resolved.percent = Math.min(Math.max(((value - min) / (max - min)) * 100, 0), 100);
            }
            resolved.color = matchThreshold(element.thresholds, value)?.color ?? element.color ?? '#00FF00';
            break;
        }
        case 'chart': {
            if (element.source === 'history') {
                resolved.values = ctx.history(element.id);
            } else if (element.source === 'state' && element.oid) {
                resolved.values = parseChartValues(ctx.state(element.oid)?.val);
            } else if (element.source === 'app') {
                resolved.values = ctx.app?.chart;
            } else if (element.source === 'input') {
                resolved.values = parseChartValues(ctx.input(element.id));
            }
            resolved.color = element.color ?? '#FF0000';
            break;
        }
        default:
            resolved.color = baseColor;
    }

    return resolved;
}
