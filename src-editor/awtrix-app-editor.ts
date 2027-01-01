/**
 * App editor of awtrix-ng-admin: a web component (@iobroker/web-components) that edits the attribute "apps" of the
 * instance configuration. Overview with live pictures and the order of the apps on each clock, templates for new apps
 * and an editor which splits the display into areas. The previews are drawn with the code of the adapter.
 */
import { html, nothing, render, type TemplateResult } from 'lit/html.js';
import { IobWebComponent, defineWebComponent } from '@iobroker/web-components/element';
import type {
    Area,
    AreaContent,
    AreaState,
    ContentKind,
    ContentSize,
    ContentSource,
    Page,
} from '../src/lib/layout/areas';
import {
    ICON_WIDTH,
    isClockKind,
    isClockSource,
    normalizeAreas,
    resolveArea,
    resolvePage,
    ticks,
    usesClock,
    usesTimer,
    visibleAreas,
} from '../src/lib/layout/areas';
import type { ClockKind, ClockOptions } from '../src/lib/layout/clock';
import { CLOCK_COLORS, CLOCK_KINDS } from '../src/lib/layout/clock';
import { moveBox, resizeBox } from '../src/lib/layout/editor-ops';
import { textWidth } from '../src/lib/layout/fonts';
import { glyphRows } from '../src/lib/layout/glyphs';
import type { Box, TextElement, Thresholds } from '../src/lib/layout/model';
import type { IconPixels, Pixels } from '../src/lib/layout/pixels';
import { pagePixels } from '../src/lib/layout/pixels';
import type { ValueContext } from '../src/lib/layout/resolve';
import type { TimerEnd, TimerEntry, TimerOptions, TimerStyle, TimerText } from '../src/lib/layout/timer';
import { normalizeTimerOptions, pickTimer, sampleTimer, selectTimers } from '../src/lib/layout/timer';
import {
    RAINBOW_PREFIX,
    TIMER_COLORS,
    TIMER_END_SECONDS,
    rainbowPixels,
    timerElements,
} from '../src/lib/layout/timer-style';
import { translate } from './i18n';
import { adapterInstance } from './instance';

type EditorSettings = { instance?: string };

/** Entry of native.apps (AppDefinition of the adapter) */
interface AppEntry {
    name: string;
    enabled: boolean;
    devices?: string[];
    duration: number;
    background?: string;
    timer?: TimerOptions;
    areas: Area[];
}

/** What the preview needs of an app */
type PreviewApp = Pick<AppEntry, 'areas' | 'timer' | 'background'> & { name?: string };

interface DisplayEntry {
    name: string;
    enabled: boolean;
    connected: boolean;
    model: string;
    width: number | null;
    height: number | null;
    layouts: boolean | null;
}

/** App in the loop of a clock */
interface LoopApp {
    id: string;
    name: string;
    enabled: boolean;
    slot: number;
}

interface Screen {
    width: number;
    height: number;
    pixels: number[];
    app?: string;
    error?: string;
    warnings?: string[];
}

interface CachedState {
    val: unknown;
    ts?: number;
    name: string;
    unit: string;
    numeric: boolean;
    min?: number;
    max?: number;
    history?: string;
    read: number;
}

type Size = '52x16' | '32x8';

const SIZES: Size[] = ['52x16', '32x8'];
const DIMS: Record<Size, [number, number]> = { '52x16': [52, 16], '32x8': [32, 8] };
const COLORS = ['#FFFFFF', '#FFD23F', '#4DA6FF', '#45D483', '#FF9A2E', '#C58BFF'];
const SAMPLE_CHART = [3, 5, 4, 8, 6, 9, 7, 10, 6, 4, 5, 8, 7, 9, 11, 10, 8, 7, 9, 12, 11, 9, 8, 6, 7, 9, 10, 12];
const VALUE_MAX_AGE_MS = 5000;
const RESERVED = /^(time|date|temperature|humidity|battery|status|active|next|prev|previous|order|iobrokerreserve)$/i;

/** Names of the colors of the drawn kinds (see CLOCK_COLORS) */
const COLOR_NAMES: Record<ClockKind, string[]> = {
    seconds: ['c_bar', 'c_track'],
    binary: ['c_hours', 'c_minutes', 'c_seconds'],
    sheet: ['c_head', 'c_day', 'c_paper'],
    month: ['c_days', 'c_weekend', 'c_today'],
    week: ['c_today', 'c_days', 'c_weekend'],
};

/** Ways to split the display */
const SPLITS: Record<Size, Box[][]> = {
    '52x16': [
        [[0, 0, 52, 16]],
        [
            [0, 0, 52, 10],
            [0, 11, 52, 5],
        ],
        [
            [0, 0, 25, 16],
            [27, 0, 25, 16],
        ],
        [
            [0, 0, 52, 10],
            [0, 11, 25, 5],
            [27, 11, 25, 5],
        ],
        [
            [0, 1, 25, 6],
            [27, 1, 25, 6],
            [0, 9, 25, 6],
            [27, 9, 25, 6],
        ],
        [
            [0, 0, 12, 16],
            [14, 1, 38, 6],
            [14, 9, 38, 6],
        ],
    ],
    '32x8': [
        [[0, 0, 32, 8]],
        [
            [0, 0, 15, 8],
            [17, 0, 15, 8],
        ],
        [
            [0, 0, 8, 8],
            [10, 0, 22, 8],
        ],
        [
            [0, 0, 32, 6],
            [0, 7, 32, 1],
        ],
    ],
};

type Draft = Partial<AreaContent> & { source: ContentSource };

const content = (id: string, source: ContentSource, color: string, more: Partial<AreaContent> = {}): Draft => ({
    id,
    source,
    color,
    ...more,
});
const area = (id: string, contents: Draft[], large: Box, small?: Box, interval = 5): unknown => ({
    id,
    interval,
    align: 'center',
    contents,
    places: { '52x16': { box: large }, '32x8': small ? { box: small } : { box: [0, 0, 32, 8], hidden: true } },
});

interface Template {
    key: string;
    /** number of states to select */
    states: number;
    make(oids: string[], t: (key: string) => string): unknown[];
}

const [WHITE, YELLOW, BLUE, GREEN] = COLORS;
const FULL: Box = [0, 0, 52, 16];
const SMALL: Box = [0, 0, 32, 8];

const TEMPLATES: Template[] = [
    {
        key: 'clock',
        states: 0,
        make: () => [
            area('a1', [content('time', 'time', WHITE)], [0, 0, 52, 10], SMALL),
            area('a2', [content('date', 'date', BLUE), content('weekday', 'weekday', YELLOW)], [0, 11, 52, 5]),
        ],
    },
    {
        key: 'sheet',
        states: 0,
        make: () => [
            area(
                'a1',
                [content('sheet', 'date', CLOCK_COLORS.sheet[0], { kind: 'sheet' })],
                [0, 0, 17, 16],
                [0, 0, 9, 8],
            ),
            area('a2', [content('time', 'time', WHITE)], [18, 0, 34, 10], [10, 0, 22, 6]),
            area('a3', [content('week', 'weekday', WHITE, { kind: 'week' })], [18, 13, 34, 2], [10, 7, 22, 1]),
        ],
    },
    {
        key: 'areas',
        states: 0,
        make: () => [
            area('a1', [content('time', 'time', WHITE)], [0, 0, 52, 10], SMALL),
            area('a2', [content('date', 'date', YELLOW)], [0, 11, 25, 5]),
            area('a3', [content('weekday', 'weekday', BLUE)], [27, 11, 25, 5]),
        ],
    },
    {
        key: 'timer',
        states: 0,
        make: () => [area('a1', [content('left', 'timer', WHITE)], FULL, SMALL)],
    },
    { key: 'value', states: 1, make: ([oid]) => [area('a1', [content('c1', 'state', WHITE, { oid })], FULL, SMALL)] },
    {
        key: 'icon',
        states: 1,
        make: ([oid]) => [area('a1', [content('c1', 'state', WHITE, { oid, kind: 'iconText' })], FULL, SMALL)],
    },
    {
        key: 'two',
        states: 2,
        make: ([first, second]) => [
            area('a1', [content('c1', 'state', WHITE, { oid: first })], [0, 1, 52, 6], SMALL),
            area('a2', [content('c2', 'state', BLUE, { oid: second })], [0, 9, 52, 6]),
        ],
    },
    {
        key: 'bar',
        states: 1,
        make: ([oid]) => [
            area('a1', [content('c1', 'state', WHITE, { oid })], [0, 0, 52, 10], [0, 0, 32, 6]),
            area('a2', [content('c2', 'state', GREEN, { oid, kind: 'progress' })], [4, 12, 44, 3], [1, 7, 30, 1]),
        ],
    },
    {
        key: 'chart',
        states: 1,
        make: ([oid]) => [
            area('a1', [content('c1', 'state', WHITE, { oid })], [0, 0, 52, 6]),
            area('a2', [content('c2', 'history', BLUE, { oid, kind: 'chart' })], [0, 7, 52, 9], SMALL),
        ],
    },
    {
        key: 'script',
        states: 0,
        make: () => [area('a1', [content('text', 'input', WHITE, { kind: 'iconText' })], FULL, SMALL)],
    },
    {
        key: 'marquee',
        states: 0,
        make: (_, t) => [
            area('a1', [content('c1', 'text', YELLOW, { text: t('marqueeText'), scroll: 'always' })], FULL, SMALL),
        ],
    },
];

function sizeOf(display: Pick<DisplayEntry, 'width' | 'height'>): Size | undefined {
    if (!display.width || !display.height) {
        return undefined;
    }
    return display.width >= 52 && display.height >= 16 ? '52x16' : '32x8';
}

/** Name the clocks accept: letters, digits, _ and - */
function cleanName(name: string): string {
    const replaced = name
        .replace(/ä/g, 'ae')
        .replace(/ö/g, 'oe')
        .replace(/ü/g, 'ue')
        .replace(/Ä/g, 'Ae')
        .replace(/Ö/g, 'Oe')
        .replace(/Ü/g, 'Ue')
        .replace(/ß/g, 'ss')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^A-Za-z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 32);
    return RESERVED.test(replaced) ? `${replaced}_app` : replaced;
}

function parseApps(raw: unknown): AppEntry[] {
    return (Array.isArray(raw) ? raw : [])
        .filter(app => app && typeof app === 'object')
        .map((app: Partial<AppEntry>) => ({
            name: String(app.name ?? ''),
            enabled: app.enabled !== false,
            ...(Array.isArray(app.devices) ? { devices: app.devices.map(String) } : {}),
            duration: Math.max(Number(app.duration) || 0, 0),
            ...(app.background ? { background: app.background } : {}),
            ...(app.timer ? { timer: normalizeTimerOptions(app.timer) } : {}),
            areas: normalizeAreas(app.areas),
        }));
}

