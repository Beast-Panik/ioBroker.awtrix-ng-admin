/**
 * Countdown of running timers (source "timer" of the app editor). The timers come from the adapter alexa2, which writes
 * a list with the end of each timer for every Echo. Shared by the adapter and the editor (no imports of Node APIs).
 */

/** Running timer */
export interface TimerEntry {
    id: string;
    /** time when the timer ends (ms) */
    end: number;
    /** full length in ms */
    duration: number;
    /** name given by voice, e.g. "pizza" */
    label?: string;
    /** object id of the Echo, e.g. alexa2.0.Echo-Devices.<serial number> */
    device: string;
    /** name of the Echo */
    deviceName?: string;
}

/** left: time left, name: name of the timer (or of the Echo), end: time when it ends */
export type TimerText = 'left' | 'name' | 'end';
/** What happens on the clock when a timer has ended */
export type TimerEnd = 'message' | 'sound' | 'none';

/**
 * How the time left is drawn behind the areas - bar: bar across the whole display, frame: frame that gets shorter on
 * both sides, rainbow: the same with a running rainbow, none: not at all
 */
export type TimerStyle = 'bar' | 'frame' | 'rainbow' | 'none';

/** Settings of an app with a timer */
export interface TimerOptions {
    /** the app stays in the loop while no timer is running */
    always?: boolean;
    /** the app stays on the display until the timers have ended */
    hold?: boolean;
    /** default: message */
    end?: TimerEnd;
    /** show the next timer only (else several timers take turns) */
    nextOnly?: boolean;
    /** object ids of the Echos (missing = all) */
    devices?: string[];
    /** default: bar */
    style?: TimerStyle;
    /** color of the bar or frame */
    color?: string;
    /** color for the last seconds */
    endColor?: string;
    /** last seconds with the other color (default 60, 0 = never), at most the last third of the timer */
    endSeconds?: number;
}

/** Several timers take turns after this time */
export const TIMER_TURN_MS = 5000;

/**
 * Checks and cleans the timer settings of an app
 *
 * @param raw - settings from the configuration
 */
export function normalizeTimerOptions(raw: unknown): TimerOptions {
    const t = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const isColor = (value: unknown): value is string => typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value);
    const seconds = typeof t.endSeconds === 'number' && Number.isFinite(t.endSeconds) ? t.endSeconds : undefined;
    return {
        ...(t.always === true ? { always: true } : {}),
        ...(t.hold === true ? { hold: true } : {}),
        ...(t.end === 'sound' || t.end === 'none' ? { end: t.end } : {}),
        ...(t.nextOnly === true ? { nextOnly: true } : {}),
        ...(Array.isArray(t.devices) ? { devices: t.devices.filter(d => typeof d === 'string') } : {}),
        ...(t.style === 'frame' || t.style === 'rainbow' || t.style === 'none' ? { style: t.style } : {}),
        ...(isColor(t.color) ? { color: t.color } : {}),
        ...(isColor(t.endColor) ? { endColor: t.endColor } : {}),
        ...(seconds !== undefined ? { endSeconds: Math.min(Math.max(Math.round(seconds), 0), 86_400) } : {}),
    };
}

/**
 * Timers of the state activeTimerList of an Echo
 *
 * @param value - value of the state: JSON list of { id, triggerTime, label, durationMillis }
 * @param device - object id of the Echo
 * @param deviceName - name of the Echo
 * @param now - current time (length of a timer without durationMillis)
 */
export function parseTimers(value: unknown, device: string, deviceName?: string, now = Date.now()): TimerEntry[] {
    let list: unknown = value;
    if (typeof list === 'string') {
        try {
            list = JSON.parse(list);
        } catch {
            return [];
        }
    }
    const result: TimerEntry[] = [];
    for (const entry of Array.isArray(list) ? list : []) {
        const t = (entry ?? {}) as Record<string, unknown>;
        const end = Number(t.triggerTime);
        if (typeof t.id !== 'string' || !t.id || !Number.isFinite(end) || end <= 0) {
            continue;
        }
        const duration = Number(t.durationMillis);
        const label = typeof t.label === 'string' ? t.label.trim().slice(0, 60) : '';
        result.push({
            id: t.id,
            end,
            duration: duration > 0 ? duration : Math.max(end - now, 1000),
            device,
            ...(label ? { label } : {}),
            ...(deviceName ? { deviceName } : {}),
        });
    }
    return result;
}

/**
 * Running timers an app shows, the next one first
 *
 * @param timers - all known timers
 * @param options - settings of the app
 * @param now - current time
 */
export function selectTimers(timers: readonly TimerEntry[], options: TimerOptions, now: number): TimerEntry[] {
    const seen = new Set<string>();
    return timers
        .filter(t => t.end > now && (!options.devices || options.devices.includes(t.device)))
        .sort((a, b) => a.end - b.end || a.id.localeCompare(b.id))
        .filter(t => !seen.has(t.id) && !!seen.add(t.id));
}

/**
 * Timer to show at the moment: several timers take turns. The turn depends on the time only, so all areas of an app
 * show the same timer.
 *
 * @param timers - running timers (selectTimers)
 * @param options - settings of the app
 * @param now - current time
 */
export function pickTimer(timers: readonly TimerEntry[], options: TimerOptions, now: number): TimerEntry | undefined {
    return timers[options.nextOnly || !timers.length ? 0 : Math.floor(now / TIMER_TURN_MS) % timers.length];
}

/**
 * Time of the next change of the shown timer (another turn, end of a timer)
 *
 * @param timers - running timers (selectTimers)
 * @param options - settings of the app
 * @param now - current time
 */
export function nextTimerChange(timers: readonly TimerEntry[], options: TimerOptions, now: number): number | undefined {
    if (!timers.length) {
        return undefined;
    }
    return Math.min(
        timers[0].end,
        ...(timers.length > 1 && !options.nextOnly ? [(Math.floor(now / TIMER_TURN_MS) + 1) * TIMER_TURN_MS] : []),
        // the app has a short lifetime on the device
        now + 60_000,
    );
}

/**
 * Seconds left. Counted from full second to full second of the clock, so a countdown changes together with a time.
 *
 * @param timer - the timer
 * @param now - current time
 */
export function secondsLeft(timer: Pick<TimerEntry, 'end'>, now: number): number {
    return Math.max(Math.round((timer.end - Math.floor(now / 1000) * 1000) / 1000), 0);
}

/**
 * Time left as text, always with two digits for hours, minutes and seconds: 00:04:05
 *
 * @param seconds - seconds left
 */
export function formatLeft(seconds: number): string {
    return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
        .map(n => String(n).padStart(2, '0'))
        .join(':');
}

/** Timer for previews while no timer is running */
export function sampleTimer(now: number): TimerEntry {
    const duration = 15 * 60_000;
    return { id: 'sample', end: now + duration - 146_000 - (now % 600_000), duration, label: 'Pizza', device: '' };
}
