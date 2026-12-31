/**
 * Running timers of Alexa: reads the lists the adapter alexa2 writes for every Echo (activeTimerList) and keeps them up
 * to date. The states contain the end of each timer, so nothing has to be polled for a countdown.
 */
import type { TimerEntry } from './layout/timer';
import { parseTimers } from './layout/timer';

const PATTERN = 'alexa2.*.Echo-Devices.*.Timer.activeTimerList';
const STATE_ID = /^(alexa2\.\d+\.Echo-Devices\.[^.]+)\.Timer\.activeTimerList$/;

/** Echo with a list of timers */
export interface TimerDevice {
    /** object id of the Echo */
    id: string;
    name: string;
}

export class AlexaTimers {
    private readonly adapter: ioBroker.Adapter;
    private readonly lists = new Map<string, TimerEntry[]>();
    private readonly names = new Map<string, string>();

    public constructor(adapter: ioBroker.Adapter) {
        this.adapter = adapter;
    }

    /** Subscribes and reads the timers of all Echos - also of those which are added later */
    public async start(): Promise<void> {
        await this.adapter.subscribeForeignStatesAsync(PATTERN);
        await this.read();
    }

    /** Reads the lists and names of all Echos */
    public async read(): Promise<void> {
        const states = await this.adapter.getForeignStatesAsync(PATTERN);
        const ids = Object.keys(states ?? {}).filter(id => STATE_ID.test(id));

        this.lists.clear();
        await Promise.all(
            ids.map(async id => {
                const device = STATE_ID.exec(id)![1];
                await this.readName(device);
                this.lists.set(device, parseTimers(states[id]?.val, device, this.names.get(device)));
            }),
        );
    }

    private async readName(device: string): Promise<void> {
        const name = (await this.adapter.getForeignObjectAsync(device))?.common?.name;
        const text =
            name && typeof name === 'object'
                ? (name[this.adapter.language as ioBroker.Languages] ?? name.en ?? Object.values(name)[0])
                : name;
        this.names.set(device, text || device.split('.').pop()!);
    }

    /** The state is a list of timers */
    public isSource(id: string): boolean {
        return STATE_ID.test(id);
    }

    /**
     * New list of an Echo
     *
     * @param id - id of the state
     * @param state - new state
     */
    public async stateChanged(id: string, state: ioBroker.State | null | undefined): Promise<void> {
        const device = STATE_ID.exec(id)?.[1];
        if (!device) {
            return;
        }
        this.lists.set(device, parseTimers(state?.val, device, this.names.get(device)));
        if (!this.names.has(device)) {
            await this.readName(device);
            this.lists.get(device)?.forEach(timer => (timer.deviceName = this.names.get(device)));
        }
    }

    /** All known timers, also those which have just ended */
    public list(): TimerEntry[] {
        return [...this.lists.values()].flat();
    }

    /** All Echos, sorted by name */
    public devices(): TimerDevice[] {
        return [...this.lists.keys()]
            .map(id => ({ id, name: this.names.get(id) ?? id }))
            .sort((a, b) => a.name.localeCompare(b.name));
    }
}