const STYLE = `
:host { display: block; width: 100%; color: var(--iob-text); font-family: var(--iob-font-family);
    font-size: var(--iob-font-size); line-height: 1.5; }
* { box-sizing: border-box; }
h2 { font-size: 1.25em; font-weight: 500; margin: 0; }
h3 { font-size: 1.05em; font-weight: 500; margin: 28px 0 10px; }
h3:first-child { margin-top: 0; }
button, input, select { font: inherit; color: inherit; }
button { background: transparent; border: 1px solid var(--iob-divider); border-radius: var(--iob-border-radius);
    padding: 5px 12px; min-height: 34px; cursor: pointer; }
button:hover:not(:disabled) { border-color: var(--iob-primary); }
button:disabled { opacity: 0.4; cursor: default; }
button.primary { background: var(--iob-primary); color: var(--iob-primary-contrast); border-color: transparent; }
button.on { border-color: var(--iob-primary); color: var(--iob-primary); }
button.square { padding: 2px 8px; min-width: 34px; }
button.danger { color: var(--iob-error); }
:focus-visible { outline: 2px solid var(--iob-primary); outline-offset: 2px; }
.row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.row.tight { flex-wrap: nowrap; gap: 6px; }
.grow { flex: 1; min-width: 0; }
.muted { color: var(--iob-text-secondary); font-size: 0.88em; }
canvas { display: block; max-width: 100%; border-radius: 4px; }
.clock { display: grid; grid-template-columns: minmax(0, 470px) minmax(260px, 1fr); gap: 28px; margin-top: 14px;
    align-items: start; }
.clock canvas { width: 100%; }
ol { list-style: none; margin: 8px 0 0; padding: 0; max-height: 340px; overflow: auto; }
ol li { display: flex; gap: 8px; align-items: center; padding: 4px 2px; border-bottom: 1px solid var(--iob-divider); }
li.now .grow { color: var(--iob-primary); font-weight: 500; }
.tiles { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 16px; margin-top: 12px; }
.tile { width: 100%; padding: 10px; text-align: left; }
.tile b { display: block; margin-top: 8px; font-weight: 500; overflow: hidden; text-overflow: ellipsis; }
.tile.new { border-style: dashed; color: var(--iob-primary); min-height: 148px; text-align: center; }
.thumb { height: 76px; display: flex; align-items: center; justify-content: center; background: #05070a;
    border-radius: 4px; }
.off .thumb { opacity: 0.35; }
.check { display: flex; gap: 8px; align-items: center; min-height: 32px; }
.editor { display: grid; grid-template-columns: minmax(0, 1fr) 360px; gap: 28px; margin-top: 16px; }
.stage { background: #05070a; border-radius: 6px; padding: 12px; }
.stage canvas { width: 100%; touch-action: none; }
.label { display: block; color: var(--iob-text-secondary); font-size: 0.88em; margin-bottom: 3px; }
.field { margin: 0 0 12px; }
input[type='text'], input[type='number'], select { width: 100%; min-width: 0; min-height: 34px; padding: 4px 8px;
    background: transparent; border: 1px solid var(--iob-divider); border-radius: var(--iob-border-radius); }
select option { background: var(--iob-paper); color: var(--iob-text); }
input[type='color'] { width: 40px; height: 34px; padding: 2px; flex: none; background: transparent;
    border: 1px solid var(--iob-divider); border-radius: var(--iob-border-radius); }
input[type='range'] { width: 100%; accent-color: var(--iob-primary); }
input[type='checkbox'] { width: 17px; height: 17px; accent-color: var(--iob-primary); margin: 0; }
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 6px; }
.pair > select:first-child:nth-last-child(odd) { grid-column: 1 / -1; }
.content { border-top: 1px solid var(--iob-divider); padding: 10px 0; }
.clockFields { align-items: end; }
.link { border: 0; padding: 0; min-height: 0; text-align: left; max-width: 100%; overflow: hidden;
    text-overflow: ellipsis; }
.warning { color: var(--iob-warning); min-height: 1.6em; margin: 6px 0; }
.error { color: var(--iob-error); }
details { border-top: 1px solid var(--iob-divider); padding: 8px 0; }
.content details { border: 0; padding: 6px 0 0; }
summary { cursor: pointer; }
code { word-break: break-all; }
@media (max-width: 900px) { .clock, .editor { grid-template-columns: minmax(0, 1fr); } }
`;

class AwtrixAppEditor extends IobWebComponent<EditorSettings, unknown> {
    #apps: AppEntry[] = [];
    #valueJson = '\u0000';
    #view: 'list' | 'templates' | 'edit' = 'list';
    #index = 0;
    #area = '';
    #size: Size = '52x16';
    #undo: string[] = [];
    /** app before the current change (for "undo") */
    #before = '';
    #removing = false;
    #message: { text: string; error: boolean } | null = null;

    #loadedFor = '';
    #running = true;
    #displays: DisplayEntry[] = [];
    /** Echos of the adapter alexa2 and their running timers (null: not read yet) */
    #alexa: { devices: Array<{ id: string; name: string }>; timers: TimerEntry[] } | null = null;
    #iconList: string[] = [];
    #historyInstances: string[] = [];
    #icons = new Map<string, IconPixels | null>();
    #cache = new Map<string, CachedState>();
    #loading = new Set<string>();
    #charts = new Map<string, number[] | null>();
    #probe = new Map<string, number>();
    #pages = new Map<string, Map<string, AreaState>>();
    #templateApps = new Map<string, Area[]>();

    #device = '';
    #loop: LoopApp[] = [];
    #screen: Screen | null = null;
    #busy = false;
    #timers: Array<ReturnType<typeof setInterval>> = [];
    #drag: { x: number; y: number; box: Box; resize: boolean; moved: boolean } | null = null;

    public constructor() {
        super();
        this.attachShadow({ mode: 'open' });
    }

    public override connectedCallback(): void {
        super.connectedCallback();
        this.#timers = [
            setInterval(() => this.#paint(), 60),
            setInterval(() => void this.#refreshClock(), 1500),
            setInterval(() => void this.#loadDisplays(), 15000),
            setInterval(() => void this.#loadTimers(), 5000),
        ];
    }

    public override disconnectedCallback(): void {
        super.disconnectedCallback();
        this.#timers.forEach(timer => clearInterval(timer));
        this.#timers = [];
    }

    // -----------------------------------------------------------------------------------------------------------------
    // Data
    // -----------------------------------------------------------------------------------------------------------------

    #t(key: string, ...args: Array<string | number>): string {
        return translate(this.systemLang, key, ...args);
    }

    get #instance(): string {
        return adapterInstance(this.settings.instance);
    }

    get #app(): AppEntry | undefined {
        return this.#apps[this.#index];
    }

