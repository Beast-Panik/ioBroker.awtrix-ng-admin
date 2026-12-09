import type { AppInfo, AwtrixClient, ClassicAppPayload, PayloadTiming } from 'awtrix-ng-api';
import type { AwtrixDevice } from '../../device';
import type { HistoryApp } from '../../adapter-config';
import { readHistory } from '../../layout/bindings';
import type { AppValues } from '../../layout/resolve';
import { AppType as UserAppType } from '../user';

// eslint-disable-next-line @typescript-eslint/no-namespace
export namespace AppType {
    export class History extends UserAppType.UserApp {
        private appDefinition: HistoryApp;
        private isValidSourceInstance: boolean;
        private isValidObjId: boolean;
        private refreshTimeout: ioBroker.Timeout | undefined;
        /** history data for elements of the layout with the source "app" */
        private chartValues: number[] | undefined;

        public constructor(apiClient: AwtrixClient, device: AwtrixDevice, definition: HistoryApp) {
            super(apiClient, device, definition);

            this.appDefinition = definition;
            this.isValidSourceInstance = false;
            this.isValidObjId = false;
            this.refreshTimeout = undefined;
        }

        public override getDescription(): string {
            return 'history';
        }

        public override getIconForObjectTree(): string {
            return 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0NDggNTEyIj48IS0tIUZvbnQgQXdlc29tZSBGcmVlIDYuNy4yIGJ5IEBmb250YXdlc29tZSAtIGh0dHBzOi8vZm9udGF3ZXNvbWUuY29tIExpY2Vuc2UgLSBodHRwczovL2ZvbnRhd2Vzb21lLmNvbS9saWNlbnNlL2ZyZWUgQ29weXJpZ2h0IDIwMjUgRm9udGljb25zLCBJbmMuLS0+PHBhdGggZD0iTTE2MCA4MGMwLTI2LjUgMjEuNS00OCA0OC00OGwzMiAwYzI2LjUgMCA0OCAyMS41IDQ4IDQ4bDAgMzUyYzAgMjYuNS0yMS41IDQ4LTQ4IDQ4bC0zMiAwYy0yNi41IDAtNDgtMjEuNS00OC00OGwwLTM1MnpNMCAyNzJjMC0yNi41IDIxLjUtNDggNDgtNDhsMzIgMGMyNi41IDAgNDggMjEuNSA0OCA0OGwwIDE2MGMwIDI2LjUtMjEuNSA0OC00OCA0OGwtMzIgMGMtMjYuNSAwLTQ4LTIxLjUtNDgtNDhMMCAyNzJ6TTM2OCA5NmwzMiAwYzI2LjUgMCA0OCAyMS41IDQ4IDQ4bDAgMjg4YzAgMjYuNS0yMS41IDQ4LTQ4IDQ4bC0zMiAwYy0yNi41IDAtNDgtMjEuNS00OC00OGwwLTI4OGMwLTI2LjUgMjEuNS00OCA0OC00OHoiLz48L3N2Zz4=';
        }

        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        public override async init(appInfo?: AppInfo): Promise<void> {
            await this.validateSource(true);

            await super.init();
        }

        /**
         * Checks if the source instance is running and if logging is configured for objId.
         * Warnings are just logged on init - later checks (on every refresh while invalid) log as debug.
         */
        private async validateSource(isInit: boolean): Promise<void> {
            const logWarn = (msg: string): void => (isInit ? this.device.log.warn(msg) : this.device.log.debug(msg));
            const logInfo = (msg: string): void => (isInit ? this.device.log.info(msg) : this.device.log.debug(msg));

            this.isValidSourceInstance = false;
            this.isValidObjId = false;

            try {
                if (this.appDefinition.sourceInstance) {
                    const sourceInstanceObj = await this.device.getForeignObjectAsync(
                        `system.adapter.${this.appDefinition.sourceInstance}`,
                    );

                    if (sourceInstanceObj && sourceInstanceObj.common?.getHistory) {
                        const sourceInstanceAliveState = await this.device.getForeignStateAsync(
                            `system.adapter.${this.appDefinition.sourceInstance}.alive`,
                        );

                        if (sourceInstanceAliveState && sourceInstanceAliveState.val) {
                            this.device.log.debug(
                                `[initHistoryApp] Found valid source instance for history data: ${this.appDefinition.sourceInstance}`,
                            );

                            this.isValidSourceInstance = true;
                        } else {
                            logWarn(
                                `[initHistoryApp] Unable to get history data of "${this.appDefinition.sourceInstance}": instance not running (stopped)`,
                            );
                        }
                    } else {
                        logWarn(
                            `[initHistoryApp] Unable to get history data of "${this.appDefinition.sourceInstance}": no valid source for getHistory()`,
                        );
                    }
                }

                if (this.appDefinition.objId) {
                    this.device.log.debug(
                        `[initHistoryApp] getting history data for app "${this.appDefinition.name}" of "${this.appDefinition.objId}" from ${this.appDefinition.sourceInstance}`,
                    );

                    if (this.isValidSourceInstance) {
                        const sourceObj = await this.device.getForeignObjectAsync(this.appDefinition.objId);

                        if (
                            sourceObj &&
                            Object.prototype.hasOwnProperty.call(
                                sourceObj?.common?.custom ?? {},
                                this.appDefinition.sourceInstance,
                            )
                        ) {
                            this.isValidObjId = true;
                        } else {
                            logInfo(
                                `[initHistoryApp] Unable to get data for app "${this.appDefinition.name}" of "${this.appDefinition.objId}": logging is not configured for this object`,
                            );
                        }
                    } else {
                        logInfo(
                            `[initHistoryApp] Unable to get data for app "${this.appDefinition.name}" of "${this.appDefinition.objId}": source invalid or unavailable`,
                        );
                    }
                }
            } catch (error) {
                this.device.log.error(
                    `[initHistoryApp] Unable to get data for app "${this.appDefinition.name}" of "${this.appDefinition.objId}": ${error}`,
                );
            }
        }

