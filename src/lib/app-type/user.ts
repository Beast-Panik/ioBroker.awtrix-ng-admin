import type { AppInfo, AwtrixClient, PayloadTiming } from 'awtrix-ng-api';
import type { AppDefinition } from '../adapter-config';
import type { AwtrixDevice } from '../device';
import { normalizeAreas, usesClock } from '../layout/areas';
import type { PageRender } from '../layout/page';
import { AreaPage } from '../layout/page';
import type { TimerEntry } from '../layout/timer';
import { selectTimers } from '../layout/timer';
import { AppType as AbstractAppType } from './abstract';

// eslint-disable-next-line @typescript-eslint/no-namespace
export namespace AppType {
    /** App of the instance configuration: a page with areas, transferred to the device by this adapter */
    export class UserApp extends AbstractAppType.AbstractApp {
        private readonly definition: AppDefinition;
        private readonly page: AreaPage;
        private readonly showsClock: boolean;
        private readonly minPushInterval: number;

        private pageTimeout: ioBroker.Timeout | undefined;
        private valueTimeout: ioBroker.Timeout | undefined;
        /** next end of a timer */
        private timerEnd: { end: number; timeout: ioBroker.Timeout | undefined } | undefined;
        /** running timers when the app was transferred the last time */
        private timers: TimerEntry[] = [];
        /** the app has been brought to the display for these timers */
        private readonly held = new Set<string>();
        private lastPush = 0;
        private unloaded = false;
        /** refreshes run one after another */
        private refreshLock: Promise<unknown> = Promise.resolve();

        /** Interval to transfer the app again (if a lifetime is used) */
        private static readonly KEEP_ALIVE_INTERVAL_MS = 5 * 60 * 1000;
        /** A clock is transferred every minute - it disappears soon if the adapter does not run anymore */
        private static readonly CLOCK_LIFETIME_MS = 150 * 1000;
        /**
         * Duration of an app that stays on the display. The device counts from the moment the app appeared, so the time
         * left would be over too early.
         */
        private static readonly HOLD_MS = 24 * 60 * 60 * 1000;
        /** Transfers start a little earlier: time until the device shows the new page */
        private static readonly LEAD_MS = 100;

        public constructor(apiClient: AwtrixClient, device: AwtrixDevice, definition: AppDefinition) {
            super(apiClient, device, definition.name);

            this.definition = definition;
            this.page = new AreaPage(device, normalizeAreas(definition.areas), definition.background, definition.timer);
            this.showsClock = usesClock(this.page.areas);
            this.minPushInterval = Math.min(Math.max(device.config.ignoreNewValueForAppInTimeRange || 0, 0), 10) * 1000;
        }

        public override getDescription(): string {
            return 'user';
        }

        public override getIconForObjectTree(): string {
            return 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0NDggNTEyIj48IS0tIUZvbnQgQXdlc29tZSBGcmVlIDYuNy4yIGJ5IEBmb250YXdlc29tZSAtIGh0dHBzOi8vZm9udGF3ZXNvbWUuY29tIExpY2Vuc2UgLSBodHRwczovL2ZvbnRhd2Vzb21lLmNvbS9saWNlbnNlL2ZyZWUgQ29weXJpZ2h0IDIwMjUgRm9udGljb25zLCBJbmMuLS0+PHBhdGggZD0iTTIyNCAyNTZBMTI4IDEyOCAwIDEgMCAyMjQgMGExMjggMTI4IDAgMSAwIDAgMjU2em0tNDUuNyA0OEM3OS44IDMwNCAwIDM4My44IDAgNDgyLjNDMCA0OTguNyAxMy4zIDUxMiAyOS43IDUxMmwzODguNiAwYzE2LjQgMCAyOS43LTEzLjMgMjkuNy0yOS43QzQ0OCAzODMuOCAzNjguMiAzMDQgMjY5LjcgMzA0bC05MS40IDB6Ii8+PC9zdmc+';
        }

        /** The app shows the time or date all the time */
        public isClock(): boolean {
            return this.showsClock && (!this.page.timer || !!this.page.timer.always);
        }

        /** Prefix of the states written by scripts (shared by all devices, below the instance) */
        private getInputPrefix(): string {
            return `${this.device.adapter.namespace}.apps.${this.getNameClean()}.`;
        }

        public override async init(appInfo?: AppInfo): Promise<void> {
            await this.page.binding.init();

            for (const id of this.page.inputIds()) {
                const state = await this.device.getForeignStateAsync(`${this.getInputPrefix()}${id}`);
                this.page.binding.inputs.set(id, state?.val ?? undefined);
            }

            await super.init(appInfo);
        }

