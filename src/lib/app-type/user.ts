import type { AppInfo, AwtrixClient, PayloadTiming } from 'awtrix-ng-api';
import type { AppDefinition } from '../adapter-config';
import type { AwtrixDevice } from '../device';
import { normalizeAreas, usesClock } from '../layout/areas';
import type { PageRender } from '../layout/page';
import { AreaPage } from '../layout/page';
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
        private lastPush = 0;
        private unloaded = false;
        /** refreshes run one after another */
        private refreshLock: Promise<unknown> = Promise.resolve();

        /** Interval to transfer the app again (if a lifetime is used) */
        private static readonly KEEP_ALIVE_INTERVAL_MS = 5 * 60 * 1000;
        /** A clock is transferred every minute - it disappears soon if the adapter does not run anymore */
        private static readonly CLOCK_LIFETIME_MS = 150 * 1000;
        /** Transfers start a little earlier: time until the device shows the new page */
        private static readonly LEAD_MS = 100;

        public constructor(apiClient: AwtrixClient, device: AwtrixDevice, definition: AppDefinition) {
            super(apiClient, device, definition.name);

            this.definition = definition;
            this.page = new AreaPage(device, normalizeAreas(definition.areas), definition.background);
            this.showsClock = usesClock(this.page.areas);
            this.minPushInterval = Math.min(Math.max(device.config.ignoreNewValueForAppInTimeRange || 0, 0), 10) * 1000;
        }

        public override getDescription(): string {
            return 'user';
        }

        public override getIconForObjectTree(): string {
            return 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0NDggNTEyIj48IS0tIUZvbnQgQXdlc29tZSBGcmVlIDYuNy4yIGJ5IEBmb250YXdlc29tZSAtIGh0dHBzOi8vZm9udGF3ZXNvbWUuY29tIExpY2Vuc2UgLSBodHRwczovL2ZvbnRhd2Vzb21lLmNvbS9saWNlbnNlL2ZyZWUgQ29weXJpZ2h0IDIwMjUgRm9udGljb25zLCBJbmMuLS0+PHBhdGggZD0iTTIyNCAyNTZBMTI4IDEyOCAwIDEgMCAyMjQgMGExMjggMTI4IDAgMSAwIDAgMjU2em0tNDUuNyA0OEM3OS44IDMwNCAwIDM4My44IDAgNDgyLjNDMCA0OTguNyAxMy4zIDUxMiAyOS43IDUxMmwzODguNiAwYzE2LjQgMCAyOS43LTEzLjMgMjkuNy0yOS43QzQ0OCAzODMuOCAzNjguMiAzMDQgMjY5LjcgMzA0bC05MS40IDB6Ii8+PC9zdmc+';
        }

        /** The app shows the time or date */
        public isClock(): boolean {
            return this.showsClock;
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
            if (this.showsClock) {
                timing.lifetimeMs = UserApp.CLOCK_LIFETIME_MS;
            } else if (this.device.config.removeAppsOnStop) {
                // the app disappears if the adapter is not running anymore (e.g. after a crash)
                timing.lifetimeMs = UserApp.KEEP_ALIVE_INTERVAL_MS + 60 * 1000;
            }
            return timing;
        }

        /** Page with the current values for this device (e.g. as notification) */
        public async renderPage(): Promise<PageRender> {
            const page = new AreaPage(this.device, this.page.areas, this.definition.background);
            await page.binding.init(false);
            this.page.binding.inputs.forEach((value, id) => page.binding.inputs.set(id, value));
            const result = await page.render();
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

            if (result.payload) {
                refreshed = await this.pushApp(
                    { ...result.payload, ...this.getTiming() },
                    'page',
                    result.warnings.join('; ') || null,
                );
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

            if (this.isEnabled && !wasEnabled) {
                await this.refresh();
            }

            const { binding } = this.page;
            if (binding.stateChanged(id, state)) {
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

            if (removeFromDevice && this.device.config.removeAppsOnStop) {
                this.device.log.info(`Deleting app "${this.getName()}" on the device`);
                await this.removeApp('instance stopped');
            }

            await super.unloadAsync(removeFromDevice);
        }
    }
}
