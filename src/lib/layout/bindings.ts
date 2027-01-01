/**
 * Data sources of a layout on one device: states of the elements (subscribed), history data of chart elements and
 * the input values of expert apps. Provides the value context for resolveElement().
 */
import type { AwtrixDevice } from '../device';
import type { AppLayout, ChartElement, LayoutElement } from './model';
import type { AppValues, StateInfo, ValueContext } from './resolve';

/**
 * Number with the number format of the instance
 *
 * @param device - device (configuration and formatValue of the adapter)
 * @param value - number
 * @param decimals - decimals (undefined: as delivered, at most 3)
 */
export function formatNumber(device: AwtrixDevice, value: number, decimals: number | undefined): string {
    let count = decimals;
    if (count === undefined) {
        const fraction = String(value).split('.')[1] ?? '';
        count = /^\d+$/.test(fraction) ? Math.min(fraction.length, 3) : 0;
    }
    const numFormat = device.config.numberFormat;

    if (numFormat === '.,' || numFormat === ',.') {
        return device.formatValue(value, count, numFormat);
    }
    if (numFormat === '.') {
        return value.toFixed(count);
    }
    if (numFormat === ',') {
        return value.toFixed(count).replace('.', ',');
    }
    return device.formatValue(value, count);
}

/** Query of history data (shared by history apps and chart elements of layouts) */
export interface HistoryQuery {
    instance: string;
    oid: string;
    mode: 'last' | 'aggregate';
    aggregation?: 'average' | 'min' | 'max' | 'count' | 'none';
    /** seconds */
    step?: number;
    /** number of values */
    limit: number;
}

/**
 * Reads the newest numeric values of a state from a history instance (history, sql, influxdb)
 *
 * @param device - device (sendTo of the adapter)
 * @param query - instance, state and options
 */
export async function readHistory(device: AwtrixDevice, query: HistoryQuery): Promise<number[]> {
    const options: Record<string, unknown> = {
        start: 1,
        end: Date.now(),
        limit: query.limit,
        returnNewestEntries: true,
        ignoreNull: 0,
        removeBorderValues: true,
        ack: true,
    };
    if (query.mode === 'aggregate') {
        options.aggregate = query.aggregation ?? 'average';
        options.step = query.step ? query.step * 1_000 : 3_600_000;
    } else {
        options.aggregate = 'none';
    }

    const answer = await device.sendToAsync(
        query.instance,
        'getHistory',
        { id: query.oid, options },
        { timeout: 30_000 },
    );
    const result = (answer as { result?: Array<ioBroker.State>; error?: string } | undefined)?.result;

    return (Array.isArray(result) ? result : [])
        .filter(state => typeof state?.val === 'number' && state.ack)
        .map(state => state.val as number)
        .slice(query.limit * -1);
}

/**
 * Checks that a history instance runs and logs the state (else: reason)
 *
 * @param device - device (adapter functions)
 * @param instance - e.g. history.0
 * @param oid - logged state
 */
export async function checkHistorySource(device: AwtrixDevice, instance: string, oid: string): Promise<string | null> {
    if (!instance || !oid) {
        return 'no history instance or state selected';
    }
    const instanceObj = await device.getForeignObjectAsync(`system.adapter.${instance}`);
    if (!instanceObj?.common?.getHistory) {
        return `${instance} is no history instance`;
    }
    const alive = await device.getForeignStateAsync(`system.adapter.${instance}.alive`);
    if (!alive?.val) {
        return `${instance} is not running`;
    }
    const obj = await device.getForeignObjectAsync(oid);
    if (!obj || !Object.prototype.hasOwnProperty.call(obj.common?.custom ?? {}, instance)) {
        return `${oid} is not logged by ${instance}`;
    }
    return null;
}

/**
 * States an element reads (text: all {n} states, others: oid of the value / threshold - not the logged state of a
 * history chart)
 *
 * @param element - element of the layout
 */
export function elementStateIds(element: LayoutElement): string[] {
    switch (element.type) {
        case 'text':
            return element.source === 'state' ? (element.oids ?? []) : [];
        case 'icon':
        case 'progress':
            return element.oid && element.source !== 'app' && element.source !== 'input' ? [element.oid] : [];
        case 'chart':
            return element.source === 'state' && element.oid ? [element.oid] : [];
        default:
            return [];
    }
}

/** Chart elements with history data */
export function historyCharts(elements: LayoutElement[]): ChartElement[] {
    return elements.filter(
        (e): e is ChartElement => e.type === 'chart' && e.source === 'history' && !!e.oid && !!e.historyInstance,
    );
}

