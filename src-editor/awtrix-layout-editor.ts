/**
 * Layout editor of awtrix-ng-admin: a web component (@iobroker/web-components) that edits the attribute "layout" of
 * a custom, history or expert app in the instance configuration. One layout per display size (32x8, 52x16, ...),
 * elements are placed with the mouse on a pixel grid. "Show on clock" renders the unsaved layout on a device and
 * shows the real pixels of its display.
 */
import { html, nothing, render, svg, type SVGTemplateResult, type TemplateResult } from 'lit/html.js';
import { IobWebComponent, defineWebComponent } from '@iobroker/web-components/element';
import type {
    Align,
    AppLayout,
    Box,
    ChartElement,
    ElementType,
    IconElement,
    LayoutElement,
    LayoutVariant,
    ProgressElement,
    TextElement,
    ThresholdRule,
    Thresholds,
} from '../src/lib/layout/model';
import {
    ELEMENT_ID_PATTERN,
    STANDARD_SIZES,
    copyVariant,
    normalizeLayout,
    parseSizeKey,
    sizeKey,
} from '../src/lib/layout/model';
import type { Handle } from '../src/lib/layout/editor-ops';
import {
    addElement,
    editorSizes,
    elementIds,
    moveBox,
    newElement,
    nextElementId,
    removeElement,
    reorderElement,
    resizeBox,
    updateElement,
    withVariant,
} from '../src/lib/layout/editor-ops';
import { FONT_METRICS, fontMetrics } from '../src/lib/layout/fonts';
import type { DisplayInfo, PickedVariant } from '../src/lib/layout/render';
import { chartCommands, progressCommands, renderClassic, renderRegions, textCommands } from '../src/lib/layout/render';
import type { AppValues, ResolvedElement, ValueContext } from '../src/lib/layout/resolve';
import { resolveElement } from '../src/lib/layout/resolve';
import { glyphRows } from './glyphs';
import { translate } from './i18n';

type EditorSettings = {
    /** instance of the adapter, e.g. awtrix-ng-admin.0 */
    instance?: string;
    /** custom, history or expert */
    appType?: string;
    /** name of the app (values of the source "app", inputs of expert apps) */
    appName?: string;
    [key: string]: string | number | boolean | undefined;
};

interface DisplayEntry {
    name: string;
    enabled: boolean;
    connected: boolean;
    model: string;
    width: number | null;
    height: number | null;
    layouts: boolean | null;
    fonts: string[];
    /** global setting "uppercase" of the device */
    uppercase?: boolean | null;
}

interface PreviewState {
    busy: boolean;
    error?: string;
    device?: string;
    width?: number;
    height?: number;
    pixels?: number[];
    offset?: [number, number];
    warnings?: string[];
}

interface DragState {
    id: string;
    handle?: Handle;
    startX: number;
    startY: number;
    box: Box;
    moved: boolean;
}

type DrawCommand = ReadonlyArray<unknown>;

const ELEMENT_TYPES: ElementType[] = ['text', 'icon', 'progress', 'chart', 'rect', 'line'];
const OVERLAYS = ['rain', 'snow', 'drizzle', 'storm', 'thunder', 'frost'];
const SAMPLE_CHART = [3, 5, 4, 8, 6, 9, 7, 10, 6, 4, 5, 8, 7, 9, 11, 10];
const HANDLES: Handle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

function sleepReject(ms: number): Promise<never> {
    return new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms));
}

/** Pixels of a line from (x1, y1) to (x2, y2) like the display draws it */
function linePixels(x1: number, y1: number, x2: number, y2: number): Array<[number, number]> {
    const pixels: Array<[number, number]> = [];
    let x = Math.round(x1);
    let y = Math.round(y1);
    const dx = Math.abs(Math.round(x2) - x);
    const dy = -Math.abs(Math.round(y2) - y);
    const sx = x < x2 ? 1 : -1;
    const sy = y < y2 ? 1 : -1;
    let err = dx + dy;
    for (let i = 0; i < 1000; i++) {
        pixels.push([x, y]);
        if (x === Math.round(x2) && y === Math.round(y2)) {
            break;
        }
        const e2 = 2 * err;
        if (e2 >= dy) {
            err += dy;
            x += sx;
        }
        if (e2 <= dx) {
            err += dx;
            y += sy;
        }
    }
    return pixels;
}

function hexColor(value: unknown, fallback: string): string {
    return typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value) ? value : fallback;
}

function cleanName(name: string): string {
    return name
        .replace(/[^\p{L}\p{N}_-]+/gu, '_')
        .replace(/_{2,}/g, '_')
        .replace(/^_+|_+$/g, '');
}

const STYLE = `
:host { display: block; width: 100%; height: 100%; color: var(--iob-text); font-family: var(--iob-font-family);
    font-size: var(--iob-font-size); }
* { box-sizing: border-box; }
.root { display: flex; flex-direction: column; gap: 8px; height: 100%; overflow: hidden; }
.toolbar { display: flex; flex-wrap: wrap; gap: 4px; align-items: center; border-bottom: 1px solid var(--iob-divider);
    padding-bottom: 4px; }
.tabs { display: flex; gap: 2px; }
.spacer { flex: 1; }
button { font: inherit; color: inherit; background: transparent; border: 1px solid var(--iob-divider);
    border-radius: var(--iob-border-radius); padding: 4px 10px; cursor: pointer; }
button:hover:not(:disabled) { border-color: var(--iob-primary); }
button:disabled { opacity: 0.4; cursor: default; }
button.small { padding: 2px 6px; font-size: 0.9em; }
button.primary { background: var(--iob-primary); color: var(--iob-primary-contrast); border-color: transparent; }
button.danger { color: var(--iob-error); }
button.tab { border: none; border-bottom: 2px solid transparent; border-radius: 0; }
button.tab.active { border-bottom-color: var(--iob-primary); color: var(--iob-primary); }
.dot { font-size: 0.6em; margin-left: 4px; vertical-align: super; }
.main { display: flex; gap: 16px; flex: 1; min-height: 0; }
.canvas { flex: 1 1 360px; min-width: 0; overflow: auto; outline: none; display: flex; flex-direction: column;
    gap: 8px; align-items: flex-start; }
svg.editor { touch-action: none; user-select: none; }
.hit { fill: transparent; cursor: move; }
.selection { stroke: var(--iob-primary); stroke-width: 2; }
.handle { fill: var(--iob-paper); stroke: var(--iob-primary); stroke-width: 1.5; }
.handle.nw, .handle.se { cursor: nwse-resize; } .handle.ne, .handle.sw { cursor: nesw-resize; }
.handle.n, .handle.s { cursor: ns-resize; } .handle.e, .handle.w { cursor: ew-resize; }
.props { flex: 0 1 300px; min-width: 260px; overflow: auto; border-left: 1px solid var(--iob-divider);
    padding-left: 12px; }
.head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px; }
.field { display: grid; grid-template-columns: 105px 1fr; gap: 6px; align-items: center; margin: 4px 0; }
.field > span:first-child { color: var(--iob-text-secondary); }
.value { display: flex; min-width: 0; }
input, select { font: inherit; color: inherit; background: transparent; border: 1px solid var(--iob-divider);
    border-radius: var(--iob-border-radius); padding: 3px 6px; min-width: 0; width: 100%; }
select option { background: var(--iob-paper); color: var(--iob-text); }
input[type='color'] { width: 40px; height: 26px; padding: 1px; flex: none; }
input[type='checkbox'] { width: auto; }
.pair, .state, .color { display: flex; gap: 4px; align-items: center; width: 100%; }
.pair input { width: 50%; }
.group { margin: 10px 0 4px; color: var(--iob-text-secondary); border-top: 1px solid var(--iob-divider);
    padding-top: 6px; }
.threshold { display: flex; gap: 4px; align-items: center; margin: 4px 0; }
.threshold label { min-width: 70px; white-space: nowrap; }
.threshold input[type='number'] { width: 70px; }
.check { display: flex; gap: 6px; align-items: center; margin: 6px 0; }
.hint, .muted { color: var(--iob-text-secondary); font-size: 0.85em; }
.error { color: var(--iob-error); }
.buttons { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
.empty { display: flex; flex-direction: column; gap: 10px; padding: 16px 0; }
.layers { list-style: none; padding: 0; margin: 0 0 8px; }
.layers li { padding: 3px 4px; cursor: pointer; border-bottom: 1px solid var(--iob-divider); }
.layers li:hover { color: var(--iob-primary); }
.notes { color: var(--iob-warning); font-size: 0.9em; }
.notes ul, .warnings { margin: 4px 0; padding-left: 18px; }
.preview .label { color: var(--iob-text-secondary); font-size: 0.85em; margin-bottom: 2px; }
`;

