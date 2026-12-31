// This file extends the AdapterConfig type from "@types/iobroker"

import type { DeviceConfig } from './device-config';
import type { Area } from './layout/areas';
import type { TimerOptions } from './layout/timer';

/** App of the app editor */
export type AppDefinition = {
    name: string;
    /** false: the app is kept in the configuration, but not transferred to the devices */
    enabled?: boolean;
    /** names of the devices which show the app (missing = all devices, empty = none) */
    devices?: Array<string>;
    /** in seconds (0 = default of the device) */
    duration: number;
    /** '#RRGGBB' */
    background?: string;
    /** settings of an app with a timer */
    timer?: TimerOptions;
    areas: Array<Area>;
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
            apps: Array<AppDefinition>;
            ignoreNewValueForAppInTimeRange: number;
            historyAppsRefreshInterval: number;
            removeAppsOnStop: boolean;
            httpTimeout: number;
            numberFormat: string;
        }
    }
}

// this is required so the above AdapterConfig is found by TypeScript / type checking
export {};