export class LayoutBinding {
    private readonly device: AwtrixDevice;
    public readonly layout: AppLayout;
    private readonly states = new Map<string, StateInfo>();
    private readonly history = new Map<string, number[]>();
    private historyReadAt = 0;
    /** Problems of the data sources (for lastError) */
    private readonly sourceErrors = new Map<string, string>();
    /** values of the input states of an expert app (element id -> value) */
    public readonly inputs = new Map<string, unknown>();

    public constructor(device: AwtrixDevice, layout: AppLayout) {
        this.device = device;
        this.layout = layout;
    }

    /** All states of all variants */
    public stateIds(): string[] {
        const ids = new Set<string>();
        for (const variant of Object.values(this.layout.variants)) {
            for (const element of variant.elements) {
                elementStateIds(element).forEach(id => ids.add(id));
            }
        }
        return [...ids];
    }

    /**
     * Reads the current values and units of the states and subscribes to them
     *
     * @param subscribe - subscribe to changes (false: one-time preview)
     */
    public async init(subscribe = true): Promise<void> {
        for (const oid of this.stateIds()) {
            try {
                const obj = await this.device.getForeignObjectAsync(oid);
                if (!obj || obj.type !== 'state') {
                    this.sourceErrors.set(oid, `state ${oid} does not exist`);
                    continue;
                }
                const state = await this.device.getForeignStateAsync(oid);
                this.states.set(oid, { val: state?.val ?? undefined, unit: obj.common?.unit, ts: state?.ts });
                this.sourceErrors.delete(oid);
                if (subscribe) {
                    await this.device.subscribeForeignStatesAsync(oid);
                    await this.device.subscribeForeignObjectsAsync(oid);
                }
            } catch (error) {
                this.sourceErrors.set(oid, `state ${oid}: ${error instanceof Error ? error.message : String(error)}`);
            }
        }
    }

    /**
     * Current value of a state
     *
     * @param id - state id
     */
    public getState(id: string): StateInfo | undefined {
        return this.states.get(id);
    }

    /** The state is used by the layout */
    public usesState(id: string): boolean {
        return this.states.has(id) || this.sourceErrors.has(id);
    }

    /**
     * New value of a state (acknowledged or not - like a visualization)
     *
     * @param id - state id
     * @param state - new state
     * @returns the shown value changed
     */
    public stateChanged(id: string, state: ioBroker.State | null | undefined): boolean {
        const info = this.states.get(id);
        if (!info) {
            return false;
        }
        const val = state?.val ?? undefined;
        info.ts = state?.ts;
        if (info.val === val) {
            return false;
        }
        info.val = val;
        return true;
    }

    /**
     * Changed object of a state (unit)
     *
     * @param id - state id
     * @param obj - new object (null: deleted)
     * @returns the shown unit changed
     */
    public objectChanged(id: string, obj: ioBroker.Object | null | undefined): boolean {
        const info = this.states.get(id);
        if (!info) {
            return false;
        }
        const unit = obj?.common?.unit;
        if (info.unit === unit) {
            return false;
        }
        info.unit = unit;
        return true;
    }

    /**
     * Reads the history data of the chart elements (at most once per refresh interval)
     *
     * @param charts - chart elements of the shown variant
     * @param force - read even if the data is newer than the interval
     */
    public async refreshHistory(charts: ChartElement[], force = false): Promise<void> {
        const interval = (this.device.config.historyAppsRefreshInterval || 300) * 1000;
        if (!charts.length || (!force && Date.now() - this.historyReadAt < interval - 5_000)) {
            return;
        }
        this.historyReadAt = Date.now();

        for (const chart of charts) {
            const key = `history:${chart.id}`;
            try {
                const problem = await checkHistorySource(this.device, chart.historyInstance ?? '', chart.oid ?? '');
                if (problem) {
                    this.sourceErrors.set(key, `chart "${chart.id}": ${problem}`);
                    continue;
                }
                const values = await readHistory(this.device, {
                    instance: chart.historyInstance!,
                    oid: chart.oid!,
                    mode: chart.mode ?? 'last',
                    aggregation: chart.aggregation,
                    step: chart.step,
                    limit: Math.min(chart.count ?? chart.box[2], 128),
                });
                this.history.set(chart.id, values);
                this.sourceErrors.delete(key);
            } catch (error) {
                this.sourceErrors.set(
                    key,
                    `chart "${chart.id}": ${error instanceof Error ? error.message : String(error)}`,
                );
            }
        }
    }

    /** Problems of the data sources */
    public errors(): string[] {
        return [...this.sourceErrors.values()];
    }

    /**
     * Value context for resolveElement()
     *
     * @param app - values of the app type (source app)
     * @param formatNumber - number format of the instance
     */
    public context(app: AppValues | undefined, formatNumber: ValueContext['formatNumber']): ValueContext {
        return {
            state: oid => this.states.get(oid),
            input: id => this.inputs.get(id),
            history: id => this.history.get(id),
            app,
            formatNumber,
        };
    }
}
