import type { AppInfo, AppPayload, AwtrixClient, ClassicAppPayload, PayloadTiming } from 'awtrix-ng-api';
import type { AwtrixDevice } from '../device';
import type { DefaultApp } from '../adapter-config';
import { LayoutBinding, formatNumber, historyCharts } from '../layout/bindings';
import { hasLayout, normalizeLayout } from '../layout/model';
import { pickVariant, renderLayout } from '../layout/render';
import type { AppValues } from '../layout/resolve';
import { resolveElement } from '../layout/resolve';
import { AppType as AbstractAppType } from './abstract';

// eslint-disable-next-line @typescript-eslint/no-namespace
export namespace AppType {
    /** Result of rendering the layout of an app for one device */
    export interface LayoutRender {
        payload?: AppPayload;
        /** the layout cannot be shown on this device (e.g. no variant for the display size) */
        error?: string;
        /** parts of the layout the device cannot show, problems of the data sources */
        warnings: string[];
        /** the shown variant reads history data */
        usesHistory: boolean;
    }

    export abstract class UserApp extends AbstractAppType.AbstractApp {
        private definition: DefaultApp;

        protected ignoreNewValueForAppInTimeRange: number;
        private keepAliveTimeout: ioBroker.Timeout | undefined;

        /** data sources of the layout (undefined: classic display) */
        protected layoutBinding: LayoutBinding | undefined;
        private layoutRefreshTimeout: ioBroker.Timeout | undefined;
        private historyTimeout: ioBroker.Timeout | undefined;
        private lastLayoutPush: number;

        /** Interval to transfer the app again (if a lifetime is used) */
        private static readonly KEEP_ALIVE_INTERVAL_MS = 5 * 60 * 1000;

        public constructor(apiClient: AwtrixClient, device: AwtrixDevice, definition: DefaultApp) {
            super(apiClient, device, definition.name);

            this.definition = definition;
            this.ignoreNewValueForAppInTimeRange = Math.min(device.config.ignoreNewValueForAppInTimeRange, 10);
            this.keepAliveTimeout = undefined;

            const layout = normalizeLayout(definition.layout);
            this.layoutBinding = hasLayout(layout) ? new LayoutBinding(device, layout) : undefined;
            this.layoutRefreshTimeout = undefined;
            this.historyTimeout = undefined;
            this.lastLayoutPush = 0;
        }

        /** The app is shown with a layout of the layout editor */
        public hasLayout(): boolean {
            return !!this.layoutBinding;
        }

        public override async init(appInfo?: AppInfo): Promise<void> {
            if (this.layoutBinding) {
                await this.layoutBinding.init();
            }

            await super.init(appInfo);
        }

        /**
         * Apps get a lifetime if they should be removed when the instance is stopped. So they
         * disappear from the device if the adapter is not running anymore (e.g. after a crash).
         */
        protected useLifetime(): boolean {
            return !!this.device.config.removeAppsOnStop;
        }

        /**
         * Lifetime options for the app payload (just if lifetime is used)
         */
        protected getLifetimeOptions(): Pick<ClassicAppPayload, 'lifetimeMs'> {
            if (this.useLifetime()) {
                return { lifetimeMs: UserApp.KEEP_ALIVE_INTERVAL_MS + 60 * 1000 }; // interval + buffer
            }

            return {};
        }

        /**
         * Transfers the app again before the lifetime ends (even if the value did not change)
         */
        protected scheduleKeepAlive(): void {
            if (!this.useLifetime()) {
                return;
            }

            this.clearKeepAlive();
            this.keepAliveTimeout = this.device.setTimeout(async () => {
                this.keepAliveTimeout = undefined;

                if (this.device.isApiConnected()) {
                    this.device.log.debug(`[keepAlive] Transferring app "${this.getName()}" again`);
                    await this.refresh();
                } else {
                    this.scheduleKeepAlive();
                }
            }, UserApp.KEEP_ALIVE_INTERVAL_MS);
        }

        private clearKeepAlive(): void {
            if (this.keepAliveTimeout) {
                this.device.clearTimeout(this.keepAliveTimeout);
                this.keepAliveTimeout = undefined;
            }
        }

        // -------------------------------------------------------------------------------------------------------------
        // Layout
        // -------------------------------------------------------------------------------------------------------------

        /**
         * Values of the app type for elements with the source "app" (e.g. formatted value of a custom app)
         */
        protected getAppValues(): AppValues | undefined {
            return undefined;
        }

        /**
         * Duration, lifetime and repeat of the layout page
         */
        protected getLayoutTiming(): PayloadTiming {
            return { ...this.getLifetimeOptions() };
        }