        public override async refresh(): Promise<boolean> {
            let refreshed = false;

            try {
                if (await super.refresh()) {
                    // e.g. history instance was stopped on init - check again
                    if (!this.isValidSourceInstance || !this.isValidObjId) {
                        await this.validateSource(false);
                    }

                    if (this.hasLayout()) {
                        this.chartValues =
                            this.isValidSourceInstance && this.isValidObjId
                                ? await this.readHistoryData(128)
                                : undefined;
                        refreshed = await this.refreshLayout();
                    } else if (this.isValidSourceInstance && this.isValidObjId) {
                        refreshed = await this.refreshHistoryData();
                    }
                }
            } catch (error) {
                this.device.log.warn(
                    `[refreshHistoryApp] Unable to refresh app "${this.appDefinition.name}": ${error}`,
                );
            }

            // Always schedule the next refresh (even after errors)
            this.device.log.debug(
                `re-creating history apps timeout (${this.device.config.historyAppsRefreshInterval ?? 300} seconds)`,
            );
            this.refreshTimeout =
                this.refreshTimeout ||
                this.device.setTimeout(
                    async () => {
                        this.refreshTimeout = undefined;
                        await this.refresh();
                    },
                    this.device.config.historyAppsRefreshInterval * 1000 || 5 * 60 * 1000,
                );

            return refreshed;
        }

        /**
         * Newest values of the configured state (rounded)
         *
         * @param limit - number of values
         */
        private async readHistoryData(limit: number): Promise<number[]> {
            const values = await readHistory(this.device, {
                instance: this.appDefinition.sourceInstance,
                oid: this.appDefinition.objId,
                mode: this.appDefinition.mode === 'aggregate' ? 'aggregate' : 'last',
                aggregation: this.appDefinition.aggregation,
                step: this.appDefinition.step,
                limit,
            });
            const graphData = values.map(val => Math.round(val));

            this.device.log.debug(
                `[refreshHistoryApp] Data for app "${this.appDefinition.name}" of "${this.appDefinition.objId}": ${JSON.stringify(graphData)}`,
            );

            return graphData;
        }

        protected override getAppValues(): AppValues {
            return {
                chart: this.chartValues,
                icon: this.appDefinition.icon || undefined,
                value: this.chartValues?.length ? this.chartValues[this.chartValues.length - 1] : undefined,
            };
        }

        protected override getLayoutTiming(): PayloadTiming {
            const timing: PayloadTiming = {
                // Remove app if there is no update in configured interval (+ buffer)
                lifetimeMs: (this.device.config.historyAppsRefreshInterval + 60) * 1000,
            };

            if (this.appDefinition.duration > 0) {
                timing.durationMs = this.appDefinition.duration * 1000;
            }

            return timing;
        }

        protected override refreshesHistoryItself(): boolean {
            return true;
        }

        private async refreshHistoryData(): Promise<boolean> {
            const itemCount = this.appDefinition.icon ? 11 : 16; // can display 11 values with icon or 16 values without icon
            const graphData = await this.readHistoryData(itemCount);

            if (graphData.length > 0) {
                const moreOptions: ClassicAppPayload = {};

                // Duration
                if (this.appDefinition.duration > 0) {
                    moreOptions.durationMs = this.appDefinition.duration * 1000;
                }

                // Repeat
                if (this.appDefinition.repeat > 0) {
                    moreOptions.repeat = this.appDefinition.repeat;
                }

                // Bar or line graph
                if (this.appDefinition.display == 'bar') {
                    moreOptions.barChart = graphData;
                } else {
                    moreOptions.lineChart = graphData;
                }

                await this.pushApp(
                    {
                        chartColor: this.appDefinition.lineColor || '#FF0000',
                        backgroundColor: this.appDefinition.backgroundColor || '#000000',
                        chartAutoscale: true,
                        icon: this.appDefinition.icon,
                        lifetimeMs: (this.device.config.historyAppsRefreshInterval + 60) * 1000, // Remove app if there is no update in configured interval (+ buffer)
                        ...moreOptions,
                    },
                    'history data',
                );

                return true;
            }

            await this.removeApp('no history data');

            return false;
        }

        public override async unloadAsync(removeFromDevice: boolean): Promise<void> {
            if (this.refreshTimeout) {
                this.device.log.debug(`clearing history app timeout for "${this.getName()}"`);
                this.device.clearTimeout(this.refreshTimeout);
                this.refreshTimeout = undefined;
            }

            await super.unloadAsync(removeFromDevice);
        }
    }
}