class AwtrixLayoutEditor extends IobWebComponent<EditorSettings, AppLayout | null> {
    #layout: AppLayout | null = null;
    #valueJson = '\u0000';
    #size = '32x8';
    #selected: string | null = null;
    #drag: DragState | null = null;
    #scale = 12;

    #loadedFor = '';
    #adapterOk = true;
    #displays: DisplayEntry[] = [];
    #sizes: string[] = STANDARD_SIZES.map(s => sizeKey(s.width, s.height));
    #effects: string[] = [];
    #iconList: string[] = [];
    #historyInstances: string[] = [];
    #icons = new Map<string, string | null>();
    #stateCache = new Map<string, { val: unknown; unit?: string } | null>();
    #preview: PreviewState = { busy: false };
    #appValuesFor = '';
    #appValuesAt = 0;
    #appValuesLoaded: AppValues | undefined;
    #previewDevice = '';
    #resizeObserver: ResizeObserver | undefined;

    public constructor() {
        super();
        this.attachShadow({ mode: 'open' });
    }

    public override connectedCallback(): void {
        super.connectedCallback();
        this.#resizeObserver = new ResizeObserver(() => this.#updateScale());
        this.#resizeObserver.observe(this);
    }

    public override disconnectedCallback(): void {
        super.disconnectedCallback();
        this.#resizeObserver?.disconnect();
        this.#resizeObserver = undefined;
    }

    // -----------------------------------------------------------------------------------------------------------------
    // Data
    // -----------------------------------------------------------------------------------------------------------------