        private getTiming(): PayloadTiming {
            const timing: PayloadTiming = {};
            if (this.definition.duration > 0) {
                timing.durationMs = this.definition.duration * 1000;
            }
            if (this.timers.length && this.page.timer?.hold) {
                // removed (or transferred without this duration) when the last timer has ended
                timing.durationMs = UserApp.HOLD_MS;
            }
            if (this.showsClock || this.timers.length) {
                timing.lifetimeMs = UserApp.CLOCK_LIFETIME_MS;
            } else if (this.device.config.removeAppsOnStop) {
                // the app disappears if the adapter is not running anymore (e.g. after a crash)
                timing.lifetimeMs = UserApp.KEEP_ALIVE_INTERVAL_MS + 60 * 1000;
            }
            return timing;
        }

        /** Page with the current values for this device (e.g. as notification) */
        public async renderPage(): Promise<PageRender> {
            const page = new AreaPage(this.device, this.page.areas, this.definition.background, this.definition.timer);
            await page.binding.init(false);
            this.page.binding.inputs.forEach((value, id) => page.binding.inputs.set(id, value));
            const result = await page.render(Date.now(), false, true);
            if (result.payload && this.definition.duration > 0) {
                result.payload = { ...result.payload, durationMs: this.definition.duration * 1000 };
            }
            return result;
        }

        public override refresh(): Promise<boolean> {
            const result = this.refreshLock.then(() => this.transfer());
            this.refreshLock = result.catch(() => undefined);
            return result;
        }

        private async transfer(): Promise<boolean> {
            if (this.unloaded || !(await super.refresh())) {
                return false;
            }
            this.clearTimeouts();
            this.lastPush = Date.now();

            let refreshed = false;
            const result = await this.page.render(Date.now() + UserApp.LEAD_MS);
            if (this.unloaded) {
                return false;
            }
            this.timers = result.timers ?? [];
            if (!this.timers.length) {
                this.held.clear();
            }
            this.scheduleTimerEnd();

            // an app that comes and goes would be switched on by its transfer
            const comesAndGoes = !!this.page.timer && !this.page.timer.always;
            if (result.payload && !(comesAndGoes && !this.isEnabled)) {
                const isNew = !this.isPresent;
                refreshed = await this.pushApp(
                    { ...result.payload, ...this.getTiming() },
                    'page',
                    result.warnings.join('; ') || null,
                );
                if (!refreshed && this.page.timer?.style === 'rainbow') {
                    this.device.forgetRainbow();
                }
                if (refreshed && this.page.timer) {
                    await this.showTimer(comesAndGoes && isNew);
                }
            } else if (result.payload || result.idle) {
                if (this.isPresent) {
                    await this.removeApp(result.error ?? 'switched off');
                }
                await this.setAppStatus(this.isPresent, null);
            } else {
                this.device.log.debug(`App "${this.getName()}" is not shown: ${result.error}`);
                if (this.isPresent) {
                    await this.removeApp(result.error ?? 'page');
                }
                await this.setAppStatus(false, result.error ?? null);
            }

            this.schedule(result);

            return refreshed;
        }

        /**
         * Puts an app that has just appeared at its place and brings it to the display (setting "hold") - once for each
         * timer, so the buttons of the clock still work
         *
         * @param isNew - the app was not on the device before
         */
        private async showTimer(isNew: boolean): Promise<void> {
            if (isNew) {
                await this.device.refreshAppOrder();
            }
            const added = this.timers.filter(t => !this.held.has(t.id));
            if (added.length && this.page.timer?.hold && this.isEnabled) {
                added.forEach(t => this.held.add(t.id));
                try {
                    await this.apiClient.apps.switchTo(this.getName());
                } catch (error) {
                    this.device.log.warn(`Unable to show app "${this.getName()}": ${error}`);
                }
            }
        }

        /** Tells the end of the next timer on the clock - a cancelled timer is not in the list anymore */
        private scheduleTimerEnd(): void {
            const { timer } = this.page;
            const now = Date.now();
            if (this.timerEnd && this.timerEnd.end <= now) {
                // about to be told
                return;
            }
            this.device.clearTimeout(this.timerEnd?.timeout);
            this.timerEnd = undefined;

            const mode = timer?.end ?? 'message';
            if (!timer || mode === 'none' || !this.isEnabled || this.unloaded) {
                return;
            }
            // not this.timers: the page is rendered a little earlier and does not contain a timer that is about to end
            const { alexaTimers } = this.device.adapter;
            const [next] = selectTimers(alexaTimers.list(), timer, now);
            if (!next) {
                return;
            }
            const timeout = this.device.setTimeout(async () => {
                this.timerEnd = undefined;
                const known = alexaTimers.list().some(t => t.id === next.id && t.end === next.end);
                if (known && this.isEnabled && !this.unloaded) {
                    await this.device.notifyTimerEnd(next, mode === 'sound');
                }
                this.scheduleTimerEnd();
            }, next.end - now);
            this.timerEnd = { end: next.end, timeout };
        }