        /**
         * The app type refreshes history data itself (history apps) - else the app is refreshed in the interval of
         * the history apps if the layout shows history data
         */
        protected refreshesHistoryItself(): boolean {
            return false;
        }

        /**
         * Values of the app type for the preview of the layout editor
         */
        public currentAppValues(): AppValues | undefined {
            return this.getAppValues();
        }

        /**
         * Payload of the layout with the current values for this device
         */
        public async renderLayout(): Promise<LayoutRender> {
            const binding = this.layoutBinding;
            if (!binding) {
                return { error: 'the app has no layout', warnings: [], usesHistory: false };
            }

            const display = this.device.getDisplayInfo();
            if (!display) {
                return { error: 'size of the display is unknown', warnings: [], usesHistory: false };
            }

            const picked = pickVariant(binding.layout, display);
            if (!picked) {
                return {
                    error: `No layout for ${display.width}x${display.height} pixels (or smaller)`,
                    warnings: [],
                    usesHistory: false,
                };
            }

            const charts = historyCharts(picked.variant.elements);
            await binding.refreshHistory(charts);

            const ctx = binding.context(this.getAppValues(), (value, decimals) =>
                formatNumber(this.device, value, decimals),
            );
            const resolved = picked.variant.elements.map(element => resolveElement(element, ctx));
            const { payload, warnings } = renderLayout(picked, resolved, display);

            return {
                payload: { ...payload, ...this.getLayoutTiming() },
                warnings: [...binding.errors(), ...warnings],
                usesHistory: charts.length > 0,
            };
        }

        /**
         * Transfers the layout to the device - or removes the app if the device cannot show the layout
         */
        protected async refreshLayout(): Promise<boolean> {
            this.clearLayoutRefresh();
            this.lastLayoutPush = Date.now();

            let refreshed = false;
            const result = await this.renderLayout();

            if (result.payload) {
                if (result.warnings.length) {
                    this.device.log.debug(`[refreshLayout] App "${this.getName()}": ${result.warnings.join('; ')}`);
                }

                refreshed = await this.pushApp(result.payload, 'layout', result.warnings.join('; ') || null);
            } else {
                this.device.log.debug(`[refreshLayout] App "${this.getName()}" is not shown: ${result.error}`);

                if (this.isPresent) {
                    await this.removeApp(result.error ?? 'layout');
                }
                await this.setAppStatus(false, result.error ?? null);
            }

            if (refreshed) {
                this.scheduleKeepAlive();
            }

            if (result.usesHistory && !this.refreshesHistoryItself() && !this.historyTimeout) {
                this.historyTimeout = this.device.setTimeout(
                    async () => {
                        this.historyTimeout = undefined;
                        await this.refresh();
                    },
                    (this.device.config.historyAppsRefreshInterval || 300) * 1000,
                );
            }

            return refreshed;
        }

        /**
         * Transfers the layout again after a value has changed - at most once within ignoreNewValueForAppInTimeRange
         */
        protected scheduleLayoutRefresh(): void {
            if (this.layoutRefreshTimeout) {
                return;
            }

            const wait = Math.max(100, this.lastLayoutPush + this.ignoreNewValueForAppInTimeRange * 1000 - Date.now());
            this.layoutRefreshTimeout = this.device.setTimeout(async () => {
                this.layoutRefreshTimeout = undefined;

                if (this.device.isApiConnected()) {
                    await this.refresh();
                }
            }, wait);
        }

        private clearLayoutRefresh(): void {
            if (this.layoutRefreshTimeout) {
                this.device.clearTimeout(this.layoutRefreshTimeout);
                this.layoutRefreshTimeout = undefined;
            }
        }

        protected override async stateChanged(id: string, state: ioBroker.State | null | undefined): Promise<void> {
            await super.stateChanged(id, state);

            if (this.layoutBinding?.stateChanged(id, state)) {
                this.scheduleLayoutRefresh();
            }
        }

        protected override async objectChanged(id: string, obj: ioBroker.Object | null | undefined): Promise<void> {
            await super.objectChanged(id, obj);

            if (this.layoutBinding?.objectChanged(id, obj)) {
                this.scheduleLayoutRefresh();
            }
        }

        public override async unloadAsync(removeFromDevice: boolean): Promise<void> {
            this.clearKeepAlive();
            this.clearLayoutRefresh();

            if (this.historyTimeout) {
                this.device.clearTimeout(this.historyTimeout);
                this.historyTimeout = undefined;
            }

            if (removeFromDevice && this.device.config.removeAppsOnStop) {
                this.device.log.info(`[onUnload] Deleting app on Awtrix NG with name "${this.definition.name}"`);

                await this.removeApp('instance stopped');
            }

            await super.unloadAsync(removeFromDevice);
        }
    }
}
