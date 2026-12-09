// This file extends the AdapterConfig type from "@types/iobroker"

import type { DeviceConfig } from './device-config';
import type { AppLayout } from './layout/model';

export type DefaultApp = {
    name: string;
    /** names of the devices which show the app (empty = all devices) */
    devices?: Array<string>;
    /** layout of the layout editor (replaces the classic display of the app) */
    layout?: AppLayout | null;
};

export type CustomApp = DefaultApp & {
    icon: string;
    /** in seconds (0 = default) */
    duration: number;
    repeat: number;
    text: string;
    objId: string;
    decimals: number;
    dynamicRound: boolean;
    textColor: string;
    noScroll: boolean;
    scrollSpeed: number;
    useBackgroundEffect: boolean;
    backgroundColor: string;
    backgroundEffect: string;

    thresholdLtActive: boolean;
    thresholdLtValue: number;
    thresholdLtIcon: string;
    thresholdLtTextColor: string;
    thresholdLtBackgroundColor: string;

    thresholdGtActive: boolean;
    thresholdGtValue: number;
    thresholdGtIcon: string;
    thresholdGtTextColor: string;
    thresholdGtBackgroundColor: string;
};

export type HistoryApp = DefaultApp & {
    icon: string;
    /** in seconds (0 = default) */
    duration: number;
    repeat: number;
    sourceInstance: string;
    objId: string;
    lineColor: string;
    backgroundColor: string;
    display: 'bar' | 'line';
    mode: 'last' | 'aggregate';
    aggregation?: 'average' | 'min' | 'max' | 'count';
    step?: number;
};

export type ExpertApp = DefaultApp & {
    name: string;
};

// Augment the globally declared type ioBroker.AdapterConfig
declare global {
    namespace ioBroker {
        interface AdapterConfig {
            /** devices controlled by this instance (one folder per device) */
            devices: Array<DeviceConfig>;
            userName: string;
            userPassword: string;
            downloadScreenContent: boolean;
            downloadScreenContentInterval: number;
            customApps: Array<CustomApp>;
            ignoreNewValueForAppInTimeRange: number;
            historyApps: Array<HistoryApp>;
            historyAppsRefreshInterval: number;
            removeAppsOnStop: boolean;
            httpTimeout: number;
            numberFormat: string;
            expertApps: Array<ExpertApp>;
        }
    }
}

// this is required so the above AdapterConfig is found by TypeScript / type checking
export { };

