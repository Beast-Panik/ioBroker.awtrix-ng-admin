/**
 * The page of an app on one device: reads the values of its areas and builds the payload for the device. Used by the
 * apps and by the preview of the app editor ("show on clock").
 */
import type { AppPayload } from 'awtrix-ng-api';
import type { AwtrixDevice } from '../device';
import type { Area, AreaState } from './areas';
import { contentElement, isOutdated, resolvePage, usesTimer, visibleAreas } from './areas';
import { LayoutBinding, formatNumber, historyCharts } from './bindings';
import type { AppLayout, Box } from './model';
import { LAYOUT_VERSION, parseSizeKey } from './model';
import { pickVariant, renderLayout } from './render';
import type { TimerEntry, TimerOptions } from './timer';
import { nextTimerChange, normalizeTimerOptions, pickTimer, sampleTimer, selectTimers } from './timer';
import { timerElements } from './timer-style';

export interface PageRender {
    payload?: AppPayload;
    /** the app cannot be shown on this device (e.g. no areas for the size of its display) */
    error?: string;
    /** the app has nothing to show at the moment (no timer is running) - this is not an error */
    idle?: boolean;
    warnings: string[];
    /** time of the next change of a content */
    next?: number;
    usesHistory: boolean;
    /** running timers of the app, the next one first */
    timers?: TimerEntry[];
}

export class AreaPage {
    private readonly device: AwtrixDevice;
    public readonly areas: Area[];
    private readonly background: string | undefined;
    public readonly binding: LayoutBinding;
    private readonly states = new Map<string, AreaState>();
    /** settings of the timer (undefined: the app has no timer) */
    public readonly timer: TimerOptions | undefined;

    public constructor(device: AwtrixDevice, areas: Area[], background?: string, timer?: unknown) {
        this.device = device;
        this.areas = areas;
        this.timer = usesTimer(areas) ? normalizeTimerOptions(timer) : undefined;
        this.background = background && /^#[0-9A-Fa-f]{6}$/.test(background) ? background : undefined;

        // all contents of all areas: the states to subscribe and the charts to read
        const elements = areas.flatMap(area => {
            const widths = Object.values(area.places).map(place => place.box[2]);
            const box: Box = [0, 0, Math.max(1, ...widths), 1];
            return area.contents.map(content => contentElement(content, box));
        });
        this.binding = new LayoutBinding(device, { version: LAYOUT_VERSION, variants: { all: { elements } } });
    }

    /** Ids of the contents written by scripts */
    public inputIds(): string[] {
        return this.areas.flatMap(a => a.contents.filter(c => c.source === 'input').map(c => c.id));
    }

    /**
     * New value of a state
     *
     * @param id - state id
     * @param state - new state
     * @returns the page has to be transferred again (other value, or the first one after an outdated value)
     */
    public stateChanged(id: string, state: ioBroker.State | null | undefined): boolean {
        const now = Date.now();
        const outdated = (): boolean =>
            this.areas.some(a => a.contents.some(c => c.oid === id && isOutdated(c, this.binding.getState(id), now)));
        const before = outdated();
        return this.binding.stateChanged(id, state) || before !== outdated();
    }

    /**
     * Payload with the current contents and values
     *
     * @param now - current time
     * @param sample - show a sample timer if no timer is running (preview)
     * @param once - the page is not transferred again (preview, notification)
     */
    public async render(now = Date.now(), sample = false, once = sample): Promise<PageRender> {
        const display = this.device.getDisplayInfo();
        if (!display) {
            return { error: 'size of the display is unknown', warnings: [], usesHistory: false };
        }

        let timers: TimerEntry[] | undefined;
        if (this.timer) {
            timers = selectTimers(this.device.adapter.alexaTimers.list(), this.timer, now);
            if (!timers.length && sample) {
                timers = [sampleTimer(now)];
            }
            if (!timers.length && !this.timer.always) {
                return { error: 'no timer is running', idle: true, warnings: [], usesHistory: false, timers };
            }
        }

        // same size as the display or a smaller one, centered
        const layout: AppLayout = { version: LAYOUT_VERSION, variants: {} };
        for (const size of new Set(this.areas.flatMap(area => Object.keys(area.places)))) {
            if (visibleAreas(this.areas, size).length) {
                layout.variants[size] = { elements: [], ...(this.background ? { background: this.background } : {}) };
            }
        }
        const picked = pickVariant(layout, display);
        if (!picked) {
            return {
                error: `The app has no content for ${display.width}x${display.height} pixels`,
                warnings: [],
                usesHistory: false,
            };
        }

        const charts = historyCharts(this.binding.layout.variants.all.elements);
        await this.binding.refreshHistory(charts);

        const timer = timers && this.timer && pickTimer(timers, this.timer, now);
        const page = resolvePage(this.areas, this.states, {
            size: picked.key,
            regions: display.layouts,
            ctx: {
                ...this.binding.context(undefined, (value, decimals) => formatNumber(this.device, value, decimals)),
                timer,
            },
            now,
            lang: this.device.adapter.language ?? 'en',
            once,
        });
        let nextChange = timers && this.timer && nextTimerChange(timers, this.timer, now);
        if (timer && this.timer) {
            const size = parseSizeKey(picked.key)!;
            let options = this.timer;
            if (options.style === 'rainbow' && display.layouts && !(await this.device.ensureRainbow(size))) {
                options = { ...options, style: 'frame' };
                page.warnings.push('the rainbow could not be stored on the device');
            }
            const behind = timerElements(timer, options, { ...size, regions: display.layouts }, now, this.background);
            if (behind.length) {
                page.elements.unshift(...behind);
                nextChange = Math.min(nextChange ?? Infinity, (Math.floor(now / 1000) + 1) * 1000);
            }
        }
        const { payload, warnings } = renderLayout(picked, page.elements, display);

        return {
            payload: page.wait ? { ...payload, repeat: 1 } : payload,
            warnings: [...this.binding.errors(), ...page.warnings, ...warnings],
            next: nextChange === undefined ? page.next : Math.min(page.next ?? nextChange, nextChange),
            usesHistory: charts.length > 0,
            timers,
        };
    }
}