    #t(key: string, ...args: Array<string | number>): string {
        return translate(this.systemLang, key, ...args);
    }

    #dims(key = this.#size): { width: number; height: number } {
        return parseSizeKey(key) ?? { width: 32, height: 8 };
    }

    get #variant(): LayoutVariant | undefined {
        return this.#layout?.variants[this.#size];
    }

    /**
     * Instance of the adapter: from the settings, else from the address of the admin (rows of an accordion do not
     * resolve `${_instance}` in json-config)
     */
    get #instance(): string {
        const setting = String(this.settings.instance ?? '');
        if (/^awtrix-ng-admin\.\d+$/.test(setting)) {
            return setting;
        }
        const match = /system\.adapter\.(awtrix-ng-admin\.\d+)/.exec(globalThis.location?.href ?? '');
        return match ? match[1] : 'awtrix-ng-admin.0';
    }

    async #send<T>(command: string, data: unknown, timeoutMs = 6000): Promise<T> {
        const socket = this.socket;
        const instance = this.#instance;
        if (!socket || !instance) {
            throw new Error('not connected');
        }
        return Promise.race([socket.sendTo<T>(instance, command, data), sleepReject(timeoutMs)]);
    }

    /** Lists of the instance (devices, effects, icons) and the history instances - once per instance */
    async #load(): Promise<void> {
        const instance = this.#instance;
        if (!this.socket || this.#loadedFor === instance) {
            return;
        }
        this.#loadedFor = instance;

        try {
            const answer = await this.#send<{ displays?: DisplayEntry[]; sizes?: string[] }>('getDisplays', {});
            this.#displays = Array.isArray(answer?.displays) ? answer.displays : [];
            this.#sizes = editorSizes([...this.#sizes, ...(Array.isArray(answer?.sizes) ? answer.sizes : [])], null);
            this.#adapterOk = true;
        } catch {
            this.#adapterOk = false;
        }
        this.#draw();

        if (this.#adapterOk) {
            try {
                const effects = await this.#send<Array<{ value: string }>>('getBackgroundEffects', {});
                this.#effects = Array.isArray(effects) ? effects.map(e => e.value).filter(v => v && v !== 'none') : [];
            } catch {
                // no list
            }
            try {
                const icons = await this.#send<Array<{ value: string }>>('getIcons', {});
                this.#iconList = Array.isArray(icons) ? icons.map(i => i.value) : [];
            } catch {
                // no list
            }
        }
        try {
            const instances = await this.socket.getObjectViewSystem('instance', 'system.adapter.', 'system.adapter.香');
            this.#historyInstances = Object.values(instances)
                .filter(obj => (obj.common as { getHistory?: boolean })?.getHistory)
                .map(obj => obj._id.replace('system.adapter.', ''))
                .sort();
        } catch {
            // no list
        }
        this.#draw();
    }

    /** Image of an icon (loaded once from a device) */
    #iconImage(icon: string): string | null | undefined {
        if (!icon) {
            return null;
        }
        if (!this.#icons.has(icon)) {
            this.#icons.set(icon, undefined as unknown as null);
            if (this.#adapterOk) {
                this.#send<{ data?: string }>('getIconImage', { icon })
                    .then(answer => this.#icons.set(icon, answer?.data ?? null))
                    .catch(() => this.#icons.set(icon, null))
                    .finally(() => this.#draw());
            } else {
                this.#icons.set(icon, null);
            }
        }
        return this.#icons.get(icon);
    }

    /** Current value of a state for the drawing (read once) */
    #stateValue(oid: string): { val: unknown; unit?: string } | undefined {
        if (!this.#stateCache.has(oid)) {
            this.#stateCache.set(oid, null);
            const socket = this.socket;
            if (socket) {
                Promise.all([socket.getState(oid), socket.getObject(oid)])
                    .then(([state, obj]) => {
                        this.#stateCache.set(oid, {
                            val: state?.val ?? undefined,
                            unit: (obj?.common as { unit?: string } | undefined)?.unit,
                        });
                        this.#draw();
                    })
                    .catch(() => undefined);
            }
        }
        return this.#stateCache.get(oid) ?? undefined;
    }

    /** Values for the drawing: current values of the states, samples for the rest */
    /** Current values of the source "app" (saved app shown on a device), read again after a minute */
    #appValues(): AppValues | undefined {
        const name = this.settings.appName ?? '';
        const now = Date.now();
        if (name && this.#adapterOk && (name !== this.#appValuesFor || now - this.#appValuesAt > 60000)) {
            this.#appValuesFor = name;
            this.#appValuesAt = now;
            this.#send<{ values?: AppValues }>('getAppValues', { app: name })
                .then(answer => {
                    this.#appValuesLoaded = answer?.values;
                    this.#draw();
                })
                .catch(() => undefined);
        }
        return name === this.#appValuesFor ? this.#appValuesLoaded : undefined;
    }

    /** Values for the drawing: current values of the app and the states, samples for the rest */
    #context(): ValueContext {
        const appType = this.settings.appType ?? 'custom';
        const sample: AppValues =
            appType === 'history'
                ? { chart: SAMPLE_CHART, value: 10, text: '10' }
                : appType === 'expert'
                  ? { text: 'Text', value: 50 }
                  : { text: '21.5°C', value: 21.5, unit: '°C' };
        const current = this.#appValues();
        const app: AppValues = { ...sample };
        for (const [key, value] of Object.entries(current ?? {})) {
            if (value !== undefined && value !== null && value !== '') {
                (app as Record<string, unknown>)[key] = value;
            }
        }
        const appName = cleanName(this.settings.appName ?? '');
        return {
            state: oid => this.#stateValue(oid),
            input: id => {
                if (appType !== 'expert') {
                    return undefined;
                }
                const val = this.#stateValue(`${this.#instance}.apps.${appName}.layout.${id}`)?.val;
                return val === undefined || val === null || val === '' ? 'Text' : val;
            },
            history: () => SAMPLE_CHART,
            app,
            formatNumber: (value, decimals) => (decimals === undefined ? String(value) : value.toFixed(decimals)),
        };
    }

    /** Displays of a size (configured devices) */
    #displaysOf(key: string): DisplayEntry[] {
        const { width, height } = this.#dims(key);
        return this.#displays.filter(d => d.width === width && d.height === height);
    }

    /** Devices of this size show classic apps (no region layouts) */
    #isClassic(key: string): boolean {
        const known = this.#displaysOf(key).filter(d => d.layouts !== null);
        if (known.length) {
            return known.some(d => !d.layouts);
        }
        return this.#dims(key).height < 16;
    }

    /** Devices of this size show texts in capital letters (global setting of the devices) */
    #uppercase(key: string): boolean {
        const known = this.#displaysOf(key).filter(d => typeof d.uppercase === 'boolean');
        return known.length > 0 && known.every(d => d.uppercase);
    }

    #fontsOf(key: string): string[] {
        const fonts = new Set<string>();
        this.#displaysOf(key).forEach(d => d.fonts.forEach(f => fonts.add(f)));
        if (!fonts.size && this.#isClassic(key)) {
            Object.keys(FONT_METRICS).forEach(f => fonts.add(f));
        }
        return [...fonts];
    }

    // -----------------------------------------------------------------------------------------------------------------
    // Changes
    // -----------------------------------------------------------------------------------------------------------------

    #commit(layout: AppLayout | null): void {
        this.#layout = layout;
        this.#valueJson = JSON.stringify(layout);
        if (!this.changeValue(layout)) {
            // the host did not take it (e.g. disabled): back to the stored value
            this.#valueJson = '\u0000';
        }
        this.#draw();
    }

    #setVariant(variant: LayoutVariant | undefined): void {
        this.#commit(withVariant(this.#layout, this.#size, variant));
    }

    #patchElement(id: string, patch: Record<string, unknown>): void {
        const variant = this.#variant;
        if (variant) {
            this.#setVariant(updateElement(variant, id, patch));
        }
    }

    #patchVariant(patch: Partial<LayoutVariant>): void {
        const variant: Record<string, unknown> = { ...(this.#variant ?? { elements: [] }), ...patch };
        for (const [key, value] of Object.entries(patch)) {
            if (value === undefined || value === '') {
                delete variant[key];
            }
        }
        this.#setVariant(variant as unknown as LayoutVariant);
    }

    #addElement(type: ElementType): void {
        const { width, height } = this.#dims();
        const variant = this.#variant ?? { elements: [] };
        const id = nextElementId(type, elementIds(this.#layout));
        const element = newElement(type, id, width, height);
        if (type === 'chart' && (this.settings.appType === 'history' || !this.#historyInstances.length)) {
            (element as ChartElement).source = this.settings.appType === 'history' ? 'app' : 'state';
        }
        const next = addElement(variant, element);
        if (next) {
            this.#selected = id;
            this.#setVariant(next);
        }
    }

    #removeSelected(): void {
        const variant = this.#variant;
        if (variant && this.#selected) {
            const id = this.#selected;
            this.#selected = null;
            this.#setVariant(removeElement(variant, id));
        }
    }

    async #pickState(current: string | undefined): Promise<string | undefined> {
        const result = await this.openDialog({
            title: this.#t('selectState'),
            form: { type: 'panel', items: { oid: { type: 'objectId', label: this.#t('src_state') } } },
            data: { oid: current ?? '' },
        });
        const oid = result?.oid;
        return typeof oid === 'string' && oid ? oid : undefined;
    }

    async #showOnClock(): Promise<void> {
        const device = this.#previewDevice || this.#previewDevices()[0]?.name;
        if (!device || !this.#layout) {
            return;
        }
        this.#preview = { busy: true, device };
        this.#draw();
        try {
            const answer = await this.#send<PreviewState & { error?: string }>(
                'previewLayout',
                {
                    device,
                    layout: this.#layout,
                    app: this.settings.appName || undefined,
                    variant: this.#variant ? this.#size : undefined,
                },
                20000,
            );
            this.#preview = answer?.error
                ? { busy: false, device, error: answer.error }
                : { ...answer, busy: false, device };
        } catch (error) {
            this.#preview = { busy: false, device, error: error instanceof Error ? error.message : String(error) };
        }
        this.#draw();
    }

    /** Connected devices which can show the current size */
    #previewDevices(): DisplayEntry[] {
        const { width, height } = this.#dims();
        return this.#displays.filter(
            d => d.connected && d.width !== null && d.height !== null && d.width >= width && d.height >= height,
        );
    }

    // -----------------------------------------------------------------------------------------------------------------
    // Mouse and keyboard
    // -----------------------------------------------------------------------------------------------------------------

    #toPixel(event: PointerEvent): { x: number; y: number } {
        const svgElement = this.shadowRoot!.querySelector('svg.editor')!;
        const rect = svgElement.getBoundingClientRect();
        return { x: (event.clientX - rect.left) / this.#scale, y: (event.clientY - rect.top) / this.#scale };
    }

    #onElementDown(event: PointerEvent, id: string, handle?: Handle): void {
        event.stopPropagation();
        event.preventDefault();
        const element = this.#variant?.elements.find(e => e.id === id);
        if (!element) {
            return;
        }
        this.#selected = id;
        const { x, y } = this.#toPixel(event);
        this.#drag = { id, handle, startX: x, startY: y, box: [...element.box] as Box, moved: false };
        (this.shadowRoot!.querySelector('svg.editor') as SVGSVGElement).setPointerCapture(event.pointerId);
        (this.shadowRoot!.querySelector('.canvas') as HTMLElement).focus();
        this.#draw();
    }

    #onPointerMove(event: PointerEvent): void {
        const drag = this.#drag;
        const variant = this.#variant;
        if (!drag || !variant) {
            return;
        }
        const { width, height } = this.#dims();
        const { x, y } = this.#toPixel(event);
        const dx = x - drag.startX;
        const dy = y - drag.startY;
        const box = drag.handle
            ? resizeBox(drag.box, drag.handle, dx, dy, width, height)
            : moveBox(drag.box, dx, dy, width, height);
        const current = variant.elements.find(e => e.id === drag.id)?.box;
        if (current && box.join() !== current.join()) {
            drag.moved = true;
            this.#layout = withVariant(this.#layout, this.#size, updateElement(variant, drag.id, { box }));
            this.#draw();
        }
    }

    #onPointerUp(): void {
        const drag = this.#drag;
        this.#drag = null;
        if (drag?.moved) {
            this.#commit(this.#layout);
        }
    }

    #onKey(event: KeyboardEvent): void {
        const variant = this.#variant;
        const element = variant?.elements.find(e => e.id === this.#selected);
        if (!variant || !element) {
            return;
        }
        const target = event.composedPath()[0] as HTMLElement;
        if (target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) {
            return;
        }
        const { width, height } = this.#dims();
        const moves: Record<string, [number, number]> = {
            ArrowLeft: [-1, 0],
            ArrowRight: [1, 0],
            ArrowUp: [0, -1],
            ArrowDown: [0, 1],
        };
        if (moves[event.key]) {
            event.preventDefault();
            const [dx, dy] = moves[event.key];
            const box = event.shiftKey
                ? resizeBox(element.box, 'se', dx, dy, width, height)
                : moveBox(element.box, dx, dy, width, height);
            this.#patchElement(element.id, { box });
        } else if (event.key === 'Delete' || event.key === 'Backspace') {
            event.preventDefault();
            this.#removeSelected();
        } else if (event.key === 'Escape') {
            this.#selected = null;
            this.#draw();
        }
    }

    #updateScale(): void {
        const canvas = this.shadowRoot?.querySelector('.canvas') as HTMLElement | null;
        const { width, height } = this.#dims();
        const available = (canvas?.clientWidth ?? 600) - 4;
        const scale = Math.max(4, Math.min(32, Math.floor(Math.min(available / width, 260 / height))));
        if (scale !== this.#scale) {
            this.#scale = scale;
            this.#draw();
        }
    }

    // -----------------------------------------------------------------------------------------------------------------
    // Drawing
    // -----------------------------------------------------------------------------------------------------------------

    protected override render(): void {
        const json = JSON.stringify(this.value ?? null);
        if (json !== this.#valueJson) {
            this.#valueJson = json;
            const layout = this.value && typeof this.value === 'object' ? normalizeLayout(this.value) : null;
            this.#layout = layout && Object.keys(layout.variants).length ? layout : null;
            if (this.#layout && !this.#layout.variants[this.#size]) {
                this.#size = Object.keys(this.#layout.variants)[0] ?? this.#size;
            }
        }
        void this.#load();
        this.#draw();
    }

    #draw(): void {
        if (!this.shadowRoot) {
            return;
        }
        render(this.#template(), this.shadowRoot);
        queueMicrotask(() => this.#updateScale());
    }

    #commandsSvg(commands: DrawCommand[]): SVGTemplateResult[] {
        const parts: SVGTemplateResult[] = [];
        for (const cmd of commands) {
            const [op, ...a] = cmd;
            if (op === 'rectFill') {
                parts.push(svg`<rect x=${a[0]} y=${a[1]} width=${a[2]} height=${a[3]} fill=${a[4]}></rect>`);
            } else if (op === 'rect') {
                const [x, y, w, h, c] = a as unknown as [number, number, number, number, string];
                parts.push(svg`<path d=${`M${x} ${y}h${w}v${h}h${-w}z M${x + 1} ${y + 1}v${h - 2}h${w - 2}v${2 - h}z`}
                    fill=${c} fill-rule="evenodd"></path>`);
            } else if (op === 'line') {
                for (const [x, y] of linePixels(a[0] as number, a[1] as number, a[2] as number, a[3] as number)) {
                    parts.push(svg`<rect x=${x} y=${y} width="1" height="1" fill=${a[4]}></rect>`);
                }
            } else if (op === 'pixel') {
                parts.push(svg`<rect x=${a[0]} y=${a[1]} width="1" height="1" fill=${a[2]}></rect>`);
            }
        }
        return parts;
    }

    /**
     * A text in its box: with the pixel glyphs of the clocks for their fonts, else approximated with a font of the
     * browser. Cut at the box (a longer text scrolls on the clock).
     */
    #textSvg(element: TextElement, text: string, color: string, font: string): SVGTemplateResult {
        const [x, y, w, h] = element.box;
        const align = element.scroll === 'always' ? 'start' : (element.align ?? 'start');
        const [, left, top] = textCommands(element.box, text, color, font, align, element.valign ?? 'center')
            .commands[0] as [string, number, number];

        if (glyphRows(font, 'A')) {
            const metrics = fontMetrics(font);
            let path = '';
            let cursor = left;
            for (const char of text) {
                const rows = glyphRows(font, char) ?? [];
                rows.forEach((bits, row) => {
                    const py = top - 1 + row;
                    for (let col = 0; bits >> col; col++) {
                        const px = cursor + col;
                        if (bits & (1 << col) && px >= x && px < x + w && py >= y && py < y + h) {
                            path += `M${px} ${py}h1v1h-1z`;
                        }
                    }
                });
                cursor += metrics.widths[char] ?? metrics.defaultWidth;
                if (cursor >= x + w) {
                    break;
                }
            }
            return svg`<path d=${path} fill=${color}></path>`;
        }

        // other fonts of the TC002: approximated
        const metrics = fontMetrics(font);
        const xs: number[] = [];
        let cursor = left;
        for (const char of text) {
            xs.push(cursor + 0.1 - x);
            cursor += metrics.widths[char] ?? metrics.defaultWidth;
        }
        return svg`<svg x=${x} y=${y} width=${w} height=${h} overflow="hidden">
            <text x=${xs.join(' ')} y=${top - metrics.above - y + metrics.capHeight} fill=${color}
                font-size=${metrics.capHeight / 0.72} font-family="DejaVu Sans Mono, Menlo, Consolas, monospace"
                font-weight="bold">${text}</text>
        </svg>`;
    }

    #elementSvg(resolved: ResolvedElement, variant: LayoutVariant): SVGTemplateResult | SVGTemplateResult[] {
        const e = resolved.element;
        const [x, y, w, h] = e.box;
        switch (e.type) {
            case 'text': {
                const upper = e.textCase === 'upper' || (e.textCase !== 'asTyped' && this.#uppercase(this.#size));
                const text = upper ? (resolved.text ?? '').toUpperCase() : (resolved.text ?? '');
                // classic pages (TC001) have one font for all texts, region layouts one per text
                const font = this.#isClassic(this.#size) ? variant.font || 'small' : e.font || 'small';
                return this.#textSvg(e, text, resolved.color ?? '#FFFFFF', font);
            }
            case 'icon': {
                const image = this.#iconImage(resolved.icon ?? '');
                return image
                    ? svg`<image href=${image} x=${x} y=${y} width=${w} height=${h} preserveAspectRatio="none"
                        style="image-rendering: pixelated"></image>`
                    : svg`<rect x=${x + 0.5} y=${y + 0.5} width=${w - 1} height=${h - 1} fill="none"
                        stroke="#888" stroke-dasharray="1 1" stroke-width="0.15"></rect>
                        <text x=${x + w / 2} y=${y + h / 2 + 1.5} fill="#888" font-size="4" text-anchor="middle">?</text>`;
            }
            case 'progress':
                return this.#commandsSvg(
                    progressCommands(
                        e.box,
                        resolved.percent ?? 50,
                        resolved.color ?? '#00FF00',
                        e.trackColor ?? '#202020',
                    ),
                );
            case 'chart':
                return this.#commandsSvg(
                    chartCommands(
                        e.box,
                        resolved.values ?? SAMPLE_CHART,
                        e.chartType,
                        resolved.color ?? '#FF0000',
                        e,
                        e.count,
                    ),
                );
            case 'rect':
                return this.#commandsSvg([[e.fill ? 'rectFill' : 'rect', x, y, w, h, e.color ?? '#FFFFFF']]);
            case 'line':
                return this.#commandsSvg([
                    e.flip
                        ? ['line', x + w - 1, y, x, y + h - 1, e.color ?? '#FFFFFF']
                        : ['line', x, y, x + w - 1, y + h - 1, e.color ?? '#FFFFFF'],
                ]);
        }
        return [];
    }

    #canvasSvg(variant: LayoutVariant | undefined, resolved: ResolvedElement[]): TemplateResult {
        const { width, height } = this.#dims();
        const s = this.#scale;
        const grid: string[] = [];
        for (let gx = 1; gx < width; gx++) {
            grid.push(`M${gx} 0V${height}`);
        }
        for (let gy = 1; gy < height; gy++) {
            grid.push(`M0 ${gy}H${width}`);
        }
        const selected = variant?.elements.find(e => e.id === this.#selected);
        const handleSize = 9 / s;
        const handlePos = (handle: Handle, box: Box): [number, number] => {
            const [bx, by, bw, bh] = box;
            const hx = handle.includes('w') ? bx : handle.includes('e') ? bx + bw : bx + bw / 2;
            const hy = handle.includes('n') ? by : handle.includes('s') ? by + bh : by + bh / 2;
            return [hx - handleSize / 2, hy - handleSize / 2];
        };

        return html`<svg
            class="editor"
            width=${width * s}
            height=${height * s}
            viewBox="0 0 ${width} ${height}"
            shape-rendering="crispEdges"
            @pointermove=${(e: PointerEvent) => this.#onPointerMove(e)}
            @pointerup=${() => this.#onPointerUp()}
            @pointercancel=${() => this.#onPointerUp()}
            @pointerdown=${() => {
                this.#selected = null;
                this.#draw();
            }}
        >
            <rect
                x="0"
                y="0"
                width=${width}
                height=${height}
                fill=${hexColor(variant?.background, '#000000')}
            ></rect>
            ${resolved.map(r => this.#elementSvg(r, variant!))}
            <path
                d=${grid.join('')}
                stroke="rgba(128,128,128,0.25)"
                stroke-width="0.04"
                fill="none"
                pointer-events="none"
            ></path>
            ${variant?.elements.map(
                e => svg`<rect class="hit" x=${e.box[0]} y=${e.box[1]} width=${e.box[2]} height=${e.box[3]}
                    @pointerdown=${(ev: PointerEvent) => this.#onElementDown(ev, e.id)}></rect>`,
            )}
            ${selected
                ? svg`<rect x=${selected.box[0]} y=${selected.box[1]} width=${selected.box[2]} height=${selected.box[3]}
                        fill="none" class="selection" vector-effect="non-scaling-stroke" pointer-events="none"></rect>
                    ${HANDLES.map(handle => {
                        const [hx, hy] = handlePos(handle, selected.box);
                        return svg`<rect class="handle ${handle}" x=${hx} y=${hy} width=${handleSize} height=${handleSize}
                            vector-effect="non-scaling-stroke"
                            @pointerdown=${(ev: PointerEvent) => this.#onElementDown(ev, selected.id, handle)}></rect>`;
                    })}`
                : nothing}
        </svg>`;
    }

    #previewSvg(): TemplateResult | typeof nothing {
        const p = this.#preview;
        if (!p.busy && !p.error && !p.pixels) {
            return nothing;
        }
        if (p.busy) {
            return html`<div class="hint">${this.#t('previewBusy')}</div>`;
        }
        if (p.error) {
            return html`<div class="error">${p.error}</div>`;
        }
        const width = p.width ?? 32;
        const height = p.height ?? 8;
        const s = Math.max(3, Math.floor((this.#scale * this.#dims().width) / width));
        const pixels: SVGTemplateResult[] = [];
        (p.pixels ?? []).forEach((c, i) => {
            if (c) {
                const color = `#${c.toString(16).padStart(6, '0')}`;
                pixels.push(
                    svg`<rect x=${i % width} y=${Math.floor(i / width)} width="1" height="1" fill=${color}></rect>`,
                );
            }
        });
        return html`<div class="preview">
            <div class="label">${this.#t('previewOf', p.device ?? '')}</div>
            <svg
                width=${width * s}
                height=${height * s}
                viewBox="0 0 ${width} ${height}"
                shape-rendering="crispEdges"
            >
                <rect
                    x="0"
                    y="0"
                    width=${width}
                    height=${height}
                    fill="#000"
                ></rect>
                ${pixels}
            </svg>
            ${p.warnings?.length
                ? html`<ul class="warnings">
                      ${p.warnings.map(w => html`<li>${this.#warning(w)}</li>`)}
                  </ul>`
                : nothing}
        </div>`;
    }

    /** Notes for the current size: what the device cannot show, sizes without layout */
    /** Translates a warning of the renderer (English, also used for lastError) into the admin language. */
    #warning(text: string): string {
        const patterns: Array<[RegExp, string]> = [
            [/^text "(.*)": font "(.*)" is not available - using the default font$/, 'w_fontText'],
            [/^font "(.*)" is not available - using the default font$/, 'w_font'],
            [/^text "(.*)": just one scrolling text is possible - shown still$/, 'w_scroll'],
            [/^text "(.*)" is wider than its box \((\d+) > (\d+) pixels\)$/, 'w_wide'],
            [/^icon "(.*)": at most (\d+) placed icons are possible$/, 'w_icons'],
        ];
        for (const [pattern, key] of patterns) {
            const match = pattern.exec(text);
            if (match) {
                return this.#t(key, ...match.slice(1));
            }
        }
        return text;
    }

    #notes(variant: LayoutVariant | undefined, resolved: ResolvedElement[]): string[] {
        const notes: string[] = [];
        if (variant) {
            const { width, height } = this.#dims();
            const display: DisplayInfo = {
                width,
                height,
                layouts: !this.#isClassic(this.#size),
                fonts: this.#fontsOf(this.#size),
                uppercase: this.#uppercase(this.#size),
            };
            const picked: PickedVariant = { key: this.#size, variant, dx: 0, dy: 0 };
            const result = display.layouts
                ? renderRegions(picked, resolved, display)
                : renderClassic(picked, resolved, display);
            notes.push(...result.warnings.map(w => this.#warning(w)));
        }
        if (this.#layout) {
            const keys = Object.keys(this.#layout.variants);
            for (const key of this.#sizes) {
                if (keys.includes(key)) {
                    continue;
                }
                const { width, height } = this.#dims(key);
                const smaller = keys
                    .map(k => ({ k, ...this.#dims(k) }))
                    .filter(v => v.width <= width && v.height <= height)
                    .sort((a, b) => b.width * b.height - a.width * a.height)[0];
                notes.push(smaller ? this.#t('centered', key, smaller.k) : this.#t('missingSize', key, key));
            }
        }
        return notes;
    }

    // -----------------------------------------------------------------------------------------------------------------
    // Property panel
    // -----------------------------------------------------------------------------------------------------------------

    #field(label: string, content: unknown): TemplateResult {
        return html`<label class="field"><span>${label}</span><span class="value">${content}</span></label>`;
    }

    #select(value: string, options: Array<[string, string]>, onChange: (value: string) => void): TemplateResult {
        return html`<select @change=${(e: Event) => onChange((e.target as HTMLSelectElement).value)}>
            ${options.map(
                ([v, label]) =>
                    html`<option
                        value=${v}
                        ?selected=${v === value}
                    >
                        ${label}
                    </option>`,
            )}
        </select>`;
    }

    #number(value: number | undefined, onChange: (value: number | undefined) => void, min?: number): TemplateResult {
        return html`<input
            type="number"
            min=${min ?? nothing}
            .value=${value === undefined ? '' : String(value)}
            @change=${(e: Event) => {
                const raw = (e.target as HTMLInputElement).value.trim();
                const n = Number(raw);
                onChange(raw === '' || !Number.isFinite(n) ? undefined : n);
            }}
        />`;
    }

    #color(value: string | undefined, fallback: string, onChange: (value: string | undefined) => void): TemplateResult {
        return html`<span class="color">
            <input
                type="color"
                .value=${hexColor(value, fallback).toLowerCase()}
                @change=${(e: Event) => onChange((e.target as HTMLInputElement).value.toUpperCase())}
            />
            ${value
                ? html`<button
                      class="small"
                      title=${this.#t('default')}
                      @click=${() => onChange(undefined)}
                  >
                      ×
                  </button>`
                : html`<span class="muted">${this.#t('default')}</span>`}
        </span>`;
    }

    #stateField(value: string | undefined, onChange: (value: string | undefined) => void): TemplateResult {
        return html`<span class="state">
            <input
                type="text"
                .value=${value ?? ''}
                @change=${(e: Event) => onChange((e.target as HTMLInputElement).value.trim() || undefined)}
            />
            <button
                class="small"
                title=${this.#t('selectState')}
                @click=${async () => {
                    const oid = await this.#pickState(value);
                    if (oid) {
                        onChange(oid);
                    }
                }}
            >
                …
            </button>
        </span>`;
    }

    #sourceOptions(type: ElementType): Array<[string, string]> {
        const sources = type === 'chart' ? ['history', 'state', 'app'] : ['static', 'state', 'app'];
        if (this.settings.appType === 'expert') {
            sources.push('input');
        }
        return sources.map(s => [s, this.#t(`src_${s}`)]);
    }

    /** Change of the source: a text still at its default shows the value of the new source */
    #sourcePatch(e: LayoutElement, source: string): Record<string, unknown> {
        const patch: Record<string, unknown> = { source };
        if (e.type === 'text' && (!e.text.trim() || e.text === 'Text' || /^%s( %u)?$/.test(e.text))) {
            patch.text = source === 'static' ? 'Text' : source === 'state' ? '%s %u' : '%s';
        }
        return patch;
    }

    #thresholdFields(e: TextElement | IconElement | ProgressElement): TemplateResult {
        const thresholds: Thresholds = e.thresholds ?? {};
        const update = (which: 'below' | 'above', rule: ThresholdRule | undefined): void => {
            const next: Thresholds = { ...thresholds, [which]: rule };
            if (!rule) {
                delete next[which];
            }
            this.#patchElement(e.id, { thresholds: next.below || next.above ? next : undefined });
        };
        const row = (which: 'below' | 'above'): TemplateResult => {
            const rule = thresholds[which];
            return html`<div class="threshold">
                <label
                    ><input
                        type="checkbox"
                        .checked=${!!rule}
                        @change=${(ev: Event) =>
                            update(which, (ev.target as HTMLInputElement).checked ? { value: 0 } : undefined)}
                    />
                    ${this.#t(which)}</label
                >
                ${rule
                    ? html`${this.#number(rule.value, v => update(which, { ...rule, value: v ?? 0 }))}
                      ${e.type === 'icon'
                          ? html`<input
                                type="text"
                                list="icons"
                                placeholder=${this.#t('icon')}
                                .value=${rule.icon ?? ''}
                                @change=${(ev: Event) =>
                                    update(which, {
                                        ...rule,
                                        icon: (ev.target as HTMLInputElement).value.trim() || undefined,
                                    })}
                            />`
                          : this.#color(rule.color, '#FF0000', c => update(which, { ...rule, color: c }))}`
                    : nothing}
            </div>`;
        };
        return html`<div class="group">${this.#t('thresholds')}</div>
            ${row('below')}${row('above')}`;
    }

    #elementPanel(e: LayoutElement, variant: LayoutVariant): TemplateResult {
        const { width, height } = this.#dims();
        const set = (patch: Record<string, unknown>): void => this.#patchElement(e.id, patch);
        const index = variant.elements.indexOf(e);
        const inputId = `${this.#instance}.apps.${cleanName(this.settings.appName ?? '')}.layout.${e.id}`;
        const source = 'source' in e ? e.source : undefined;

        const common = html`
            <div class="head">
                <strong>${this.#t(e.type)}</strong>
                <span class="buttons">
                    <button
                        class="small"
                        ?disabled=${index <= 0}
                        title=${this.#t('backward')}
                        @click=${() => this.#setVariant(reorderElement(variant, e.id, -1))}
                    >
                        ▼
                    </button>
                    <button
                        class="small"
                        ?disabled=${index >= variant.elements.length - 1}
                        title=${this.#t('forward')}
                        @click=${() => this.#setVariant(reorderElement(variant, e.id, 1))}
                    >
                        ▲
                    </button>
                    <button
                        class="small danger"
                        @click=${() => this.#removeSelected()}
                    >
                        ${this.#t('remove')}
                    </button>
                </span>
            </div>
            ${this.#field(
                'ID',
                html`<input
                    type="text"
                    .value=${e.id}
                    @change=${(ev: Event) => {
                        const id = (ev.target as HTMLInputElement).value.trim();
                        if (ELEMENT_ID_PATTERN.test(id) && !variant.elements.some(o => o.id === id)) {
                            this.#selected = id;
                            set({ id });
                        } else {
                            (ev.target as HTMLInputElement).value = e.id;
                        }
                    }}
                />`,
            )}
            ${this.#field(
                this.#t('position'),
                html`<span class="pair">
                    ${this.#number(
                        e.box[0],
                        v => set({ box: moveBox(e.box, (v ?? 0) - e.box[0], 0, width, height) }),
                        0,
                    )}
                    ${this.#number(
                        e.box[1],
                        v => set({ box: moveBox(e.box, 0, (v ?? 0) - e.box[1], width, height) }),
                        0,
                    )}
                </span>`,
            )}
            ${this.#field(
                this.#t('boxSize'),
                html`<span class="pair">
                    ${this.#number(
                        e.box[2],
                        v => set({ box: resizeBox(e.box, 'e', (v ?? 1) - e.box[2], 0, width, height) }),
                        1,
                    )}
                    ${this.#number(
                        e.box[3],
                        v => set({ box: resizeBox(e.box, 's', 0, (v ?? 1) - e.box[3], width, height) }),
                        1,
                    )}
                </span>`,
            )}
            ${source !== undefined
                ? this.#field(
                      this.#t('source'),
                      this.#select(source, this.#sourceOptions(e.type), v => set(this.#sourcePatch(e, v))),
                  )
                : nothing}
            ${source === 'input' ? html`<div class="hint">${this.#t('inputHint', inputId)}</div>` : nothing}
        `;

        let specific: TemplateResult | typeof nothing = nothing;
        switch (e.type) {
            case 'text': {
                const fonts = this.#fontsOf(this.#size);
                const oids = e.oids ?? [];
                specific = html`
                    ${this.#field(
                        this.#t('text'),
                        html`<input
                            type="text"
                            .value=${e.text}
                            @change=${(ev: Event) => set({ text: (ev.target as HTMLInputElement).value })}
                        />`,
                    )}
                    <div class="hint">${this.#t('placeholders')}</div>
                    ${e.source === 'state'
                        ? html`${oids.map((oid, i) =>
                                  this.#field(
                                      `{${i + 1}}`,
                                      html`${this.#stateField(oid, v => {
                                          const next = [...oids];
                                          if (v) {
                                              next[i] = v;
                                          } else {
                                              next.splice(i, 1);
                                          }
                                          set({ oids: next.length ? next : undefined });
                                      })}`,
                                  ),
                              )}
                              <button
                                  class="small"
                                  @click=${async () => {
                                      const oid = await this.#pickState(undefined);
                                      if (oid) {
                                          set({ oids: [...oids, oid] });
                                      }
                                  }}
                              >
                                  + ${this.#t('addState')}
                              </button>`
                        : nothing}
                    ${this.#field(
                        this.#t('decimals'),
                        this.#number(e.decimals, v => set({ decimals: v }), 0),
                    )}
                    ${this.#isClassic(this.#size)
                        ? nothing
                        : this.#field(
                              this.#t('font'),
                              this.#select(
                                  e.font ?? '',
                                  [['', this.#t('default')], ...fonts.map(f => [f, f] as [string, string])],
                                  v => set({ font: v || undefined }),
                              ),
                          )}
                    ${this.#field(
                        this.#t('align'),
                        this.#select(
                            e.align ?? 'start',
                            (['start', 'center', 'end'] as Align[]).map(a => [a, this.#t(`al_${a}`)]),
                            v => set({ align: v }),
                        ),
                    )}
                    ${this.#field(
                        this.#t('valign'),
                        this.#select(
                            e.valign ?? 'center',
                            (['start', 'center', 'end'] as Align[]).map(a => [a, this.#t(`va_${a}`)]),
                            v => set({ valign: v }),
                        ),
                    )}
                    ${this.#field(
                        this.#t('scroll'),
                        this.#select(
                            e.scroll ?? 'auto',
                            ['auto', 'never', 'always'].map(a => [a, this.#t(`sc_${a}`)]),
                            v => set({ scroll: v }),
                        ),
                    )}
                    ${this.#field(
                        this.#t('textCase'),
                        this.#select(
                            e.textCase ?? 'inherit',
                            ['inherit', 'upper', 'asTyped'].map(a => [a, this.#t(`tc_${a}`)]),
                            v => set({ textCase: v }),
                        ),
                    )}
                    ${this.#field(
                        this.#t('color'),
                        this.#color(e.color, '#FFFFFF', c => set({ color: c })),
                    )}
                    ${this.#thresholdFields(e)}
                `;
                break;
            }
            case 'icon':
                specific = html`
                    ${e.source === 'static'
                        ? this.#field(
                              this.#t('icon'),
                              html`<input
                                  type="text"
                                  list="icons"
                                  .value=${e.icon}
                                  @change=${(ev: Event) => set({ icon: (ev.target as HTMLInputElement).value.trim() })}
                              />`,
                          )
                        : nothing}
                    ${e.source === 'state' || e.source === 'static'
                        ? this.#field(
                              this.#t('src_state'),
                              this.#stateField(e.oid, v => set({ oid: v })),
                          )
                        : nothing}
                    ${this.#thresholdFields(e)}
                `;
                break;
            case 'progress':
                specific = html`
                    ${e.source === 'static'
                        ? this.#field(
                              this.#t('value'),
                              this.#number(e.value, v => set({ value: v })),
                          )
                        : nothing}
                    ${e.source === 'state'
                        ? this.#field(
                              this.#t('src_state'),
                              this.#stateField(e.oid, v => set({ oid: v })),
                          )
                        : nothing}
                    ${this.#field(
                        this.#t('min'),
                        this.#number(e.min, v => set({ min: v })),
                    )}
                    ${this.#field(
                        this.#t('max'),
                        this.#number(e.max, v => set({ max: v })),
                    )}
                    ${this.#field(
                        this.#t('color'),
                        this.#color(e.color, '#00FF00', c => set({ color: c })),
                    )}
                    ${this.#field(
                        this.#t('trackColor'),
                        this.#color(e.trackColor, '#202020', c => set({ trackColor: c })),
                    )}
                    ${this.#thresholdFields(e)}
                `;
                break;
            case 'chart':
                specific = html`
                    ${this.#field(
                        this.#t('chartType'),
                        this.#select(
                            e.chartType,
                            [
                                ['bar', this.#t('ct_bar')],
                                ['line', this.#t('ct_line')],
                            ],
                            v => set({ chartType: v }),
                        ),
                    )}
                    ${e.source === 'history'
                        ? html`${this.#field(
                              this.#t('historyInstance'),
                              this.#select(
                                  e.historyInstance ?? '',
                                  [['', '-'], ...this.#historyInstances.map(i => [i, i] as [string, string])],
                                  v => set({ historyInstance: v || undefined }),
                              ),
                          )}
                          ${this.#historyInstances.length
                              ? nothing
                              : html`<div class="hint">${this.#t('noHistory')}</div>`}
                          ${this.#field(
                              this.#t('src_state'),
                              this.#stateField(e.oid, v => set({ oid: v })),
                          )}
                          ${this.#field(
                              this.#t('mode'),
                              this.#select(
                                  e.mode ?? 'last',
                                  [
                                      ['last', this.#t('md_last')],
                                      ['aggregate', this.#t('md_aggregate')],
                                  ],
                                  v => set({ mode: v }),
                              ),
                          )}
                          ${e.mode === 'aggregate'
                              ? html`${this.#field(
                                    this.#t('aggregation'),
                                    this.#select(
                                        e.aggregation ?? 'average',
                                        ['average', 'min', 'max', 'count'].map(a => [a, this.#t(`ag_${a}`)]),
                                        v => set({ aggregation: v }),
                                    ),
                                )}
                                ${this.#field(
                                    this.#t('step'),
                                    this.#number(e.step, v => set({ step: v }), 1),
                                )}`
                              : nothing}`
                        : nothing}
                    ${e.source === 'state'
                        ? this.#field(
                              this.#t('src_state'),
                              this.#stateField(e.oid, v => set({ oid: v })),
                          )
                        : nothing}
                    ${this.#field(
                        this.#t('count'),
                        this.#number(e.count, v => set({ count: v }), 1),
                    )}
                    ${this.#field(
                        this.#t('min'),
                        this.#number(e.min, v => set({ min: v })),
                    )}
                    ${this.#field(
                        this.#t('max'),
                        this.#number(e.max, v => set({ max: v })),
                    )}
                    <div class="hint">${this.#t('autoscale')}</div>
                    ${this.#field(
                        this.#t('color'),
                        this.#color(e.color, '#FF0000', c => set({ color: c })),
                    )}
                `;
                break;
            case 'rect':
            case 'line': {
                const shape = e;
                specific = html`
                    ${shape.type === 'rect'
                        ? html`<label class="check"
                              ><input
                                  type="checkbox"
                                  .checked=${!!shape.fill}
                                  @change=${(ev: Event) =>
                                      set({ fill: (ev.target as HTMLInputElement).checked || undefined })}
                              />
                              ${this.#t('fill')}</label
                          >`
                        : html`<label class="check"
                              ><input
                                  type="checkbox"
                                  .checked=${!!shape.flip}
                                  @change=${(ev: Event) =>
                                      set({ flip: (ev.target as HTMLInputElement).checked || undefined })}
                              />
                              ${this.#t('flip')}</label
                          >`}
                    ${this.#field(
                        this.#t('color'),
                        this.#color(shape.color, '#FFFFFF', c => set({ color: c })),
                    )}
                `;
                break;
            }
        }
        return html`${common}${specific}`;
    }

    #variantPanel(variant: LayoutVariant): TemplateResult {
        const classic = this.#isClassic(this.#size);
        const fonts = this.#fontsOf(this.#size);
        return html`
            <div class="head"><strong>${this.#t('page')} ${this.#size}</strong></div>
            ${this.#field(
                this.#t('background'),
                this.#color(variant.background, '#000000', c => this.#patchVariant({ background: c })),
            )}
            ${this.#field(
                this.#t('effect'),
                this.#select(
                    variant.effect ?? '',
                    [['', this.#t('none')], ...this.#effects.map(e => [e, e] as [string, string])],
                    v => this.#patchVariant({ effect: v || undefined }),
                ),
            )}
            ${this.#field(
                this.#t('overlay'),
                this.#select(
                    variant.overlay ?? '',
                    [['', this.#t('none')], ...OVERLAYS.map(o => [o, o] as [string, string])],
                    v => this.#patchVariant({ overlay: v || undefined }),
                ),
            )}
            ${classic
                ? this.#field(
                      this.#t('font'),
                      this.#select(
                          variant.font ?? '',
                          [['', this.#t('default')], ...fonts.map(f => [f, f] as [string, string])],
                          v => this.#patchVariant({ font: v || undefined }),
                      ),
                  )
                : nothing}
            <div class="group">${this.#t('elements')}</div>
            <ul class="layers">
                ${[...variant.elements].reverse().map(
                    e =>
                        html`<li
                            @click=${() => {
                                this.#selected = e.id;
                                this.#draw();
                            }}
                        >
                            ${this.#t(e.type)} <span class="muted">${e.id}</span>
                        </li>`,
                )}
            </ul>
            <button
                class="small danger"
                @click=${() => {
                    this.#selected = null;
                    this.#setVariant(undefined);
                }}
            >
                ${this.#t('deleteVariant')}
            </button>
        `;
    }

    // -----------------------------------------------------------------------------------------------------------------
    // Template
    // -----------------------------------------------------------------------------------------------------------------

    #template(): TemplateResult {
        const sizes = editorSizes(this.#sizes, this.#layout);
        const variant = this.#variant;
        const ctx = this.#context();
        const resolved = variant ? variant.elements.map(e => resolveElement(e, ctx)) : [];
        const selected = variant?.elements.find(e => e.id === this.#selected);
        const others = Object.keys(this.#layout?.variants ?? {}).filter(k => k !== this.#size);
        const notes = this.#notes(variant, resolved);
        const previewDevices = this.#previewDevices();
        const full = (variant?.elements.length ?? 0) >= 16;

        return html`
            <style>
                ${STYLE}
            </style>
            <datalist id="icons">${this.#iconList.map(i => html`<option value=${i}></option>`)}</datalist>
            <div class="root">
                <div class="toolbar">
                    <span class="tabs">
                        ${sizes.map(
                            key =>
                                html`<button
                                    class=${key === this.#size ? 'tab active' : 'tab'}
                                    @click=${() => {
                                        this.#size = key;
                                        this.#selected = null;
                                        this.#preview = { busy: false };
                                        this.#draw();
                                    }}
                                >
                                    ${key}${this.#layout?.variants[key] ? html`<span class="dot">●</span>` : nothing}
                                </button>`,
                        )}
                    </span>
                    <span class="spacer"></span>
                    ${variant
                        ? ELEMENT_TYPES.map(
                              type =>
                                  html`<button
                                      class="small"
                                      ?disabled=${full}
                                      title=${full ? this.#t('full') : ''}
                                      @click=${() => this.#addElement(type)}
                                  >
                                      + ${this.#t(type)}
                                  </button>`,
                          )
                        : nothing}
                </div>
                ${this.#adapterOk ? nothing : html`<div class="hint">${this.#t('noAdapter')}</div>`}
                <div class="main">
                    <div
                        class="canvas"
                        tabindex="0"
                        @keydown=${(e: KeyboardEvent) => this.#onKey(e)}
                    >
                        ${variant
                            ? html`${this.#canvasSvg(variant, resolved)}
                                  <div class="hint">${this.#t('help')}</div>`
                            : html`<div class="empty">
                                  <div>${this.#t('noLayout')}</div>
                                  <div class="buttons">
                                      <button
                                          class="primary"
                                          @click=${() => this.#setVariant({ elements: [] })}
                                      >
                                          ${this.#t('createEmpty')}
                                      </button>
                                      ${others.map(
                                          key =>
                                              html`<button
                                                  @click=${() =>
                                                      this.#setVariant(
                                                          copyVariant(
                                                              this.#layout!.variants[key],
                                                              this.#dims(key),
                                                              this.#dims(),
                                                          ),
                                                      )}
                                              >
                                                  ${this.#t('copyFrom', key)}
                                              </button>`,
                                      )}
                                  </div>
                                  ${this.#layout ? nothing : html`<div class="hint">${this.#t('classic')}</div>`}
                              </div>`}
                        ${variant && others.length
                            ? html`<div class="buttons">
                                  ${others.map(
                                      key =>
                                          html`<button
                                              class="small"
                                              @click=${() =>
                                                  this.#setVariant(
                                                      copyVariant(
                                                          this.#layout!.variants[key],
                                                          this.#dims(key),
                                                          this.#dims(),
                                                      ),
                                                  )}
                                          >
                                              ${this.#t('copyFrom', key)}
                                          </button>`,
                                  )}
                              </div>`
                            : nothing}
                        ${variant && this.#adapterOk
                            ? html`<div class="buttons">
                                  ${previewDevices.length
                                      ? html`${previewDevices.length > 1
                                                ? this.#select(
                                                      this.#previewDevice || previewDevices[0].name,
                                                      previewDevices.map(d => [
                                                          d.name,
                                                          `${d.name} (${d.model || `${d.width}x${d.height}`})`,
                                                      ]),
                                                      v => {
                                                          this.#previewDevice = v;
                                                      },
                                                  )
                                                : nothing}
                                            <button
                                                class="small"
                                                ?disabled=${this.#preview.busy}
                                                @click=${() => void this.#showOnClock()}
                                            >
                                                ${this.#t('preview')}${previewDevices.length === 1
                                                    ? ` (${previewDevices[0].name})`
                                                    : ''}
                                            </button>`
                                      : html`<span class="muted">${this.#t('noDevice')}</span>`}
                              </div>`
                            : nothing}
                        ${this.#previewSvg()}
                        ${notes.length
                            ? html`<div class="notes">
                                  <strong>${this.#t('notes')}</strong>
                                  <ul>
                                      ${notes.map(n => html`<li>${n}</li>`)}
                                  </ul>
                              </div>`
                            : nothing}
                    </div>
                    <div class="props">
                        ${selected && variant
                            ? this.#elementPanel(selected, variant)
                            : variant
                              ? this.#variantPanel(variant)
                              : nothing}
                        ${this.#layout && !selected
                            ? html`<div class="buttons">
                                  <button
                                      class="small danger"
                                      @click=${() => {
                                          this.#selected = null;
                                          this.#commit(null);
                                      }}
                                  >
                                      ${this.#t('removeLayout')}
                                  </button>
                              </div>`
                            : nothing}
                    </div>
                </div>
            </div>
        `;
    }
}

defineWebComponent('awtrix-layout-editor', AwtrixLayoutEditor);