        /** The running timers of the app are not those of the last transfer */
        private timersChanged(): boolean {
            const { timer } = this.page;
            const key = (timers: TimerEntry[]): string => timers.map(t => `${t.id}@${t.end}`).join();
            return (
                !!timer &&
                key(selectTimers(this.device.adapter.alexaTimers.list(), timer, Date.now())) !== key(this.timers)
            );
        }

        /**
         * An app without a running timer is not on the device
         *
         * @param enabled - new state
         */
        protected override async setEnabledOnDevice(enabled: boolean): Promise<unknown> {
            if (this.page.timer && !this.page.timer.always && !this.isPresent) {
                return undefined;
            }
            return super.setEnabledOnDevice(enabled);
        }

        /**
         * Next transfer: change of a content, next minute of a clock, new history data or before the lifetime ends
         *
         * @param page - page which has been transferred
         */
        private schedule(page: PageRender): void {
            if (this.unloaded || !page.payload) {
                return;
            }
            const now = Date.now();
            const times: number[] = [];

            // apps which are switched off do not have to change
            if (page.next !== undefined && (this.isEnabled || this.showsClock)) {
                // a few ms later, a timer may fire early
                const next = page.next - UserApp.LEAD_MS + 5;
                times.push(this.isEnabled ? next : Math.max(next, now + 60_000));
            }
            if (page.usesHistory) {
                times.push(now + (this.device.config.historyAppsRefreshInterval || 300) * 1000);
            }
            if (this.device.config.removeAppsOnStop) {
                times.push(now + UserApp.KEEP_ALIVE_INTERVAL_MS);
            }
            if (times.length) {
                this.pageTimeout = this.device.setTimeout(
                    async () => {
                        this.pageTimeout = undefined;
                        // the apps are transferred again as soon as the device is back
                        if (this.device.isApiConnected()) {
                            await this.refresh();
                        }
                    },
                    Math.max(Math.min(...times) - now, 50),
                );
            }
        }

        /** Transfers the app after a value has changed - at most once within ignoreNewValueForAppInTimeRange */
        private scheduleValueChange(): void {
            if (!this.valueTimeout && !this.unloaded) {
                this.valueTimeout = this.device.setTimeout(
                    async () => {
                        this.valueTimeout = undefined;
                        if (this.device.isApiConnected()) {
                            await this.refresh();
                        }
                    },
                    Math.max(100, this.lastPush + this.minPushInterval - Date.now()),
                );
            }
        }

        private clearTimeouts(): void {
            this.device.clearTimeout(this.pageTimeout);
            this.device.clearTimeout(this.valueTimeout);
            this.pageTimeout = undefined;
            this.valueTimeout = undefined;
        }

        protected override async stateChanged(id: string, state: ioBroker.State | null | undefined): Promise<void> {
            const wasEnabled = this.isEnabled;
            await super.stateChanged(id, state);

            if (this.isEnabled !== wasEnabled && (this.isEnabled || this.page.timer)) {
                await this.refresh();
            }

            if (this.device.adapter.alexaTimers.isSource(id) && this.timersChanged()) {
                this.scheduleValueChange();
            }

            const { binding } = this.page;
            if (this.page.stateChanged(id, state)) {
                this.scheduleValueChange();
            }

            const prefix = this.getInputPrefix();
            if (state && id.startsWith(prefix)) {
                const input = id.substring(prefix.length);
                if (this.page.inputIds().includes(input) && binding.inputs.get(input) !== state.val) {
                    binding.inputs.set(input, state.val);
                    this.scheduleValueChange();
                }
            }
        }

        protected override async objectChanged(id: string, obj: ioBroker.Object | null | undefined): Promise<void> {
            await super.objectChanged(id, obj);

            if (this.page.binding.objectChanged(id, obj)) {
                this.scheduleValueChange();
            }
        }

        public override async unloadAsync(removeFromDevice: boolean): Promise<void> {
            this.unloaded = true;
            this.clearTimeouts();
            this.device.clearTimeout(this.timerEnd?.timeout);

            // an app that comes and goes would not be removed anymore when its timer has ended
            const comesAndGoes = !!this.page.timer && !this.page.timer.always;
            if (removeFromDevice && (comesAndGoes ? this.isPresent : this.device.config.removeAppsOnStop)) {
                this.device.log.info(`Deleting app "${this.getName()}" on the device`);
                await this.removeApp('instance stopped');
            }

            await super.unloadAsync(removeFromDevice);
        }
    }
}