    #visible(): boolean {
        return this.offsetParent !== null && !document.hidden;
    }

    async #send<T>(command: string, data: unknown, timeoutMs = 6000): Promise<T> {
        if (!this.socket) {
            throw new Error('not connected');
        }
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
            return await Promise.race([
                this.socket.sendTo<T>(this.#instance, command, data),
                new Promise<never>((_, reject) => {
                    timer = setTimeout(() => reject(new Error('timeout')), timeoutMs);
                }),
            ]);
        } finally {
            clearTimeout(timer);
        }
    }

    async #loadDisplays(first = false): Promise<void> {
        if (!this.socket || (!first && !this.#visible())) {
            return;
        }
        try {
            const answer = await this.#send<{ displays?: DisplayEntry[] }>('getDisplays', {});
            this.#displays = (Array.isArray(answer?.displays) ? answer.displays : []).filter(d => d.enabled);
            this.#running = true;
        } catch {
            this.#running = false;
        }
        if (!this.#displays.some(d => d.name === this.#device)) {
            this.#device = (this.#displays.find(d => d.connected) ?? this.#displays[0])?.name ?? '';
            this.#screen = null;
            this.#loop = [];
        }
        this.#draw();
    }

    /** Running timers for the previews */
    async #loadTimers(first = false): Promise<void> {
        if (!this.socket || (!first && (!this.#visible() || !this.#apps.some(app => usesTimer(app.areas))))) {
            return;
        }
        try {
            const answer = await this.#send<{ devices?: Array<{ id: string; name: string }>; timers?: TimerEntry[] }>(
                'getTimers',
                {},
            );
            if (Array.isArray(answer?.devices)) {
                const known = this.#alexa?.devices.length;
                this.#alexa = { devices: answer.devices, timers: answer.timers ?? [] };
                if (known !== answer.devices.length) {
                    this.#draw();
                }
            }
        } catch {
            // the instance is not running
        }
    }

    /** Lists of the instance and the history instances - once per instance */
    async #load(): Promise<void> {
        if (!this.socket || this.#loadedFor === this.#instance) {
            return;
        }
        this.#loadedFor = this.#instance;
        await this.#loadDisplays(true);
        void this.#refreshClock();
        void this.#loadTimers(true);
        try {
            const icons = await this.#send<Array<{ value: string }>>('getIcons', {});
            this.#iconList = Array.isArray(icons) ? icons.map(i => i.value).filter(Boolean) : [];
        } catch {
            // no list
        }
        try {
            const instances = await this.socket.getObjectViewSystem('instance', 'system.adapter.', 'system.adapter.香');
            this.#historyInstances = Object.values(instances)
                .filter(obj => (obj.common as { getHistory?: boolean })?.getHistory)
                .map(obj => obj._id.replace('system.adapter.', ''));
        } catch {
            // no list
        }
        this.#draw();
    }

    /** Apps in the loop of the selected clock and the picture it shows */
    async #refreshClock(): Promise<void> {
        const device = this.#device;
        const socket = this.socket;
        if (!socket || !device || this.#view !== 'list' || this.#busy || !this.#visible()) {
            return;
        }
        this.#busy = true;
        try {
            const prefix = `${this.#instance}.${device}.apps.`;
            const channels = await socket.getObjectViewSystem('channel', prefix, `${prefix}香`);
            const loop: LoopApp[] = [];
            await Promise.all(
                Object.values(channels)
                    .filter(obj => !obj._id.substring(prefix.length).includes('.'))
                    .map(async obj => {
                        const [enabled, slot] = await Promise.all([
                            socket.getState(`${obj._id}.enabled`),
                            socket.getState(`${obj._id}.slot`),
                        ]);
                        if (typeof slot?.val === 'number') {
                            loop.push({
                                id: obj._id,
                                name: obj._id.substring(prefix.length),
                                enabled: enabled?.val === true,
                                slot: slot.val,
                            });
                        }
                    }),
            );
            loop.sort((a, b) => a.slot - b.slot);
            const connected = this.#displays.find(d => d.name === device)?.connected;
            const screen = connected ? await this.#send<Screen>('getScreen', { device }).catch(() => null) : null;
            if (device === this.#device) {
                this.#loop = loop;
                this.#screen = screen && !screen.error ? screen : null;
                this.#draw();
            }
        } catch {
            // next time
        } finally {
            this.#busy = false;
        }
    }

    /** Value of a state, read again after a few seconds */
    #state(oid: string): CachedState | undefined {
        const cached = this.#cache.get(oid);
        const socket = this.socket;
        if (socket && oid && !this.#loading.has(oid) && (!cached || Date.now() - cached.read > VALUE_MAX_AGE_MS)) {
            this.#loading.add(oid);
            Promise.all([socket.getState(oid), cached ? undefined : socket.getObject(oid)])
                .then(([state, obj]) => {
                    const val = state?.val ?? undefined;
                    if (cached) {
                        this.#cache.set(oid, { ...cached, val, ts: state?.ts, read: Date.now() });
                        return;
                    }
                    const common = (obj?.common ?? {}) as Partial<ioBroker.StateCommon>;
                    const custom = (common.custom ?? {}) as Record<string, { enabled?: boolean }>;
                    this.#cache.set(oid, {
                        val,
                        ts: state?.ts,
                        name: this.text(common.name) || oid,
                        unit: common.unit ?? '',
                        numeric: common.type === 'number' || typeof val === 'number',
                        min: common.min,
                        max: common.max,
                        history: Object.keys(custom).find(
                            key => custom[key]?.enabled && this.#historyInstances.includes(key),
                        ),
                        read: Date.now(),
                    });
                    this.#draw();
                })
                .catch(() => {
                    this.#cache.set(oid, { val: undefined, name: oid, unit: '', numeric: false, read: Date.now() });
                })
                .finally(() => this.#loading.delete(oid));
        }
        return cached;
    }

    #chart(c: AreaContent): number[] {
        const { oid, historyInstance } = c;
        if (!oid || !historyInstance || !this.socket) {
            return SAMPLE_CHART;
        }
        const key = `${historyInstance} ${oid}`;
        if (!this.#charts.has(key)) {
            this.#charts.set(key, null);
            this.socket
                .getHistory(oid, {
                    instance: historyInstance,
                    end: Date.now(),
                    count: 52,
                    aggregate: 'none',
                    returnNewestEntries: true,
                })
                .then(result => {
                    const values = ((result as unknown as Array<{ val: unknown }>) ?? [])
                        .map(entry => entry.val)
                        .filter((val): val is number => typeof val === 'number');
                    this.#charts.set(key, values.length ? values.slice(-52) : null);
                })
                .catch(() => undefined);
        }
        return this.#charts.get(key) ?? SAMPLE_CHART;
    }

    #icon(name: string): IconPixels | undefined {
        if (name && !this.#icons.has(name)) {
            this.#icons.set(name, null);
            this.#send<{ data?: string }>('getIconImage', { icon: name })
                .then(async answer => {
                    if (!answer?.data?.startsWith('data:image/')) {
                        return;
                    }
                    const image = new Image();
                    image.src = answer.data;
                    await image.decode();
                    const canvas = document.createElement('canvas');
                    canvas.width = image.width;
                    canvas.height = image.height;
                    const context = canvas.getContext('2d')!;
                    context.drawImage(image, 0, 0);
                    const { data } = context.getImageData(0, 0, image.width, image.height);
                    const pixels: Pixels = [];
                    for (let i = 0; i < data.length; i += 4) {
                        const lit = data[i + 3] > 127 && data[i] + data[i + 1] + data[i + 2] > 0;
                        pixels.push(lit ? `rgb(${data[i]},${data[i + 1]},${data[i + 2]})` : null);
                    }
                    this.#icons.set(name, { width: image.width, height: image.height, pixels });
                })
                .catch(() => undefined);
        }
        return this.#icons.get(name) ?? undefined;
    }

    #context(app: PreviewApp): ValueContext {
        const contents = app.areas.flatMap(a => a.contents);
        const now = Date.now();
        const options = app.timer ?? {};
        const timers = usesTimer(app.areas) ? selectTimers(this.#alexa?.timers ?? [], options, now) : [];
        return {
            timer: usesTimer(app.areas) ? (pickTimer(timers, options, now) ?? sampleTimer(now)) : undefined,
            state: oid => {
                const state = this.#state(oid);
                const probe = this.#probe.get(oid);
                return (
                    state && {
                        val: probe ?? state.val,
                        unit: state.unit,
                        ts: probe === undefined ? state.ts : undefined,
                    }
                );
            },
            input: id => {
                const val = app.name ? this.#state(`${this.#instance}.apps.${app.name}.${id}`)?.val : undefined;
                if (val !== undefined && val !== null && val !== '') {
                    return val;
                }
                const kind = contents.find(c => c.id === id)?.kind;
                return kind === 'progress' ? 60 : kind === 'chart' ? SAMPLE_CHART : 'Text';
            },
            history: id => {
                const found = contents.find(c => c.id === id);
                return found && this.#chart(found);
            },
            formatNumber: (value, decimals) => {
                const digits = decimals ?? Math.min((String(value).split('.')[1] ?? '').length, 3);
                return value.toLocaleString(this.systemLang, {
                    minimumFractionDigits: digits,
                    maximumFractionDigits: digits,
                });
            },
        };
    }

    /** Displays of this size have region layouts (TC002) */
    #regions(size: Size): boolean {
        const known = this.#displays.filter(d => sizeOf(d) === size && d.layouts !== null);
        return known.length ? known.every(d => d.layouts) : size === '52x16';
    }

    #page(key: string, app: PreviewApp, size: Size): [Page, Map<string, AreaState>] {
        let states = this.#pages.get(key);
        if (!states) {
            states = new Map();
            this.#pages.set(key, states);
        }
        const regions = this.#regions(size);
        const ctx = this.#context(app);
        const now = Date.now();
        const page = resolvePage(app.areas, states, { size, regions, ctx, now, lang: this.systemLang });
        const [width, height] = DIMS[size];
        page.elements.unshift(
            ...timerElements(ctx.timer, app.timer ?? {}, { width, height, regions }, now, app.background),
        );
        return [page, states];
    }

    /** Sizes of the clocks which show the app (both if unknown) */
    #sizes(app: AppEntry): Size[] {
        const found = new Set(this.#displaysOf(app).map(sizeOf));
        const sizes = SIZES.filter(size => found.has(size));
        return sizes.length ? sizes : SIZES;
    }

    #displaysOf(app: AppEntry): DisplayEntry[] {
        return this.#displays.filter(d => !app.devices || app.devices.includes(d.name));
    }

    // -----------------------------------------------------------------------------------------------------------------
    // Changes
    // -----------------------------------------------------------------------------------------------------------------

    #store(): void {
        this.#valueJson = JSON.stringify(this.#apps);
        if (!this.changeValue(JSON.parse(this.#valueJson))) {
            // the host did not take it (e.g. disabled): back to the stored value
            this.#valueJson = '\u0000';
        }
        this.#draw();
    }

    /**
     * Changes the edited app
     *
     * @param change - changes the app
     * @param done - false: preview only (e.g. while typing), the value is stored with the next call
     */
    #patch(change: (app: AppEntry) => void, done = true): void {
        const app = this.#app;
        if (!app) {
            return;
        }
        change(app);
        if (!done) {
            this.#draw();
            return;
        }
        const json = JSON.stringify(app);
        if (json !== this.#before) {
            this.#undo.push(this.#before);
            this.#undo.splice(0, this.#undo.length - 50);
            this.#before = json;
        }
        this.#store();
    }

    #patchArea(change: (area: Area) => void, done = true): void {
        this.#patch(app => {
            const found = app.areas.find(a => a.id === this.#area);
            if (found) {
                change(found);
            }
        }, done);
    }

    #patchContent(id: string, change: Partial<AreaContent>, done = true): void {
        this.#patchArea(a => {
            const found = a.contents.find(c => c.id === id);
            if (found) {
                Object.assign(found, change);
                for (const [key, value] of Object.entries(change)) {
                    if (value === undefined || value === '') {
                        delete (found as unknown as Record<string, unknown>)[key];
                    }
                }
            }
        }, done);
    }

    #undoChange(): void {
        const json = this.#undo.pop();
        if (json) {
            this.#before = json;
            this.#apps[this.#index] = JSON.parse(json) as AppEntry;
            this.#store();
        }
    }

    #uniqueName(name: string, except = -1): string {
        const base = cleanName(name) || 'App';
        const used = new Set(this.#apps.filter((_, i) => i !== except).map(a => a.name.toLowerCase()));
        let result = base;
        for (let i = 2; used.has(result.toLowerCase()); i++) {
            result = `${base.slice(0, 32 - String(i).length)}${i}`;
        }
        return result;
    }

    #newId(prefix: string, app: AppEntry): string {
        const used = new Set(app.areas.flatMap(a => [a.id, ...a.contents.map(c => c.id)]));
        let i = 1;
        while (used.has(`${prefix}${i}`)) {
            i++;
        }
        return `${prefix}${i}`;
    }

    #open(index: number): void {
        const app = this.#apps[index];
        this.#view = 'edit';
        this.#index = index;
        this.#area = app.areas[0]?.id ?? '';
        this.#undo = [];
        this.#before = JSON.stringify(app);
        this.#removing = false;
        this.#message = null;
        this.#probe.clear();
        if (!this.#sizes(app).includes(this.#size)) {
            this.#size = this.#sizes(app)[0];
        }
        this.#draw();
    }

    #back(): void {
        this.#view = 'list';
        this.#probe.clear();
        this.#pages.clear();
        this.#draw();
    }

    async #pickState(title: string, current = ''): Promise<string | undefined> {
        const result = await this.openDialog({
            title,
            form: { type: 'panel', items: { oid: { type: 'objectId', label: this.#t('state') } } },
            data: { oid: current },
        });
        const oid = typeof result?.oid === 'string' ? result.oid.trim() : '';
        if (oid && !this.#cache.has(oid)) {
            // name, unit and history of the state are needed right away
            this.#state(oid);
            for (let i = 0; i < 40 && !this.#cache.has(oid); i++) {
                await new Promise(resolve => setTimeout(resolve, 50));
            }
        }
        return oid || undefined;
    }

    async #useTemplate(template: Template): Promise<void> {
        const oids: string[] = [];
        for (let i = 0; i < template.states; i++) {
            const oid = await this.#pickState(this.#t(i ? 'pickSecond' : 'pickValue'));
            if (!oid) {
                return;
            }
            oids.push(oid);
        }
        const areas = normalizeAreas(template.make(oids, key => this.#t(key)));
        for (const c of areas.flatMap(a => a.contents)) {
            this.#applyState(c);
        }
        this.#apps.push({
            name: this.#uniqueName((oids[0] && this.#cache.get(oids[0])?.name) || this.#t(`t_${template.key}`)),
            enabled: true,
            ...(this.#device ? { devices: [this.#device] } : {}),
            duration: 10,
            ...(usesTimer(areas) ? { timer: {} } : {}),
            areas,
        });
        this.#store();
        this.#open(this.#apps.length - 1);
    }

    /** Value range and history instance from the object of the state */
    #applyState(c: AreaContent): void {
        const state = c.oid ? this.#cache.get(c.oid) : undefined;
        if (c.kind === 'chart' && c.source !== 'input') {
            c.source = 'history';
            c.historyInstance = state?.history;
        } else if (c.source === 'history') {
            c.source = 'state';
        }
        if (c.kind === 'progress' && state) {
            c.min ??= state.min;
            c.max ??= state.max;
        }
        for (const key of ['min', 'max', 'historyInstance'] as const) {
            if (c[key] === undefined) {
                delete c[key];
            }
        }
    }

    async #addContent(source: ContentSource): Promise<void> {
        const oid = source === 'state' ? await this.#pickState(this.#t('pickValue')) : undefined;
        if (source === 'state' && !oid) {
            return;
        }
        this.#patch(app => {
            if (source === 'timer' && !usesTimer(app.areas)) {
                // an app with other contents stays in the loop
                app.timer = { ...app.timer, always: true, style: 'none' };
            }
            const found = app.areas.find(a => a.id === this.#area);
            found?.contents.push({
                id: this.#newId(source === 'input' ? 'text' : 'c', app),
                kind: 'text',
                source,
                unit: true,
                scroll: 'auto',
                speed: 'normal',
                color: COLORS[found.contents.length % COLORS.length],
                ...(oid ? { oid } : {}),
                ...(source === 'text' ? { text: 'Text' } : {}),
            });
        });
    }

    #newArea(app: AppEntry, size: Size, box: Box): Area {
        const other = SIZES.find(s => s !== size)!;
        const [width, height] = DIMS[other];
        const clock: ContentSource = app.areas.some(a => a.contents.some(c => c.source === 'date')) ? 'time' : 'date';
        return normalizeAreas([
            {
                id: this.#newId('a', app),
                contents: [content(this.#newId('c', app), clock, COLORS[app.areas.length % COLORS.length])],
                places: { [size]: { box }, [other]: { box: [0, 0, width, height], hidden: true } },
            },
        ])[0];
    }

    #split(boxes: Box[]): void {
        const size = this.#size;
        this.#patch(app => {
            const shown = visibleAreas(app.areas, size);
            const order = [...shown, ...app.areas.filter(a => !shown.includes(a))];
            boxes.forEach((box, i) => {
                if (order[i]) {
                    order[i].places[size] = { box: [...box] };
                } else {
                    app.areas.push(this.#newArea(app, size, [...box]));
                }
            });
            order.slice(boxes.length).forEach(a => {
                a.places[size] = { box: a.places[size]?.box ?? [0, 0, 8, 8], hidden: true };
            });
            this.#area = (order[0] ?? app.areas[0]).id;
        });
    }

    async #showOnClock(): Promise<void> {
        const app = this.#app;
        const device = this.#previewDevice();
        if (!app || !device) {
            return;
        }
        this.#message = { text: '…', error: false };
        this.#draw();
        try {
            const { name, areas, background, timer } = app;
            const answer = await this.#send<Screen>(
                'previewApp',
                { device: device.name, name, areas, background, timer },
                20000,
            );
            this.#message = answer?.error
                ? { text: answer.error, error: true }
                : { text: this.#t('shown', device.name), error: false };
        } catch (error) {
            this.#message = { text: error instanceof Error ? error.message : String(error), error: true };
        }
        this.#draw();
    }

    /** Connected clock of the shown size, preferably one that shows the app */
    #previewDevice(): DisplayEntry | undefined {
        const fits = this.#displays.filter(d => d.connected && sizeOf(d) === this.#size);
        const own = this.#app ? this.#displaysOf(this.#app) : [];
        return fits.find(d => own.includes(d)) ?? fits[0];
    }

    async #setLoop(app: LoopApp, state: 'enabled' | 'slot', value: boolean | number): Promise<void> {
        await this.setState(`${app.id}.${state}`, value);
        if (state === 'enabled') {
            app.enabled = value as boolean;
        } else {
            const others = this.#loop.filter(a => a !== app);
            others.splice(value as number, 0, app);
            this.#loop = others;
        }
        this.#draw();
    }

    // -----------------------------------------------------------------------------------------------------------------
    // Mouse and keyboard
    // -----------------------------------------------------------------------------------------------------------------

    #toPixel(event: PointerEvent): [number, number] {
        const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
        const [width, height] = DIMS[this.#size];
        return [
            ((event.clientX - rect.left) / rect.width) * width,
            ((event.clientY - rect.top) / rect.height) * height,
        ];
    }

    #onDown(event: PointerEvent): void {
        const app = this.#app;
        if (!app) {
            return;
        }
        const [x, y] = this.#toPixel(event);
        const shown = visibleAreas(app.areas, this.#size);
        const selected = shown.find(a => a.id === this.#area)?.places[this.#size].box;
        const resize =
            !!selected &&
            Math.abs(x - selected[0] - selected[2]) < 1.6 &&
            Math.abs(y - selected[1] - selected[3]) < 1.6;
        if (!resize) {
            const hit = [...shown].reverse().find(a => {
                const [left, top, width, height] = a.places[this.#size].box;
                return x >= left && x <= left + width && y >= top && y <= top + height;
            });
            if (!hit) {
                return;
            }
            this.#area = hit.id;
        }
        const box = app.areas.find(a => a.id === this.#area)!.places[this.#size].box;
        this.#drag = { x, y, box: [...box], resize, moved: false };
        (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
        this.#draw();
    }

    #onMove(event: PointerEvent): void {
        const drag = this.#drag;
        if (!drag) {
            return;
        }
        const [x, y] = this.#toPixel(event);
        const [width, height] = DIMS[this.#size];
        const box = drag.resize
            ? resizeBox(drag.box, 'se', x - drag.x, y - drag.y, width, height)
            : moveBox(drag.box, x - drag.x, y - drag.y, width, height);
        if (drag.moved || box.join() !== drag.box.join()) {
            drag.moved = true;
            this.#patchArea(a => (a.places[this.#size].box = box), false);
        }
    }

    #onUp(): void {
        const moved = this.#drag?.moved;
        this.#drag = null;
        if (moved) {
            this.#patch(() => undefined);
        }
    }

    #onKey(event: KeyboardEvent): void {
        const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
        if (step) {
            event.preventDefault();
            const [width, height] = DIMS[this.#size];
            const change = event.shiftKey
                ? (box: Box): Box => resizeBox(box, 'se', step[0], step[1], width, height)
                : (box: Box): Box => moveBox(box, step[0], step[1], width, height);
            this.#patchArea(a => (a.places[this.#size].box = change(a.places[this.#size].box)));
        } else if (event.key === 'z' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            this.#undoChange();
        }
    }

    // -----------------------------------------------------------------------------------------------------------------
    // Drawing
    // -----------------------------------------------------------------------------------------------------------------

    protected override render(): void {
        const json = JSON.stringify(this.value ?? []);
        if (json !== this.#valueJson) {
            this.#valueJson = json;
            this.#apps = parseApps(this.value);
            if (this.#view === 'edit' && this.#app) {
                this.#before = JSON.stringify(this.#app);
            } else if (this.#view === 'edit') {
                this.#view = 'list';
            }
        }
        void this.#load();
        this.#draw();
    }

    #draw(): void {
        if (this.shadowRoot) {
            const view =
                this.#view === 'edit' && this.#app
                    ? this.#editView(this.#app)
                    : this.#view === 'templates'
                      ? this.#templateView()
                      : this.#listView();
            render(
                html`<style>
                        ${STYLE}
                    </style>
                    ${view}`,
                this.shadowRoot,
            );
            this.#paint();
        }
    }

    #paintPixels(canvas: HTMLCanvasElement, pixels: Pixels, width: number, height: number, scale: number): void {
        if (canvas.width !== width * scale || canvas.height !== height * scale) {
            canvas.width = width * scale;
            canvas.height = height * scale;
        }
        const context = canvas.getContext('2d')!;
        context.fillStyle = '#05070a';
        context.fillRect(0, 0, canvas.width, canvas.height);
        const dot = scale - Math.max(1, Math.round(scale * 0.14));
        pixels.forEach((color, i) => {
            context.fillStyle = color ?? '#141a22';
            context.fillRect((i % width) * scale, Math.floor(i / width) * scale, dot, dot);
        });
    }

    #paintApp(canvas: HTMLCanvasElement, key: string, app: PreviewApp, size: Size, scale: number): void {
        const [width, height] = DIMS[size];
        const [page, states] = this.#page(`${key} ${size}`, app, size);
        const owner = new Map(app.areas.flatMap(a => a.contents.map(c => [c.id, a.id] as const)));
        const now = Date.now();
        const pixels = pagePixels(page.elements, width, height, {
            icon: name =>
                name.startsWith(RAINBOW_PREFIX)
                    ? { width, height, pixels: rainbowPixels(width, height, now) }
                    : this.#icon(name),
            elapsed: id => now - (states.get(owner.get(id) ?? '')?.since ?? now),
            background: app.background,
            now: this.#regions(size) ? now : undefined,
        });
        this.#paintPixels(canvas, pixels, width, height, scale);
    }

    /** Redraws the pictures (scrolling texts, changing contents) */
    #paint(): void {
        if (!this.shadowRoot || !this.#visible()) {
            return;
        }
        for (const canvas of this.shadowRoot.querySelectorAll('canvas')) {
            const { app, template, screen } = canvas.dataset;
            if (app !== undefined) {
                const entry = this.#apps[Number(app)];
                if (entry) {
                    this.#paintApp(canvas, `app ${entry.name}`, entry, this.#sizes(entry)[0], 4);
                }
            } else if (template) {
                let areas = this.#templateApps.get(template);
                if (!areas) {
                    const found = TEMPLATES.find(t => t.key === template)!;
                    areas = normalizeAreas(found.make([], key => this.#t(key)));
                    // sample values instead of states
                    for (const c of areas.flatMap(a => a.contents)) {
                        if (c.source === 'state' && c.kind !== 'progress') {
                            c.source = 'text';
                            c.text = c.id === 'c2' ? '3.4 °C' : template === 'bar' ? '68 %' : '21.5 °C';
                        } else if (c.source === 'state') {
                            c.source = 'input';
                        }
                    }
                    this.#templateApps.set(template, areas);
                }
                this.#paintApp(canvas, `template ${template}`, { areas }, '52x16', 4);
            } else if (screen !== undefined) {
                const s = this.#screen;
                const known = this.#displays.find(d => d.name === this.#device);
                const width = s?.width ?? known?.width ?? 52;
                const height = s?.height ?? known?.height ?? 16;
                const pixels = s
                    ? s.pixels.map(p => (p ? `#${p.toString(16).padStart(6, '0')}` : null))
                    : new Array<null>(width * height).fill(null);
                this.#paintPixels(canvas, pixels, width, height, width > 40 ? 16 : 24);
            } else if (this.#app) {
                this.#paintStage(canvas, this.#app);
            }
        }
    }

    #paintStage(canvas: HTMLCanvasElement, app: AppEntry): void {
        const scale = this.#size === '52x16' ? 18 : 28;
        this.#paintApp(canvas, 'edit', app, this.#size, scale);
        const context = canvas.getContext('2d')!;
        for (const a of visibleAreas(app.areas, this.#size)) {
            const [x, y, w, h] = a.places[this.#size].box.map(v => v * scale);
            const selected = a.id === this.#area;
            context.strokeStyle = selected ? '#4a9eff' : '#5d7391';
            context.lineWidth = selected ? 2 : 1;
            context.strokeRect(x + 1, y + 1, w - 3, h - 3);
            if (selected) {
                context.fillStyle = '#4a9eff';
                context.fillRect(x + w - 12, y + h - 12, 12, 12);
            }
        }
    }

    /** First problem of the page the user should know about */
    #warning(app: AppEntry): string {
        const size = this.#size;
        const shown = visibleAreas(app.areas, size);
        const ctx = this.#context(app);
        const regions = this.#regions(size);
        let scrolling = 0;
        for (const a of shown) {
            const number = app.areas.indexOf(a) + 1;
            const [x, , w, h] = a.places[size].box;
            for (const c of a.contents) {
                if (c.kind === 'chart' && c.source === 'history' && !c.historyInstance) {
                    return this.#t('noHistory');
                }
                if ((c.kind === 'icon' || c.kind === 'iconText') && !c.icon) {
                    return this.#t('w_noIcon', number);
                }
                if (isClockKind(c.kind)) {
                    const { problem } = resolveArea(a, c, size, ctx, { now: new Date(), lang: this.systemLang });
                    if (problem) {
                        return this.#t('w_small', number);
                    }
                    continue;
                }
                if (c.kind !== 'text' && c.kind !== 'iconText') {
                    continue;
                }
                if (h < 5) {
                    return this.#t('w_low', number);
                }
                if (c.kind === 'iconText' && (h < ICON_WIDTH || w <= ICON_WIDTH + 2)) {
                    return this.#t('w_icon', number);
                }
                const resolved = resolveArea(a, c, size, ctx, { now: new Date(), lang: this.systemLang });
                if (resolved.problem === 'cut') {
                    return this.#t('w_cut', resolved.text ?? '', number);
                }
                const element = resolved.elements.find(r => r.element.type === 'text');
                const text = element?.text ?? '';
                const box = element?.element.box ?? [x, 0, w, h];
                const font = (element?.element as TextElement | undefined)?.font ?? 'small';
                const missing = [...text].find(char => char !== ' ' && !glyphRows(font, char)?.length);
                if (missing) {
                    return this.#t('w_char', missing);
                }
                // small clocks scroll one text only, across the whole display
                const full = box[0] <= ICON_WIDTH + 2 && box[0] + box[2] === DIMS[size][0];
                const canScroll = regions || (full && scrolling === 0);
                if (resolved.scrollMs && canScroll) {
                    scrolling++;
                } else if ((c.scroll === 'never' || ticks(c) || !canScroll) && textWidth(text, 'small') > box[2]) {
                    return this.#t('w_cut', text, number);
                }
            }
        }
        const overlap = shown.some((a, i) =>
            shown.slice(i + 1).some(b => {
                const [ax, ay, aw, ah] = a.places[size].box;
                const [bx, by, bw, bh] = b.places[size].box;
                return ax < bx + bw && bx < ax + aw && ay < by + bh && by < ay + ah;
            }),
        );
        return overlap ? this.#t('w_overlap') : '';
    }

    // -----------------------------------------------------------------------------------------------------------------
    // Views
    // -----------------------------------------------------------------------------------------------------------------

    #listView(): TemplateResult {
        const display = this.#displays.find(d => d.name === this.#device);
        return html`<div class="row">
                <h2 class="grow">${this.#t('myApps')}</h2>
                <button
                    class="primary"
                    @click=${() => this.#show('templates')}
                >
                    ${this.#t('newApp')}
                </button>
            </div>
            <div class="muted">${this.#apps.length ? this.#t('saveHint') : this.#t('noApps')}</div>
            ${this.#running ? nothing : html`<p class="warning">${this.#t('notRunning')}</p>`}
            <div class="tiles">
                ${this.#apps.map(
                    (app, i) =>
                        html`<div class=${app.enabled ? '' : 'off'}>
                            <button
                                class="tile"
                                @click=${() => this.#open(i)}
                            >
                                <span class="thumb"><canvas data-app=${i}></canvas></span>
                                <b>${app.name}</b>
                                <span class="muted"
                                    >${app.devices
                                        ? app.devices.join(', ') || this.#t('noDevice')
                                        : this.#t('allDevices')}</span
                                >
                            </button>
                            <label class="check"
                                ><input
                                    type="checkbox"
                                    .checked=${app.enabled}
                                    @change=${(e: Event) => {
                                        app.enabled = (e.target as HTMLInputElement).checked;
                                        this.#store();
                                    }}
                                />${this.#t('show')}</label
                            >
                        </div>`,
                )}
                <button
                    class="tile new"
                    @click=${() => this.#show('templates')}
                >
                    ${this.#t('newApp')}
                </button>
            </div>
            ${display
                ? html`<h3>${this.#t('onClock')}</h3>
                      <div class="row">
                          ${this.#displays.map(
                              d =>
                                  html`<button
                                      class=${d.name === this.#device ? 'on' : ''}
                                      aria-pressed=${d.name === this.#device}
                                      @click=${() => {
                                          this.#device = d.name;
                                          this.#screen = null;
                                          this.#loop = [];
                                          this.#draw();
                                          void this.#refreshClock();
                                      }}
                                  >
                                      ${d.name} <span class="muted">${d.model}</span>
                                  </button>`,
                          )}
                      </div>
                      <div class="clock">
                          <div>
                              <canvas
                                  data-screen
                                  role="img"
                                  aria-label=${display.name}
                              ></canvas>
                              ${display.connected ? nothing : html`<p class="warning">${this.#t('offline')}</p>`}
                          </div>
                          <div>
                              <span class="muted">${this.#t('onClockHint')}</span>
                              <ol>
                                  ${this.#loop.map((app, i) => this.#loopRow(app, i, display.connected))}
                              </ol>
                          </div>
                      </div>`
                : nothing}`;
    }

    #loopRow(app: LoopApp, i: number, connected: boolean): TemplateResult {
        return html`<li class=${this.#screen?.app === app.name ? 'now' : ''}>
            <label class="check grow"
                ><input
                    type="checkbox"
                    .checked=${app.enabled}
                    ?disabled=${!connected}
                    @change=${(e: Event) => void this.#setLoop(app, 'enabled', (e.target as HTMLInputElement).checked)}
                />${app.name}</label
            >
            <button
                class="square"
                ?disabled=${!i || !connected}
                aria-label="${app.name} ${this.#t('up')}"
                @click=${() => void this.#setLoop(app, 'slot', i - 1)}
            >
                ↑
            </button>
            <button
                class="square"
                ?disabled=${i === this.#loop.length - 1 || !connected}
                aria-label="${app.name} ${this.#t('down')}"
                @click=${() => void this.#setLoop(app, 'slot', i + 1)}
            >
                ↓
            </button>
        </li>`;
    }

    #show(view: 'list' | 'templates'): void {
        this.#view = view;
        this.#draw();
    }

    #templateView(): TemplateResult {
        return html`<div class="row">
                <h2 class="grow">${this.#t('templates')}</h2>
                <button @click=${() => this.#show('list')}>${this.#t('cancel')}</button>
            </div>
            <div class="tiles">
                ${TEMPLATES.map(
                    template =>
                        html`<button
                            class="tile"
                            @click=${() => void this.#useTemplate(template)}
                        >
                            <span class="thumb"><canvas data-template=${template.key}></canvas></span>
                            <b>${this.#t(`t_${template.key}`)}</b>
                            <span class="muted">${this.#t(`t_${template.key}_d`)}</span>
                        </button>`,
                )}
            </div>`;
    }

    #editView(app: AppEntry): TemplateResult {
        const sizes = this.#sizes(app);
        if (!sizes.includes(this.#size)) {
            this.#size = sizes[0];
        }
        const [width, height] = DIMS[this.#size];
        const icon = width > 40 ? 1.2 : 1.9;
        const selected = app.areas.find(a => a.id === this.#area) ?? app.areas[0];
        return html`<div class="row">
                <button @click=${() => this.#back()}>${this.#t('back')}</button>
                <input
                    type="text"
                    style="max-width: 320px"
                    aria-label=${this.#t('name')}
                    maxlength="32"
                    .value=${app.name}
                    @change=${(e: Event) => {
                        const input = e.target as HTMLInputElement;
                        const name = this.#uniqueName(input.value, this.#index);
                        input.value = name;
                        this.#patch(a => (a.name = name));
                    }}
                />
                <span class="grow"></span>
                <button
                    ?disabled=${!this.#undo.length}
                    @click=${() => this.#undoChange()}
                >
                    ${this.#t('undo')}
                </button>
            </div>
            <div class="editor">
                <section>
                    <div class="row">
                        ${sizes.map(
                            size =>
                                html`<button
                                    class=${size === this.#size ? 'on' : ''}
                                    aria-pressed=${size === this.#size}
                                    @click=${() => {
                                        this.#size = size;
                                        this.#draw();
                                    }}
                                >
                                    ${this.#t(size === '52x16' ? 'bigClock' : 'smallClock')}
                                </button>`,
                        )}
                        <span class="grow"></span>
                        <button
                            ?disabled=${!this.#previewDevice()}
                            @click=${() => void this.#showOnClock()}
                        >
                            ${this.#t('showOnClock')}
                        </button>
                    </div>
                    ${this.#message
                        ? html`<div class=${this.#message.error ? 'error' : 'muted'}>${this.#message.text}</div>`
                        : nothing}
                    <span
                        class="label"
                        style="margin-top: 10px"
                        >${this.#t('split')}</span
                    >
                    <div
                        class="row"
                        style="margin-bottom: 12px"
                    >
                        ${SPLITS[this.#size].map(
                            (boxes, i) =>
                                html`<button
                                    class="square"
                                    aria-label="${this.#t('split')} ${i + 1}"
                                    @click=${() => this.#split(boxes)}
                                >
                                    <svg
                                        width=${width * icon}
                                        height=${height * icon}
                                        viewBox="0 0 ${width} ${height}"
                                        style="display: block"
                                    >
                                        <path
                                            d=${boxes
                                                .map(
                                                    ([x, y, w, h]) =>
                                                        `M${x + 0.5} ${y + 0.5}h${w - 1}v${Math.max(h - 1, 0.5)}h${1 - w}z`,
                                                )
                                                .join('')}
                                            fill="none"
                                            stroke="currentColor"
                                        ></path>
                                    </svg>
                                </button>`,
                        )}
                    </div>
                    <div class="stage">
                        <canvas
                            tabindex="0"
                            aria-label=${this.#t('dragHint')}
                            @pointerdown=${(e: PointerEvent) => this.#onDown(e)}
                            @pointermove=${(e: PointerEvent) => this.#onMove(e)}
                            @pointerup=${() => this.#onUp()}
                            @pointercancel=${() => this.#onUp()}
                            @keydown=${(e: KeyboardEvent) => this.#onKey(e)}
                        ></canvas>
                    </div>
                    <div
                        class="warning"
                        role="status"
                    >
                        ${this.#warning(app)}
                    </div>
                    <div class="row">
                        ${app.areas.map((a, i) => {
                            const place = a.places[this.#size];
                            const hidden = !place || place.hidden ? ` (${this.#t('hidden')})` : '';
                            return html`<button
                                class=${a === selected ? 'on' : ''}
                                aria-pressed=${a === selected}
                                @click=${() => {
                                    this.#area = a.id;
                                    this.#draw();
                                }}
                            >
                                ${this.#t('area', i + 1)}${hidden}
                            </button>`;
                        })}
                        <button
                            ?disabled=${app.areas.length >= 8}
                            @click=${() =>
                                this.#patch(a => {
                                    const box: Box = width > 40 ? [13, 5, 25, 6] : [8, 0, 16, 8];
                                    const added = this.#newArea(a, this.#size, box);
                                    a.areas.push(added);
                                    this.#area = added.id;
                                })}
                        >
                            + ${this.#t('addArea')}
                        </button>
                    </div>
                    <p class="muted">${this.#t('dragHint')}</p>
                    ${usesClock(app.areas) ? html`<p class="muted">${this.#t('clockHint')}</p>` : nothing}
                </section>
                <aside>${selected ? this.#areaPanel(app, selected) : nothing} ${this.#appPanel(app)}</aside>
            </div>`;
    }

    #select(
        label: string,
        value: string,
        options: Array<[string, string]>,
        change: (v: string) => void,
    ): TemplateResult {
        return html`<select
            aria-label=${label}
            @change=${(e: Event) => change((e.target as HTMLSelectElement).value)}
        >
            ${options.map(
                ([key, text]) =>
                    html`<option
                        value=${key}
                        ?selected=${key === value}
                    >
                        ${text}
                    </option>`,
            )}
        </select>`;
    }

    #color(label: string, value: string, change: (value: string, done: boolean) => void): TemplateResult {
        return html`<input
            type="color"
            aria-label=${label}
            title=${label}
            .value=${value}
            @input=${(e: Event) => change((e.target as HTMLInputElement).value.toUpperCase(), false)}
            @change=${(e: Event) => change((e.target as HTMLInputElement).value.toUpperCase(), true)}
        />`;
    }

    #number(label: string, value: number | undefined, change: (value: number | undefined) => void): TemplateResult {
        return html`<input
            type="number"
            step="any"
            aria-label=${label}
            title=${label}
            .value=${value === undefined ? '' : String(value)}
            @change=${(e: Event) => {
                const raw = (e.target as HTMLInputElement).value;
                change(raw === '' || !Number.isFinite(Number(raw)) ? undefined : Number(raw));
            }}
        />`;
    }

    #areaPanel(app: AppEntry, a: Area): TemplateResult {
        const place = a.places[this.#size];
        const sources: ContentSource[] = ['state', 'text', 'time', 'date', 'weekday', 'timer', 'input'];
        const names = ['addValue', 'addText', 'addTime', 'addDate', 'addWeekday', 'addTimer', 'addInput'];
        return html`<h3>${this.#t('area', app.areas.indexOf(a) + 1)}</h3>
            <span class="muted">${this.#t('contentsHint')}</span>
            ${a.contents.map((c, i) => this.#contentPanel(app, a, c, i))}
            <div class="content">
                <span class="label">${this.#t('add')}</span>
                <div
                    class="row"
                    style="gap: 6px"
                >
                    ${sources.map(
                        (source, i) =>
                            html`<button @click=${() => void this.#addContent(source)}>${this.#t(names[i])}</button>`,
                    )}
                </div>
            </div>
            ${a.contents.length > 1
                ? html`<div class="field">
                      <span class="label">${this.#t('interval')}</span>
                      ${this.#number(this.#t('interval'), a.interval, value =>
                          this.#patchArea(x => (x.interval = Math.min(Math.max(value ?? 5, 2), 600))),
                      )}
                  </div>`
                : nothing}
            <div class="field">
                <span class="label">${this.#t('align')}</span>
                <div class="row">
                    ${(['start', 'center', 'end'] as const).map(
                        align =>
                            html`<button
                                class=${a.align === align ? 'on' : ''}
                                aria-pressed=${a.align === align}
                                @click=${() => this.#patchArea(x => (x.align = align))}
                            >
                                ${this.#t(align)}
                            </button>`,
                    )}
                </div>
            </div>
            <div class="row field">
                <label class="check grow"
                    ><input
                        type="checkbox"
                        .checked=${!!place && !place.hidden}
                        @change=${(e: Event) => {
                            const shown = (e.target as HTMLInputElement).checked;
                            const [width, height] = DIMS[this.#size];
                            this.#patchArea(x => {
                                const box: Box = x.places[this.#size]?.box ?? [0, 0, width, height];
                                x.places[this.#size] = shown ? { box } : { box, hidden: true };
                            });
                        }}
                    />${this.#t('showHere')}</label
                >
                <button
                    ?disabled=${app.areas.length < 2}
                    @click=${() =>
                        this.#patch(x => {
                            x.areas = x.areas.filter(other => other.id !== a.id);
                            this.#area = x.areas[0]?.id ?? '';
                        })}
                >
                    ${this.#t('removeArea')}
                </button>
            </div>`;
    }

    #contentName(c: AreaContent): string {
        switch (c.source) {
            case 'state':
            case 'history':
                return (c.oid && this.#state(c.oid)?.name) || c.oid || this.#t('addValue');
            case 'text':
                return this.#t('addText');
            case 'input':
                return this.#t('addInput');
            case 'timer':
                return this.#t('addTimer');
            default:
                return this.#t({ time: 'addTime', date: 'addDate', weekday: 'addWeekday' }[c.source]);
        }
    }

    #contentPanel(app: AppEntry, a: Area, c: AreaContent, i: number): TemplateResult {
        const patch = (change: Partial<AreaContent>, done = true): void => this.#patchContent(c.id, change, done);
        const value = c.source === 'state' || c.source === 'history';
        const kinds: ContentKind[] =
            value || c.source === 'input'
                ? ['text', 'iconText', 'icon', 'progress', 'chart']
                : c.source === 'timer'
                  ? ['text', 'iconText', 'icon', 'progress']
                  : ['text', 'iconText', 'icon', ...(isClockSource(c.source) ? CLOCK_KINDS[c.source] : [])];
        const drawn = isClockKind(c.kind);
        const name = this.#contentName(c);
        const withText = c.kind === 'text' || c.kind === 'iconText';
        const state = c.oid ? this.#cache.get(c.oid) : undefined;
        return html`<div class="content">
            <div class="row tight">
                ${c.kind === 'icon' || drawn
                    ? nothing
                    : this.#color(`${this.#t('color')} ${name}`, c.color ?? '#FFFFFF', (color, done) =>
                          patch({ color }, done),
                      )}
                <span class="grow">
                    ${value
                        ? html`<button
                              class="link"
                              title="${c.oid ?? ''} - ${this.#t('change')}"
                              @click=${async () => {
                                  const oid = await this.#pickState(this.#t('pickValue'), c.oid);
                                  if (oid && oid !== c.oid) {
                                      this.#patchArea(x => {
                                          const found = x.contents.find(y => y.id === c.id);
                                          if (found) {
                                              found.oid = oid;
                                              delete found.min;
                                              delete found.max;
                                              this.#applyState(found);
                                          }
                                      });
                                  }
                              }}
                          >
                              ${name}<br /><span class="muted"
                                  >${state?.val ?? '-'} ${state?.unit ?? ''} · ${this.#t('change')}</span
                              >
                          </button>`
                        : name}
                </span>
                <button
                    class="square"
                    ?disabled=${!i}
                    aria-label="${name} ${this.#t('up')}"
                    @click=${() => this.#patchArea(x => x.contents.splice(i - 1, 0, ...x.contents.splice(i, 1)))}
                >
                    ↑
                </button>
                <button
                    class="square"
                    ?disabled=${a.contents.length < 2}
                    aria-label="${name} ${this.#t('remove')}"
                    @click=${() => this.#patchArea(x => x.contents.splice(i, 1))}
                >
                    ×
                </button>
            </div>
            ${c.source === 'text' && c.kind !== 'icon'
                ? html`<input
                      type="text"
                      style="margin-top: 6px"
                      aria-label=${this.#t('addText')}
                      .value=${c.text ?? ''}
                      @input=${(e: Event) => patch({ text: (e.target as HTMLInputElement).value }, false)}
                      @change=${(e: Event) => patch({ text: (e.target as HTMLInputElement).value })}
                  />`
                : nothing}
            <div class="pair">
                ${this.#select(
                    `${this.#t('kind')} ${name}`,
                    c.kind,
                    kinds.map(kind => [kind, this.#t(`k_${kind}`)]),
                    kind =>
                        this.#patchArea(x => {
                            const found = x.contents.find(y => y.id === c.id);
                            if (found) {
                                // the drawn kinds have their own colors
                                if (isClockKind(found.kind) || isClockKind(kind as ContentKind)) {
                                    delete found.color2;
                                    delete found.color3;
                                    found.color = isClockKind(kind as ContentKind)
                                        ? CLOCK_COLORS[kind as ClockKind][0]
                                        : '#FFFFFF';
                                }
                                found.kind = kind as ContentKind;
                                this.#applyState(found);
                            }
                        }),
                )}
                ${c.kind === 'icon' || c.kind === 'iconText'
                    ? html`<input
                              type="text"
                              list="icons"
                              aria-label=${this.#t('icon')}
                              placeholder=${this.#t('icon')}
                              .value=${c.icon ?? ''}
                              @change=${(e: Event) => patch({ icon: (e.target as HTMLInputElement).value.trim() })}
                          />
                          <datalist id="icons">
                              ${this.#iconList.map(icon => html`<option value=${icon}></option>`)}
                          </datalist>`
                    : c.kind === 'progress' && c.source !== 'timer'
                      ? html`<div class="row tight">
                            ${this.#number(`${this.#t('range')} (min)`, c.min ?? 0, min => patch({ min }))}
                            ${this.#number(`${this.#t('range')} (max)`, c.max ?? 100, max => patch({ max }))}
                        </div>`
                      : nothing}
                ${withText && c.source === 'timer'
                    ? this.#select(
                          `${this.#t('addTimer')}: ${this.#t('kind')}`,
                          c.timerText ?? 'left',
                          (['left', 'name', 'end'] as const).map(text => [text, this.#t(`tt_${text}`)]),
                          text => patch({ timerText: text === 'left' ? undefined : (text as TimerText) }),
                      )
                    : nothing}
                ${withText && !ticks(c)
                    ? html`${this.#select(
                          `${this.#t('scroll')} ${name}`,
                          c.scroll ?? 'auto',
                          (['auto', 'always', 'never'] as const).map(s => [s, this.#t(`s_${s}`)]),
                          scroll => patch({ scroll: scroll as AreaContent['scroll'] }),
                      )}
                      ${c.scroll === 'never'
                          ? nothing
                          : this.#select(
                                `${this.#t('speed')} ${name}`,
                                c.speed ?? 'normal',
                                (['slow', 'normal', 'fast'] as const).map(s => [s, this.#t(`v_${s}`)]),
                                speed => patch({ speed: speed as AreaContent['speed'] }),
                            )}`
                    : nothing}
            </div>
            ${c.source === 'input'
                ? html`<div
                      class="muted"
                      style="margin-top: 6px"
                  >
                      ${this.#t('scriptHint', `${this.#instance}.apps.${app.name}.${c.id}`)}
                  </div>`
                : nothing}
            ${(value || c.source === 'input') && c.kind !== 'chart' && c.kind !== 'icon'
                ? this.#thresholdFields(c, patch)
                : nothing}
            ${c.source === 'timer' && c.kind !== 'icon' ? this.#timerLimit(c, patch) : nothing}
            ${withText || drawn
                ? html`<details open>
                      <summary>${this.#t('format')}</summary>
                      ${withText
                          ? html`<label class="check"
                                >${this.#color(
                                    `${this.#t('format')}: ${this.#t('color')}`,
                                    c.color ?? '#FFFFFF',
                                    (color, done) => patch({ color }, done),
                                )}
                                ${this.#t('color')}</label
                            >`
                          : nothing}
                      ${isClockSource(c.source) ? this.#clockFields(c, patch) : nothing}
                      ${withText ? this.#sizeField(c, patch) : nothing}
                      ${withText && c.source !== 'text' ? this.#textFields(c, patch, value) : nothing}
                  </details>`
                : nothing}
            ${value && c.kind !== 'chart' && state?.numeric ? this.#tryOut(c.oid!, state) : nothing}
        </div>`;
    }

    #sizeField(c: AreaContent, patch: (change: Partial<AreaContent>) => void): TemplateResult {
        return html`<label style="display: block; margin-top: 6px"
            ><span class="label">${this.#t('size')}</span>${this.#select(
                this.#t('size'),
                c.size ?? 'auto',
                (['auto', 'small', 'bold', 'medium', 'large'] as const).map(size => [size, this.#t(`z_${size}`)]),
                size => patch({ size: size === 'auto' ? undefined : (size as ContentSize) }),
            )}</label
        >`;
    }

    /** Format and colors of time, date and weekday */
    #clockFields(c: AreaContent, patch: (change: Partial<AreaContent>, done?: boolean) => void): TemplateResult {
        const english = this.systemLang === 'en';
        const check = (key: keyof ClockOptions, label: string, fallback = false): TemplateResult =>
            html`<label class="check"
                ><input
                    type="checkbox"
                    .checked=${c[key] ?? fallback}
                    @change=${(e: Event) => {
                        const on = (e.target as HTMLInputElement).checked;
                        patch({ [key]: on === fallback ? undefined : on });
                    }}
                />${this.#t(label)}</label
            >`;
        const choice = (
            key: keyof ClockOptions,
            label: string,
            fallback: string,
            options: string[][],
        ): TemplateResult =>
            html`<label
                ><span class="label">${this.#t(label)}</span>${this.#select(
                    this.#t(label),
                    (c[key] as string | undefined) ?? fallback,
                    options as Array<[string, string]>,
                    value => patch({ [key]: value }),
                )}</label
            >`;
        const color = (key: 'color' | 'color2' | 'color3', label: string, fallback: string): TemplateResult =>
            html`<label class="check"
                >${this.#color(this.#t(label), c[key] ?? fallback, (value, done) => patch({ [key]: value }, done))}
                ${this.#t(label)}</label
            >`;

        const parts: TemplateResult[] = [];
        const { kind } = c;
        if (isClockKind(kind)) {
            if (kind === 'binary') {
                parts.push(check('seconds', 'withSeconds'));
            }
            if (kind === 'sheet') {
                parts.push(
                    choice('sheetHead', 'sheetHead', 'month', [
                        ['month', this.#t('h_month')],
                        ['weekday', this.#t('h_weekday')],
                    ]),
                );
            }
            if (kind === 'month' || kind === 'week') {
                parts.push(
                    choice('weekStart', 'weekStart', english ? 'sunday' : 'monday', [
                        ['monday', this.#t('monday')],
                        ['sunday', this.#t('sunday')],
                    ]),
                );
            }
            (['color', 'color2', 'color3'] as const).forEach((key, i) => {
                const label = COLOR_NAMES[kind][i];
                if (label && !(kind === 'binary' && i === 2 && !c.seconds)) {
                    parts.push(color(key, label, CLOCK_COLORS[kind][i]));
                }
            });
        } else if (c.source === 'time') {
            const main = c.color ?? '#FFFFFF';
            parts.push(
                check('seconds', 'withSeconds'),
                ...(c.seconds
                    ? [
                          choice('secondsSize', 'secondsSize', 'same', [
                              ['same', this.#t('ss_same')],
                              ['bottom', this.#t('ss_bottom')],
                              ['top', this.#t('ss_top')],
                          ]),
                      ]
                    : []),
                html`<label
                    ><span class="label">${this.#t('colonMode')}</span>${this.#select(
                        this.#t('colonMode'),
                        c.blink ? (c.fade ? 'fade' : 'blink') : 'steady',
                        ['steady', 'blink', 'fade'].map(mode => [mode, this.#t(`cm_${mode}`)]),
                        mode =>
                            patch({
                                blink: mode === 'steady' ? undefined : true,
                                fade: mode === 'fade' ? true : undefined,
                            }),
                    )}</label
                >`,
                check('leadingZero', 'leadingZero', true),
                check('hour12', 'hour12'),
                ...(c.hour12 ? [check('ampm', 'ampm')] : []),
                color('color2', 'c_colon', main),
                ...(c.seconds ? [color('color3', 'c_seconds', main)] : []),
            );
        } else if (c.source === 'date') {
            const [d, m, y] = ['d', 'm', 'y'].map(key => this.#t(`o_${key}`));
            parts.push(
                choice('dateOrder', 'dateOrder', english ? 'mdy' : 'dmy', [
                    ['dmy', `${d} ${m} ${y}`],
                    ['mdy', `${m} ${d} ${y}`],
                    ['ymd', `${y} ${m} ${d}`],
                ]),
                choice('dateYear', 'o_y', 'none', [
                    ['none', this.#t('y_none')],
                    ['two', '26'],
                    ['four', '2026'],
                ]),
                ...(c.monthNames
                    ? []
                    : [
                          choice('dateSeparator', 'dateSeparator', english ? 'slash' : 'dot', [
                              ['dot', '.'],
                              ['slash', '/'],
                              ['dash', '-'],
                          ]),
                      ]),
                check('monthNames', 'monthNames'),
                check('withWeekday', 'withWeekday'),
            );
        } else {
            parts.push(check('shortName', 'shortName'));
        }
        return html`<div class="pair clockFields">${parts}</div>`;
    }

    #textFields(
        c: AreaContent,
        patch: (change: Partial<AreaContent>, done?: boolean) => void,
        value: boolean,
    ): TemplateResult {
        const text = (key: 'before' | 'after'): TemplateResult => {
            const name = this.#t(key);
            const color = c[`${key}Color`];
            return html`<div>
                <label
                    ><span class="label">${name}</span
                    ><input
                        type="text"
                        .value=${c[key] ?? ''}
                        @change=${(e: Event) => patch({ [key]: (e.target as HTMLInputElement).value })}
                /></label>
                ${c[key]
                    ? html`<label style="display: block; margin-top: 6px"
                              ><span class="label">${this.#t('partSize')}</span>${this.#select(
                                  `${name}: ${this.#t('partSize')}`,
                                  c[`${key}Size`] ?? 'same',
                                  [
                                      ['same', this.#t('ps_same')],
                                      ['bottom', this.#t('ss_bottom')],
                                      ['top', this.#t('ss_top')],
                                  ],
                                  size => patch({ [`${key}Size`]: size === 'same' ? undefined : size }),
                              )}</label
                          >
                          <div class="check">
                              <label class="check"
                                  ><input
                                      type="checkbox"
                                      .checked=${!!color}
                                      @change=${(e: Event) =>
                                          patch({
                                              [`${key}Color`]: (e.target as HTMLInputElement).checked
                                                  ? '#808080'
                                                  : undefined,
                                          })}
                                  />${this.#t('ownColor')}</label
                              >
                              ${color
                                  ? this.#color(`${name}: ${this.#t('color')}`, color, (value, done) =>
                                        patch({ [`${key}Color`]: value }, done),
                                    )
                                  : nothing}
                          </div>`
                    : nothing}
            </div>`;
        };
        return html`<div class="pair">${text('before')} ${text('after')}</div>
            ${value
                ? html`<div class="pair">
                          <label
                              ><span class="label">${this.#t('decimals')}</span>${this.#select(
                                  this.#t('decimals'),
                                  c.decimals === undefined ? '' : String(c.decimals),
                                  [
                                      ['', this.#t('asIs')],
                                      ['0', '0'],
                                      ['1', '1'],
                                      ['2', '2'],
                                      ['3', '3'],
                                  ],
                                  decimals => patch({ decimals: decimals === '' ? undefined : Number(decimals) }),
                              )}</label
                          >
                          <label class="check"
                              ><input
                                  type="checkbox"
                                  .checked=${c.unit !== false}
                                  @change=${(e: Event) => patch({ unit: (e.target as HTMLInputElement).checked })}
                              />${this.#t('unit')}</label
                          >
                      </div>
                      <label style="display: block; margin-top: 6px"
                          ><span class="label">${this.#t('maxAge')}</span>${this.#number(
                              this.#t('maxAge'),
                              c.maxAge,
                              maxAge =>
                                  patch({ maxAge: maxAge && maxAge > 0 ? Math.max(Math.round(maxAge), 1) : undefined }),
                          )}</label
                      >`
                : nothing}`;
    }

    #thresholdFields(c: AreaContent, patch: (change: Partial<AreaContent>, done?: boolean) => void): TemplateResult {
        const { thresholds } = c;
        const rule = (key: 'below' | 'above', fallback: string): TemplateResult => {
            const current = thresholds?.[key];
            const set = (change: { value?: number; color?: string } | null, done = true): void => {
                const next: Thresholds = { ...thresholds };
                if (change) {
                    next[key] = { value: 0, color: fallback, ...current, ...change };
                } else {
                    delete next[key];
                }
                patch({ thresholds: next }, done);
            };
            return html`<div>
                <span class="label">${this.#t(key)}</span>
                <div class="row tight">
                    ${this.#number(this.#t(key), current?.value, value => set(value === undefined ? null : { value }))}
                    ${this.#color(`${this.#t(key)} ${this.#t('color')}`, current?.color ?? fallback, (color, done) =>
                        set({ color }, done),
                    )}
                </div>
            </div>`;
        };
        return html`<label
                class="check"
                style="margin-top: 6px"
                ><input
                    type="checkbox"
                    .checked=${!!thresholds}
                    @change=${(e: Event) => {
                        const now = c.oid ? Number(this.#cache.get(c.oid)?.val) : NaN;
                        const base = Number.isFinite(now) ? Math.round(now) : 20;
                        patch({
                            thresholds: (e.target as HTMLInputElement).checked
                                ? {
                                      below: { value: base - 2, color: '#4DA6FF' },
                                      above: { value: base + 2, color: '#FF5030' },
                                  }
                                : undefined,
                        });
                    }}
                />${this.#t('thresholds')}</label
            >
            ${thresholds
                ? html`<div class="pair">${rule('below', '#4DA6FF')} ${rule('above', '#FF5030')}</div>`
                : nothing}`;
    }

    /** Another color for the last seconds of a timer */
    #timerLimit(c: AreaContent, patch: (change: Partial<AreaContent>, done?: boolean) => void): TemplateResult {
        const below = c.thresholds?.below;
        const set = (change: { value?: number; color?: string }, done = true): void =>
            patch({ thresholds: { below: { value: 60, color: '#FF5030', ...below, ...change } } }, done);
        return html`<div
            class="row tight"
            style="margin-top: 6px"
        >
            <label class="check grow"
                ><input
                    type="checkbox"
                    .checked=${!!below}
                    @change=${(e: Event) =>
                        (e.target as HTMLInputElement).checked ? set({}) : patch({ thresholds: undefined })}
                />${this.#t('timerLimit')}</label
            >
            ${below
                ? html`<span style="width: 80px"
                          >${this.#number(this.#t('timerLimit'), below.value, value =>
                              set({ value: value ?? 60 }),
                          )}</span
                      >
                      ${this.#color(
                          `${this.#t('timerLimit')}: ${this.#t('color')}`,
                          below.color ?? '#FF5030',
                          (color, done) => set({ color }, done),
                      )}`
                : nothing}
        </div>`;
    }

    /** Settings of an app with a timer */
    #timerPanel(app: AppEntry): TemplateResult {
        const options = app.timer ?? {};
        const echos = this.#alexa?.devices ?? [];
        const set = (change: Partial<TimerOptions>, done = true): void =>
            this.#patch(x => (x.timer = normalizeTimerOptions({ ...x.timer, ...change })), done);
        const style = options.style ?? 'bar';
        const colors = style === 'bar' || style === 'frame' ? TIMER_COLORS[style] : undefined;
        const endSeconds = options.endSeconds ?? TIMER_END_SECONDS;
        const check = (key: 'always' | 'hold' | 'nextOnly', label: string, inverted = false): TemplateResult =>
            html`<label class="check"
                ><input
                    type="checkbox"
                    .checked=${!!options[key] !== inverted}
                    @change=${(e: Event) => set({ [key]: (e.target as HTMLInputElement).checked !== inverted })}
                />${this.#t(label)}</label
            >`;
        const running = selectTimers(this.#alexa?.timers ?? [], options, Date.now()).length;
        return html`<h3>${this.#t('addTimer')}</h3>
            ${this.#alexa && !echos.length
                ? html`<p class="warning">${this.#t('noAlexa')}</p>`
                : running
                  ? nothing
                  : html`<p class="muted">${this.#t('timerSample')}</p>`}
            <label
                class="field"
                style="display: block; margin-bottom: 6px"
                ><span class="label">${this.#t('timerStyle')}</span>${this.#select(
                    this.#t('timerStyle'),
                    style,
                    (['bar', 'frame', 'rainbow', 'none'] as const).map(key => [key, this.#t(`ts_${key}`)]),
                    // the colors belong to the style
                    key => set({ style: key as TimerStyle, color: undefined, endColor: undefined }),
                )}</label
            >
            ${colors
                ? html`<div class="row tight">
                          <span class="grow">${this.#t('color')}</span>
                          ${this.#color(
                              `${this.#t('timerStyle')}: ${this.#t('color')}`,
                              options.color ?? colors[0],
                              (color, done) => set({ color }, done),
                          )}
                      </div>
                      <div
                          class="row tight"
                          style="margin: 6px 0"
                      >
                          <label class="check grow"
                              ><input
                                  type="checkbox"
                                  .checked=${endSeconds > 0}
                                  @change=${(e: Event) =>
                                      set({ endSeconds: (e.target as HTMLInputElement).checked ? undefined : 0 })}
                              />${this.#t('timerLimit')}</label
                          >
                          ${endSeconds > 0
                              ? html`<span style="width: 80px"
                                        >${this.#number(this.#t('timerLimit'), endSeconds, value =>
                                            set({ endSeconds: value ?? undefined }),
                                        )}</span
                                    >
                                    ${this.#color(
                                        `${this.#t('timerStyle')}, ${this.#t('timerLimit')}: ${this.#t('color')}`,
                                        options.endColor ?? colors[1],
                                        (endColor, done) => set({ endColor }, done),
                                    )}`
                              : nothing}
                      </div>`
                : nothing}
            ${check('always', 'timerOnly', true)} ${check('hold', 'timerHold')} ${check('nextOnly', 'timerTurn', true)}
            <label
                class="field"
                style="display: block; margin-top: 6px"
                ><span class="label">${this.#t('timerEnd')}</span>${this.#select(
                    this.#t('timerEnd'),
                    options.end ?? 'message',
                    (['message', 'sound', 'none'] as const).map(end => [end, this.#t(`te_${end}`)]),
                    end => set({ end: end as TimerEnd }),
                )}</label
            >
            ${echos.length
                ? html`<details>
                      <summary>
                          ${this.#t('echos')}:
                          ${options.devices ? `${options.devices.length} / ${echos.length}` : this.#t('all')}
                      </summary>
                      ${echos.map(
                          echo =>
                              html`<label class="check"
                                  ><input
                                      type="checkbox"
                                      .checked=${!options.devices || options.devices.includes(echo.id)}
                                      @change=${(e: Event) => {
                                          const on = (e.target as HTMLInputElement).checked;
                                          const ids = echos
                                              .map(other => other.id)
                                              .filter(id =>
                                                  id === echo.id
                                                      ? on
                                                      : !options.devices || options.devices.includes(id),
                                              );
                                          set({ devices: ids.length === echos.length ? undefined : ids });
                                      }}
                                  />${echo.name}</label
                              >`,
                      )}
                  </details>`
                : nothing}`;
    }

    #tryOut(oid: string, state: CachedState): TemplateResult {
        const now = Number(state.val) || 0;
        const reach = Math.max(Math.abs(now), 10);
        const value = this.#probe.get(oid) ?? now;
        return html`<label style="display: block; margin-top: 6px"
            ><span class="label">${this.#t('tryOut', `${value} ${state.unit}`)}</span
            ><input
                type="range"
                min=${state.min ?? Math.floor(now - reach)}
                max=${state.max ?? Math.ceil(now + reach)}
                step=${reach > 100 ? 1 : 0.1}
                .value=${String(value)}
                @input=${(e: Event) => {
                    this.#probe.set(oid, Number((e.target as HTMLInputElement).value));
                    this.#draw();
                }}
        /></label>`;
    }

    #appPanel(app: AppEntry): TemplateResult {
        return html`${usesTimer(app.areas) ? this.#timerPanel(app) : nothing}
            <div class="content">
                <span class="label">${this.#t('devices')}</span>
                ${this.#displays.map(
                    d =>
                        html`<label class="check"
                            ><input
                                type="checkbox"
                                .checked=${!app.devices || app.devices.includes(d.name)}
                                @change=${(e: Event) => {
                                    const on = (e.target as HTMLInputElement).checked;
                                    this.#patch(x => {
                                        const names = x.devices ?? this.#displays.map(other => other.name);
                                        x.devices = on ? [...names, d.name] : names.filter(other => other !== d.name);
                                    });
                                }}
                            />${d.name} <span class="muted">${d.model}</span></label
                        >`,
                )}
            </div>
            <details>
                <summary>${this.#t('advanced')}</summary>
                <div
                    class="field"
                    style="margin-top: 8px"
                >
                    <span class="label">${this.#t('duration')}</span>
                    ${this.#number(this.#t('duration'), app.duration, value =>
                        this.#patch(x => (x.duration = Math.min(Math.max(value ?? 0, 0), 3600))),
                    )}
                </div>
                <label class="check"
                    ><input
                        type="checkbox"
                        .checked=${!!app.background}
                        @change=${(e: Event) => {
                            const on = (e.target as HTMLInputElement).checked;
                            this.#patch(x => {
                                if (on) {
                                    x.background = '#101830';
                                } else {
                                    delete x.background;
                                }
                            });
                        }}
                    />${this.#t('background')}
                    ${app.background
                        ? this.#color(this.#t('background'), app.background, (background, done) =>
                              this.#patch(x => (x.background = background), done),
                          )
                        : nothing}</label
                >
            </details>
            <div class="content">
                ${this.#removing
                    ? html`<div class="row">
                          <span class="grow">${this.#t('reallyRemove')}</span>
                          <button
                              @click=${() => {
                                  this.#removing = false;
                                  this.#draw();
                              }}
                          >
                              ${this.#t('cancel')}
                          </button>
                          <button
                              class="danger"
                              @click=${() => {
                                  this.#apps.splice(this.#index, 1);
                                  this.#back();
                                  this.#store();
                              }}
                          >
                              ${this.#t('removeApp')}
                          </button>
                      </div>`
                    : html`<button
                          class="danger"
                          @click=${() => {
                              this.#removing = true;
                              this.#draw();
                          }}
                      >
                          ${this.#t('removeApp')}
                      </button>`}
            </div>`;
    }
}

defineWebComponent('awtrix-app-editor', AwtrixAppEditor);
