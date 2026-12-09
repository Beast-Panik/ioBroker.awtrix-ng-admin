/**
 * Operations of the layout editor on a layout - pure functions, used by the web component and tested in Node.
 * All boxes snap to whole pixels and stay inside the display of their variant.
 */
import type { AppLayout, Box, ElementType, LayoutElement, LayoutVariant } from './model';
import { LAYOUT_VERSION, MAX_ELEMENTS, parseSizeKey } from './model';

/** Corner or edge of the selection that is dragged */
export type Handle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

/**
 * Moves a box by whole pixels, the size stays and the box stays inside the display
 *
 * @param box - box of the element
 * @param dx - pixels to the right
 * @param dy - pixels down
 * @param width - width of the display
 * @param height - height of the display
 */
export function moveBox(box: Box, dx: number, dy: number, width: number, height: number): Box {
    const [x, y, w, h] = box;
    const nx = Math.min(Math.max(x + Math.round(dx), 0), Math.max(width - w, 0));
    const ny = Math.min(Math.max(y + Math.round(dy), 0), Math.max(height - h, 0));
    return [nx, ny, w, h];
}

/**
 * Changes the size of a box by dragging a corner or an edge (at least 1 x 1 pixel, inside the display)
 *
 * @param box - box of the element
 * @param handle - dragged corner or edge
 * @param dx - pixels to the right
 * @param dy - pixels down
 * @param width - width of the display
 * @param height - height of the display
 */
export function resizeBox(box: Box, handle: Handle, dx: number, dy: number, width: number, height: number): Box {
    let [left, top] = box;
    let right = box[0] + box[2];
    let bottom = box[1] + box[3];
    const mx = Math.round(dx);
    const my = Math.round(dy);

    if (handle.includes('w')) {
        left = Math.min(Math.max(left + mx, 0), right - 1);
    }
    if (handle.includes('e')) {
        right = Math.max(Math.min(right + mx, width), left + 1);
    }
    if (handle.includes('n')) {
        top = Math.min(Math.max(top + my, 0), bottom - 1);
    }
    if (handle.includes('s')) {
        bottom = Math.max(Math.min(bottom + my, height), top + 1);
    }
    return [left, top, right - left, bottom - top];
}

/**
 * Free id for a new element: <type><n>
 *
 * @param type - type of the element
 * @param existing - ids of the layout
 */
export function nextElementId(type: ElementType, existing: Iterable<string>): string {
    const used = new Set(existing);
    for (let n = 1; ; n++) {
        const id = `${type}${n}`;
        if (!used.has(id)) {
            return id;
        }
    }
}

/**
 * New element with useful defaults for the display size
 *
 * @param type - type of the element
 * @param id - id of the element
 * @param width - width of the display
 * @param height - height of the display
 */
export function newElement(type: ElementType, id: string, width: number, height: number): LayoutElement {
    const row = height >= 16 ? 8 : height;
    switch (type) {
        case 'text':
            return {
                id,
                type,
                source: 'static',
                text: 'Text',
                box: [Math.min(9, width - 1), 0, Math.max(width - 9, 1), row],
                align: 'start',
                valign: 'center',
                scroll: 'auto',
                textCase: 'inherit',
            };
        case 'icon':
            return { id, type, source: 'static', icon: '', box: [0, 0, Math.min(8, width), Math.min(8, height)] };
        case 'progress':
            return { id, type, source: 'static', value: 50, box: [0, height - 1, width, 1], color: '#00FF00' };
        case 'chart':
            return {
                id,
                type,
                source: 'history',
                chartType: 'bar',
                mode: 'last',
                box: [0, height - row, width, row],
                color: '#FF0000',
            };
        case 'rect':
            return { id, type, fill: true, box: [0, 0, Math.min(8, width), Math.min(4, height)], color: '#404040' };
        default:
            return { id, type: 'line', box: [0, 0, Math.min(8, width), Math.min(8, height)], color: '#FFFFFF' };
    }
}

/** All element ids of a layout */
export function elementIds(layout: AppLayout | null | undefined): string[] {
    const ids = new Set<string>();
    for (const variant of Object.values(layout?.variants ?? {})) {
        variant.elements.forEach(e => ids.add(e.id));
    }
    return [...ids];
}

/**
 * Layout with a changed (or removed) variant - null if no variant is left
 *
 * @param layout - current layout (null: none yet)
 * @param key - size key of the variant
 * @param variant - new variant, undefined to remove it
 */
export function withVariant(
    layout: AppLayout | null | undefined,
    key: string,
    variant: LayoutVariant | undefined,
): AppLayout | null {
    const variants: Record<string, LayoutVariant> = { ...(layout?.variants ?? {}) };
    if (variant) {
        variants[key] = variant;
    } else {
        delete variants[key];
    }
    return Object.keys(variants).length ? { version: LAYOUT_VERSION, variants } : null;
}

/**
 * Variant with an added element (undefined if the variant is full)
 *
 * @param variant - variant
 * @param element - new element
 */
export function addElement(variant: LayoutVariant, element: LayoutElement): LayoutVariant | undefined {
    if (variant.elements.length >= MAX_ELEMENTS) {
        return undefined;
    }
    return { ...variant, elements: [...variant.elements, element] };
}

/**
 * Variant with a changed element
 *
 * @param variant - variant
 * @param id - id of the element
 * @param patch - changed properties (undefined values remove the property)
 */
export function updateElement(variant: LayoutVariant, id: string, patch: Record<string, unknown>): LayoutVariant {
    return {
        ...variant,
        elements: variant.elements.map(e => {
            if (e.id !== id) {
                return e;
            }
            const changed: Record<string, unknown> = { ...e, ...patch };
            for (const [key, value] of Object.entries(patch)) {
                if (value === undefined) {
                    delete changed[key];
                }
            }
            return changed as unknown as LayoutElement;
        }),
    };
}

/**
 * Variant without the element
 *
 * @param variant - variant
 * @param id - id of the element
 */
export function removeElement(variant: LayoutVariant, id: string): LayoutVariant {
    return { ...variant, elements: variant.elements.filter(e => e.id !== id) };
}

/**
 * Moves an element in the drawing order (later elements are drawn above earlier ones)
 *
 * @param variant - variant
 * @param id - id of the element
 * @param delta - +1: one up (drawn later), -1: one down
 */
export function reorderElement(variant: LayoutVariant, id: string, delta: number): LayoutVariant {
    const index = variant.elements.findIndex(e => e.id === id);
    const target = index + delta;
    if (index < 0 || target < 0 || target >= variant.elements.length) {
        return variant;
    }
    const elements = [...variant.elements];
    const [element] = elements.splice(index, 1);
    elements.splice(target, 0, element);
    return { ...variant, elements };
}

/**
 * Sizes for the tabs of the editor: the given ones (standard and the devices), then the variants of the layout,
 * sorted by the number of pixels
 *
 * @param sizes - size keys of the standard sizes and the devices
 * @param layout - layout (its variants are always shown)
 */
export function editorSizes(sizes: Iterable<string>, layout: AppLayout | null | undefined): string[] {
    const keys = new Set<string>();
    for (const key of [...sizes, ...Object.keys(layout?.variants ?? {})]) {
        if (parseSizeKey(key)) {
            keys.add(key);
        }
    }
    const area = (key: string): number => {
        const size = parseSizeKey(key)!;
        return size.width * size.height;
    };
    return [...keys].sort((a, b) => area(a) - area(b) || a.localeCompare(b));
}
