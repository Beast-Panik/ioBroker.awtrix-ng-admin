/*
 * Created with @iobroker/create-adapter v2.5.0
 */

import * as utils from '@iobroker/adapter-core';
import type { AudioPlayRequest, AwtrixClient, ClassicAppPayload, NotificationPayload } from 'awtrix-ng-api';

import { AppType as AppTypeAbstract } from './lib/app-type/abstract';
import { AppType as AppTypeExpert } from './lib/app-type/user/expert';
import {
    ALL_FOLDER,
    ALL_NOTIFICATION_OPTIONS,
    allDeviceObjects,
    buildAllNotification,
    mirroredObjects,
} from './lib/all-devices';
import { AwtrixDevice } from './lib/device';
import type { DeviceAuth, DeviceConfig } from './lib/device-config';
import {
    adoptFoundDevices,
    labelDiscoveredDevice,
    mergeDiscoveredDevices,
    resolveDeviceAuth,
    resolveTargetDevices,
    validateDevices,
} from './lib/device-config';
import type { DiscoveredDevice } from './lib/discovery';
import { DEFAULT_DISCOVERY_TIMEOUT_MS, discoverDevices, normalizeDeviceId } from './lib/discovery';
import { COMMANDS, HELP } from './lib/help';
import { STANDARD_SIZES, sizeKey } from './lib/layout/model';
import type { PreviewResult } from './lib/layout/preview';
import type { AppValues } from './lib/layout/resolve';
import { previewLayout } from './lib/layout/preview';

/** Devices which are not reachable search themselves in the network - one search is shared for this time */
const DISCOVERY_CACHE_MS = 60 * 1000;

/** Weather overlays for the input states of expert apps (shared by all devices) */
const DEFAULT_OVERLAYS = ['none', 'rain', 'snow', 'drizzle', 'storm', 'thunder', 'frost'];

/** Parameters of the message "notification" which are used together with "app" (the layout defines the content) */
const APP_NOTIFICATION_OPTIONS = ['name', 'hold', 'stack', 'wakeup', 'sound', 'durationMs', 'repeat'];

/** Answer of a device to a message (notification, audio) */
type DeviceResult = { error: string | null; data?: unknown };

/** Answer of a message which is sent to one or more devices */
type MultiDeviceAnswer = {
    /** null = all devices have been successful */
    error: string | null;
    /** answer of the device (just if the message has been sent to exactly one device) */
    data?: unknown;
    results: Record<string, DeviceResult>;
};

// eslint-disable-next-line @typescript-eslint/no-namespace
namespace NotificationManager {
    type Severity = 'alert' | 'info' | 'notify';

    interface NotificationCategory {
        instances: {
            [adapterInstance: string]: {
                messages: NotificationInstanceMessage[];
            };
        };
        /** i18n description of category */
        description: Record<string, string>;
        /** i18n name of category */
        name: Record<string, string>;
        severity: Severity;
    }

    /** Notifications category where i18n objects are already translated */
    interface LocalizedNotificationCategory extends Omit<NotificationCategory, 'description' | 'name'> {
        description: string;
        name: string;
    }

    interface NotificationScope {
        /** i18n description of scope */
        description: Record<string, string>;
        /** i18n name of scope */
        name: Record<string, string>;
        categories: {
            [category: string]: NotificationCategory;
        };
    }

    /** Notifications scope where i18n objects are already translated */
    interface LocalizedNotificationScope extends Omit<NotificationScope, 'description' | 'name'> {
        description: string;
        name: string;
    }

    interface NotificationInstanceMessage {
        message: string;
        ts: number;
    }

    export interface LocalizedNotification {
        /** host where the notification belongs too */
        host: string;
        /** The localized scope of the notification */
        scope: Omit<LocalizedNotificationScope, 'categories'>;
        /** The localized category of the notification */
        category: LocalizedNotificationCategory;
    }
}

/**
 * The adapter instance: manages all configured devices (one AwtrixDevice per device, objects below
 * <namespace>.<device name>), answers messages and forwards state and object changes to the devices.
 */
export class AwtrixNg extends utils.Adapter {
    /** Recommended firmware version - a warning is logged for devices with an older version */
    public readonly supportedVersion: string;

    private devices: Map<string, AwtrixDevice>;
    private discoveryCache: { promise: Promise<DiscoveredDevice[]>; ts: number } | undefined;
    private configLock: Promise<void>;
    /** images of icons for the layout editor (name -> data URL) */
    private iconImages: Map<string, string>;

    public constructor(options: Partial<utils.AdapterOptions> = {}) {
        super({
            ...options,
            name: 'awtrix-ng-admin',
            useFormatDate: true,
        });

        this.supportedVersion = '1.3.0';

        this.devices = new Map();
        this.discoveryCache = undefined;
        this.configLock = Promise.resolve();
        this.iconImages = new Map();

        this.on('ready', this.onReady.bind(this));
        this.on('stateChange', this.onStateChange.bind(this));
        this.on('objectChange', this.onObjectChange.bind(this));
        this.on('message', this.onMessage.bind(this));
        this.on('unload', this.onUnload.bind(this));
    }

    private async onReady(): Promise<void> {
        await this.setState('info.connection', { val: false, ack: true });

        const { devices, errors } = validateDevices(this.config.devices);
        for (const error of errors) {
            this.log.error(`Instance configuration: ${error} - device skipped`);
        }
        if (devices.length === 0) {
            this.log.warn('No device configured - add your devices in the instance configuration (tab "Devices")');
        }

        await this.deleteRemovedDevices(devices);
        await this.createExpertInputObjects();
        await this.createAllDeviceObjects();

        await this.subscribeStatesAsync('*');

        for (const definition of devices) {
            // the admin stores the password of the table encrypted (encryptedAttributes)
            const userPassword = definition.userPassword ? this.decrypt(definition.userPassword) : '';
            this.devices.set(definition.name, new AwtrixDevice(this, { ...definition, userPassword }));
        }

        // In parallel - a device which is not reachable must not delay the others
        await Promise.all(
            [...this.devices.values()].map(device =>
                device.start().catch(error => {
                    device.log.error(`Unable to start: ${this.errorToString(error)}`);
                }),
            ),
        );
    }

    /**
     * Deletes the folders of devices which have been removed from (or renamed in) the instance configuration
     *
     * @param devices - configured devices
     */
    private async deleteRemovedDevices(devices: ReadonlyArray<DeviceConfig>): Promise<void> {
        try {
            const names = new Set(devices.map(d => d.name));
            const folders = await this.getObjectViewAsync('system', 'device', {
                startkey: `${this.namespace}.`,
                endkey: `${this.namespace}.香`,
            });

            for (const row of folders.rows) {
                const name = row.id.substring(this.namespace.length + 1);

                if (!name.includes('.') && !names.has(name)) {
                    this.log.info(`Deleting objects of device "${name}" (not configured anymore)`);
                    await this.delObjectAsync(name, { recursive: true });
                }
            }
        } catch (error) {
            this.log.warn(`[deleteRemovedDevices] Unable to delete objects of removed devices: ${error}`);
        }
    }

    /**
     * Input states of expert apps below apps.<app>.* - shared by all devices which show the app.
     * Channels of removed expert apps are deleted.
     */
    private async createExpertInputObjects(): Promise<void> {
        const keep = new Set<string>();

        try {
            await this.extendObject('apps', {
                type: 'channel',
                common: {
                    name: {
                        en: 'Inputs of expert apps (all devices)',
                        de: 'Eingaben der Experten-Apps (alle Geräte)',
                        ru: 'Входные данные экспертных приложений (все устройства)',
                        pt: 'Entradas das aplicações especializadas (todos os dispositivos)',
                        nl: 'Invoer van expert-apps (alle apparaten)',
                        fr: 'Entrées des applications expertes (tous les appareils)',
                        it: 'Input delle app esperte (tutti i dispositivi)',
                        es: 'Entradas de las aplicaciones expertas (todos los dispositivos)',
                        pl: 'Dane wejściowe aplikacji eksperckich (wszystkie urządzenia)',
                        uk: 'Вхідні дані експертних застосунків (усі пристрої)',
                        'zh-cn': '专家应用的输入（所有设备）',
                    },
                },
                native: {},
            });

            for (const app of this.config.expertApps ?? []) {
                const appNameC = AppTypeAbstract.cleanAppName(String(app?.name ?? ''), this.FORBIDDEN_CHARS);
                if (!appNameC || keep.has(appNameC)) {
                    continue;
                }
                keep.add(appNameC);

                await this.extendObject(`apps.${appNameC}`, {
                    type: 'channel',
                    common: { name: `Expert app ${app.name}` },
                    native: {},
                });
                await AppTypeExpert.Expert.createInputObjects(this, appNameC, DEFAULT_OVERLAYS);
                await AppTypeExpert.Expert.createLayoutInputObjects(this, appNameC, app.layout);
            }

            const channels = await this.getObjectViewAsync('system', 'channel', {
                startkey: `${this.namespace}.apps.`,
                endkey: `${this.namespace}.apps.香`,
            });
            for (const row of channels.rows) {
                const appNameC = row.id.substring(`${this.namespace}.apps.`.length);

                if (!appNameC.includes('.') && !keep.has(appNameC)) {
                    this.log.debug(`[createExpertInputObjects] Deleting inputs of removed expert app "${appNameC}"`);
                    await this.delObjectAsync(`apps.${appNameC}`, { recursive: true });
                }
            }
        } catch (error) {
            this.log.warn(`[createExpertInputObjects] Unable to create input states of expert apps: ${error}`);
        }
    }

    private async onStateChange(id: string, state: ioBroker.State | null | undefined): Promise<void> {
        if (!id) {
            return;
        }

        for (const device of this.devices.values()) {
            try {
                await device.handleStateChange(id, state);
            } catch (error) {
                device.log.warn(`[onStateChange] Unable to handle change of ${id}: ${error}`);
            }
        }

        if (state && !state.ack && id.startsWith(`${this.namespace}.apps.`)) {
            await this.acknowledgeExpertInput(id, state);
        }

        if (state && !state.ack && id.startsWith(`${this.namespace}.${ALL_FOLDER}.`)) {
            await this.handleAllDevicesWrite(id.substring(`${this.namespace}.${ALL_FOLDER}.`.length), state);
        }
    }

    /**
     * Objects below <namespace>.all: mirror of the writable states of a device and the notification for all devices
     */
    private async createAllDeviceObjects(): Promise<void> {
        try {
            await this.extendObject(ALL_FOLDER, {
                type: 'folder',
                common: {
                    name: {
                        en: 'All devices',
                        de: 'Alle Uhren',
                        ru: 'Все устройства',
                        pt: 'Todos os dispositivos',
                        nl: 'Alle apparaten',
                        fr: 'Tous les appareils',
                        it: 'Tutti i dispositivi',
                        es: 'Todos los dispositivos',
                        pl: 'Wszystkie urządzenia',
                        uk: 'Усі пристрої',
                        'zh-cn': '所有设备',
                    },
                },
                native: {},
            });

            const objects = allDeviceObjects();
            const keep = new Set(objects.map(o => `${this.namespace}.${ALL_FOLDER}.${o._id}`));
            for (const obj of objects) {
                await this.extendObject(`${ALL_FOLDER}.${obj._id}`, {
                    type: obj.type,
                    common: obj.common,
                    native: obj.native,
                });
            }

            // objects which are not in the template anymore (e.g. renamed settings)
            const existing = await this.getForeignObjectsAsync(`${this.namespace}.${ALL_FOLDER}.*`);
            for (const id of Object.keys(existing).sort((a, b) => b.length - a.length)) {
                if (!keep.has(id)) {
                    this.log.debug(`[createAllDeviceObjects] Deleting obsolete object ${id}`);
                    await this.delForeignObjectAsync(id);
                }
            }
        } catch (error) {
            this.log.warn(`[createAllDeviceObjects] Unable to create the states for all devices: ${error}`);
        }
    }

    /**
     * Write to <namespace>.all.*: sends the notification or sets the same state of all enabled devices
     *
     * @param id - id below the folder all, e.g. display.power
     * @param state - written state (ack false)
     */
    private async handleAllDevicesWrite(id: string, state: ioBroker.State): Promise<void> {
        const ack = (): Promise<unknown> =>
            this.setState(`${ALL_FOLDER}.${id}`, { val: state.val, ack: true, c: 'onStateChange' });

        try {
            if (id === 'notification.text' || id === 'notification.json') {
                let notification: Record<string, unknown>;

                if (id === 'notification.text') {
                    const text = state.val === null || state.val === undefined ? '' : String(state.val);
                    if (!text) {
                        await ack();
                        return;
                    }
                    const options: Record<string, unknown> = {};
                    for (const option of ALL_NOTIFICATION_OPTIONS) {
                        options[option] = (await this.getStateAsync(`${ALL_FOLDER}.notification.${option}`))?.val;
                    }
                    notification = buildAllNotification(text, options);
                } else {
                    try {
                        notification = JSON.parse(String(state.val));
                    } catch (error) {
                        this.log.error(`[all.notification.json] Invalid JSON: ${state.val} (${error})`);
                        return;
                    }
                    if (!notification || typeof notification !== 'object' || Array.isArray(notification)) {
                        this.log.error(`[all.notification.json] Expected an object: ${state.val}`);
                        return;
                    }
                }

                await ack();
                const answer = await this.sendNotificationToDevices(notification);
                if (answer.error) {
                    this.log.warn(`[${ALL_FOLDER}.${id}] ${answer.error}`);
                }
                return;
            }

            if (id === 'notification.app') {
                const appName = state.val === null || state.val === undefined ? '' : String(state.val).trim();
                await ack();
                if (!appName) {
                    return;
                }

                // options of the notification for all devices (text options are defined by the layout)
                const options: Record<string, unknown> = {};
                for (const option of ALL_NOTIFICATION_OPTIONS) {
                    options[option] = (await this.getStateAsync(`${ALL_FOLDER}.notification.${option}`))?.val;
                }

                const { text, icon, textColor, ...notification } = buildAllNotification('', options);
                notification.app = appName;

                const answer = await this.sendNotificationToDevices(notification);
                if (answer.error) {
                    this.log.warn(`[${ALL_FOLDER}.${id}] ${answer.error}`);
                }
                return;
            }

            if (ALL_NOTIFICATION_OPTIONS.some(option => id === `notification.${option}`)) {
                await ack();
                return;
            }

            if (!mirroredObjects().some(o => o.type === 'state' && o._id === id)) {
                return;
            }

            // each device handles the write like a write to its own state (ack false) - devices which have
            // never been reached have no folder yet (they get the settings of the device itself)
            const targets = [...this.devices.values()].filter(
                device => device.definition.enabled && device.hasObjects(),
            );
            this.log.debug(
                `[${ALL_FOLDER}.${id}] ${JSON.stringify(state.val)} -> ${targets.map(d => d.name).join(', ')}`,
            );

            for (const device of targets) {
                await this.setState(`${device.name}.${id}`, { val: state.val, ack: false, c: ALL_FOLDER });
            }
            await ack();
        } catch (error) {
            this.log.warn(`[${ALL_FOLDER}.${id}] Unable to send to all devices: ${error}`);
        }
    }

    /**
     * Input states of expert apps are acknowledged once (the devices just read the value)
     *
     * @param id - full id
     * @param state - new value (ack: false)
     */
    private async acknowledgeExpertInput(id: string, state: ioBroker.State): Promise<void> {
        try {
            const obj = await this.getForeignObjectAsync(id);

            if (obj?.native?.isBaseObject) {
                try {
                    JSON.parse(state.val as string);
                } catch (error) {
                    this.log.error(`Invalid base object for expert app (${id}): ${state.val} (${error})`);
                    return;
                }
            } else if (!obj?.native?.attribute && !obj?.native?.layoutElement) {
                return;
            }

            await this.setForeignStateAsync(id, { val: state.val, ack: true, c: 'onStateChange' });
        } catch (error) {
            this.log.warn(`[acknowledgeExpertInput] Unable to acknowledge ${id}: ${error}`);
        }
    }

    private onObjectChange(id: string, obj: ioBroker.Object | null | undefined): void {
        for (const device of this.devices.values()) {
            device.handleObjectChange(id, obj);
        }
    }

    /**
     * info.connection of the instance: at least one device is connected
     */
    public async updateConnectionState(): Promise<void> {
        const connected = [...this.devices.values()].some(device => device.isApiConnected());

        try {
            await this.setStateChangedAsync('info.connection', { val: connected, ack: true });
        } catch (error) {
            this.log.debug(`[updateConnectionState] Unable to update info.connection: ${error}`);
        }
    }

    /**
     * Searches devices in the network for devices which are not reachable anymore. Several devices
     * share one search (the result is reused for a minute).
     */
    public findDevicesInNetwork(): Promise<DiscoveredDevice[]> {
        if (this.discoveryCache && Date.now() - this.discoveryCache.ts < DISCOVERY_CACHE_MS) {
            return this.discoveryCache.promise;
        }

        const promise = discoverDevices({ auth: this.getAuth(), log: this.log });
        this.discoveryCache = { promise, ts: Date.now() };
        promise.catch(() => {
            this.discoveryCache = undefined;
        });

        return promise;
    }

    /**
     * Saves the new address of a device in the instance configuration - the instance restarts then
     *
     * @param name - name of the device
     * @param host - new address
     * @param port - new port
     */
    public async saveDeviceAddress(name: string, host: string, port: number): Promise<void> {
        const run = this.configLock.then(async () => {
            const instanceObj = await this.getForeignObjectAsync(`system.adapter.${this.namespace}`);
            const rows: unknown[] = Array.isArray(instanceObj?.native?.devices) ? instanceObj.native.devices : [];
            const index = rows.findIndex(row => (row as DeviceConfig | null)?.name === name);

            if (!instanceObj || index < 0) {
                this.log.warn(`[saveDeviceAddress] Device "${name}" not found in the instance configuration`);
                return;
            }

            rows[index] = { ...(rows[index] as DeviceConfig), host, port };
            instanceObj.native.devices = rows;

            await this.setForeignObjectAsync(`system.adapter.${this.namespace}`, instanceObj);
        });
        this.configLock = run.catch(() => undefined);

        return run;
    }

    /**
     * Credentials of a device (its own ones or the ones of the tab Options); without device: tab Options
     *
     * @param device - device with optional own credentials (decrypted password)
     */
    public getAuth(device?: Pick<DeviceConfig, 'userName' | 'userPassword'>): DeviceAuth | undefined {
        return resolveDeviceAuth(device ?? { userName: '', userPassword: '' }, this.config);
    }

    private onMessage(obj: ioBroker.Message): void {
        this.log.debug(`[onMessage] received command "${obj.command}" with message: ${JSON.stringify(obj.message)}`);

        this.handleMessage(obj)
            .then(answer => {
                if (obj.callback) {
                    this.sendTo(obj.from, obj.command, answer, obj.callback);
                }
            })
            .catch(error => {
                this.log.warn(`[onMessage <${obj.command}>] ${this.errorToString(error)}`);

                if (obj.callback) {
                    this.sendTo(obj.from, obj.command, { error: this.errorToString(error) }, obj.callback);
                }
            });
    }

    private async handleMessage(obj: ioBroker.Message): Promise<any> {
        const message: unknown = obj.message;
        const options: Record<string, any> =
            message && typeof message === 'object' && !Array.isArray(message) ? (message as Record<string, any>) : {};

        switch (obj.command) {
            case 'help':
                // A description of all commands for AI agents and script authors, also while the devices are offline
                return { help: HELP, commands: COMMANDS };

            case 'discover':
                // Search devices in the network - works without a configured (or reachable) device
                try {
                    return await this.discover(options);
                } catch (error) {
                    this.log.warn(`[onMessage <discover>] Search failed: ${error}`);
                    return options.format === 'select' ? [] : { error: this.errorToString(error) };
                }

            case 'getDevices':
                return this.getDeviceSelectList(options);

            case 'findDevices':
                return this.findDevices(options);

            case 'adoptDevices':
                return this.adoptDevices(options);

            case 'getBackgroundEffects':
                return this.getBackgroundEffects(options);

            case 'getIcons':
                return this.getIcons(options);

            case 'notification':
                return this.sendNotificationToDevices(message);

            case 'getDisplays':
                return this.getDisplays();

            case 'getIconImage':
                return this.getIconImage(options);

            case 'getAppValues':
                return this.getAppValues(options);

            case 'previewLayout':
                return this.previewLayoutOnDevice(options);

            case 'audio':
                return this.playAudio(message);

            case 'sendNotification':
                return this.handleNotificationManager(message);

            default:
                this.log.error(`[onMessage] Received unknown command "${obj.command}" via "sendTo"`);
                return { error: `Unknown command "${obj.command}" - send "help" for a list of all commands` };
        }
    }

    /**
     * Sends a message to the selected devices in parallel
     *
     * @param selector - parameter "device" of the message (empty = all enabled devices)
     * @param action - request to the device
     */
    private async runOnDevices(
        selector: unknown,
        action: (client: AwtrixClient, device: AwtrixDevice) => Promise<unknown>,
    ): Promise<MultiDeviceAnswer> {
        const { targets, error } = resolveTargetDevices(
            selector,
            [...this.devices.values()].map(device => device.definition),
        );
        if (error) {
            return { error, results: {} };
        }

        const results: Record<string, DeviceResult> = {};
        await Promise.all(
            targets.map(async name => {
                const device = this.devices.get(name)!;
                const client = device.getConnectedClient();

                if (!client) {
                    results[name] = { error: 'API is not connected (device offline ?)' };
                    return;
                }

                try {
                    results[name] = { error: null, data: await action(client, device) };
                } catch (err) {
                    results[name] = { error: this.errorToString(err) };
                }
            }),
        );

        const failed = targets.filter(name => results[name].error);
        const answer: MultiDeviceAnswer = {
            error: failed.length > 0 ? failed.map(name => `${name}: ${results[name].error}`).join('; ') : null,
            // same order as requested
            results: Object.fromEntries(targets.map(name => [name, results[name]])),
        };
        if (targets.length === 1) {
            answer.data = results[targets[0]].data;
        }

        return answer;
    }

    /**
     * Message "notification": shows a notification on the selected devices
     *
     * @param message - notification (+ optional device)
     */
    private async sendNotificationToDevices(message: unknown): Promise<MultiDeviceAnswer | { error: string }> {
        if (!message || typeof message !== 'object' || Array.isArray(message)) {
            return { error: 'Invalid message - expected an object' };
        }

        const { device: selector, ...notification } = message as Record<string, any>;
        const msgFiltered: Record<string, any> = Object.fromEntries(
            Object.entries(notification).filter(([, v]) => v !== null),
        );

        // Remove repeat if <= 0
        if (msgFiltered.repeat !== undefined && msgFiltered.repeat <= 0) {
            delete msgFiltered.repeat;
        }

        // Remove duration if <= 0
        if (msgFiltered.durationMs !== undefined) {
            if (msgFiltered.durationMs <= 0) {
                delete msgFiltered.durationMs;
            } else if (msgFiltered.durationMs <= 500) {
                this.log.warn(`[onMessage <notification>] Very short duration detected: ${msgFiltered.durationMs} ms`);
            }
        }

        // Icons must be a string
        if (msgFiltered.icon && typeof msgFiltered.icon !== 'string') {
            msgFiltered.icon = String(msgFiltered.icon);
        }

        // Layout of an app with its current values
        if (msgFiltered.app !== undefined) {
            const appName = String(msgFiltered.app).trim();
            if (!appName) {
                return { error: 'Parameter "app" is empty' };
            }

            const options = Object.fromEntries(
                Object.entries(msgFiltered).filter(([key]) => APP_NOTIFICATION_OPTIONS.includes(key)),
            );
            const ignored = Object.keys(msgFiltered).filter(
                key => key !== 'app' && !APP_NOTIFICATION_OPTIONS.includes(key),
            );
            if (ignored.length) {
                this.log.warn(
                    `[onMessage <notification>] Ignoring ${ignored.join(', ')} - the layout of app "${appName}" defines the content`,
                );
            }

            return this.runOnDevices(selector, async (client, device) =>
                client.notifications.send({
                    ...(await device.renderAppNotification(appName)),
                    ...options,
                }),
            );
        }

        return this.runOnDevices(selector, client => client.notifications.send(msgFiltered as NotificationPayload));
    }

    /**
     * Message "getDisplays" (layout editor): devices with the size of the display, fonts and layout support
     */
    private async getDisplays(): Promise<{
        displays: Array<Record<string, unknown>>;
        sizes: string[];
    }> {
        const displays: Array<Record<string, unknown>> = [];
        const sizes = new Set<string>(STANDARD_SIZES.map(size => sizeKey(size.width, size.height)));

        for (const device of this.devices.values()) {
            const info = device.getDisplayInfo();
            const model = device.hasObjects() ? (await device.getStateAsync('meta.model'))?.val : undefined;

            displays.push({
                name: device.name,
                enabled: device.definition.enabled,
                connected: device.isApiConnected(),
                model: typeof model === 'string' ? model : '',
                width: info?.width ?? null,
                height: info?.height ?? null,
                layouts: info?.layouts ?? null,
                fonts: info?.fonts ?? [],
                uppercase: info?.uppercase ?? null,
            });
            if (info) {
                sizes.add(sizeKey(info.width, info.height));
            }
        }

        return { displays, sizes: [...sizes] };
    }

    /**
     * Message "getAppValues" (layout editor): current values of the source "app" of an app, from the first device
     * that shows it
     *
     * @param options - app (name of the app)
     */
    private getAppValues(options: Record<string, any>): { device?: string; values?: AppValues; error?: string } {
        const name = String(options.app ?? '').trim();
        for (const device of this.devices.values()) {
            const values = device.findUserApp(name)?.currentAppValues();
            if (values) {
                return { device: device.name, values };
            }
        }
        return { error: `App "${name}" is not shown on a device` };
    }

    /**
     * Message "getIconImage" (layout editor): image of an icon stored on a device as data URL
     *
     * @param options - icon (name without extension), device (optional, default: all connected devices)
     */
    private async getIconImage(options: Record<string, any>): Promise<{ data?: string; error?: string }> {
        const icon = String(options.icon ?? '').trim();
        if (!/^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,63}$/.test(icon)) {
            return { error: 'Invalid icon name' };
        }

        const cached = this.iconImages.get(icon);
        if (cached) {
            return { data: cached };
        }

        const devices = [...this.devices.values()].filter(device => !options.device || device.name === options.device);
        for (const device of devices) {
            const client = device.getConnectedClient();
            if (!client) {
                continue;
            }
            for (const [extension, type] of [
                ['gif', 'image/gif'],
                ['jpg', 'image/jpeg'],
            ]) {
                try {
                    const bytes = await client.files.download(`/ICONS/${icon}.${extension}`);
                    const data = `data:${type};base64,${Buffer.from(bytes).toString('base64')}`;

                    if (this.iconImages.size >= 500) {
                        this.iconImages.delete(this.iconImages.keys().next().value!);
                    }
                    this.iconImages.set(icon, data);

                    return { data };
                } catch {
                    // try the next file / device
                }
            }
        }

        return { error: `Icon "${icon}" not found on a connected device` };
    }

    /**
     * Message "previewLayout" (layout editor): shows the layout on a device and returns the pixels of the display
     *
     * @param options - device, layout, app (values of the source "app"), variant (optional)
     */
    private async previewLayoutOnDevice(options: Record<string, any>): Promise<PreviewResult | { error: string }> {
        const device = options.device
            ? this.devices.get(String(options.device))
            : [...this.devices.values()].find(d => d.isApiConnected());
        if (!device) {
            return { error: options.device ? `Unknown device "${options.device}"` : 'No device is connected' };
        }

        try {
            return await previewLayout(device, options.layout, {
                app: typeof options.app === 'string' && options.app ? options.app : undefined,
                variant: typeof options.variant === 'string' && options.variant ? options.variant : undefined,
            });
        } catch (error) {
            return { error: this.errorToString(error) };
        }
    }

    /**
     * Message "audio": stored name, sound object or list of alternatives - for the selected devices
     * as { device, sound: <name, object or list> } or { device, file: ... }
     *
     * @param message - audio request (+ optional device)
     */
    private async playAudio(message: unknown): Promise<MultiDeviceAnswer | { error: string }> {
        let selector: unknown = undefined;
        let request: AudioPlayRequest;

        if (typeof message === 'string' || Array.isArray(message)) {
            request = message as AudioPlayRequest;
        } else if (message && typeof message === 'object') {
            const { device, sound, ...rest } = message as Record<string, any>;
            selector = device;

            if (sound !== undefined && sound !== null) {
                request = sound as AudioPlayRequest;
            } else {
                const msgFiltered: Record<string, any> = Object.fromEntries(
                    Object.entries(rest).filter(([, v]) => v !== null),
                );

                const sources = Object.keys(msgFiltered).filter(k =>
                    ['file', 'rtttl', 'song', 'speech', 'track', 'station'].includes(k),
                );
                if (sources.length > 1) {
                    this.log.warn(
                        `[onMessage <audio>] Received multiple sources for audio - just use one: ${JSON.stringify(sources)}`,
                    );
                }

                request = msgFiltered as AudioPlayRequest;
            }
        } else {
            return { error: 'Invalid message - expected a name, an object or a list' };
        }

        return this.runOnDevices(selector, client => client.audio.play(request));
    }

    /**
     * Message "sendNotification" of the notification manager: text on all enabled devices
     *
     * @param message - localized notification
     */
    private async handleNotificationManager(message: unknown): Promise<{ error: string | null; sent: boolean }> {
        if (!message || typeof message !== 'object') {
            return { error: 'Invalid message', sent: false };
        }

        const notification = message as NotificationManager.LocalizedNotification;
        const { instances } = notification.category;

        const messages = Object.entries(instances)
            .map(([, entry]) => entry.messages.map(m => m.message))
            .join(', ');

        const notificationApp: ClassicAppPayload = {
            text: messages,
        };

        const answer = await this.runOnDevices(undefined, client => client.notifications.send(notificationApp));

        return {
            error: answer.error,
            sent: Object.values(answer.results).some(result => !result.error),
        };
    }

    /**
     * Message "getDevices": device names for a selection in the instance configuration
     *
     * @param options - devices (current table of the admin, optional)
     */
    private getDeviceSelectList(
        options: Record<string, any>,
    ): Array<{ value: string; label: string; noTranslation: boolean }> {
        const { devices } = validateDevices(Array.isArray(options.devices) ? options.devices : this.config.devices);

        return devices.map(device => ({ value: device.name, label: device.name, noTranslation: true }));
    }

    /**
     * Message "findDevices" (button in the instance configuration): searches devices in the network.
     * Devices of the table get a changed address, uid, model and firmware; the others are returned as list of
     * found devices (attribute _found of the admin, not saved). The admin takes the answer (native) into the form.
     *
     * @param options - devices (current table of the admin), timeoutMs
     */
    private async findDevices(options: Record<string, any>): Promise<Record<string, unknown>> {
        const timeoutMs = Math.min(Math.max(Number(options.timeoutMs) || DEFAULT_DISCOVERY_TIMEOUT_MS, 1000), 10000);
        const found = await discoverDevices({ timeoutMs, auth: this.getAuth(), log: this.log });
        this.log.debug(`[findDevices] found ${found.length} device(s): ${JSON.stringify(found)}`);

        if (found.length === 0) {
            return { native: { _found: [] }, result: 'noDevicesFound' };
        }

        const rows = Array.isArray(options.devices) ? options.devices : this.config.devices;
        const { devices, found: newDevices, matches } = mergeDiscoveredDevices(rows, found);

        // e.g. "kitchen (TC002, 1.3.0)"
        const labels = (status: 'new' | 'updated' | 'known'): string =>
            matches
                .filter(m => m.status === status)
                .map(m => labelDiscoveredDevice(m.name, m.device))
                .join(', ') || '-';

        if (!matches.some(m => m.status !== 'known')) {
            // the table gets the current model and firmware of the devices anyway
            return { native: { devices, _found: [] }, result: 'noNewDevices', args: [labels('known')] };
        }

        return {
            native: { devices, _found: newDevices },
            result: 'devicesFound',
            args: [labels('new'), labels('updated')],
        };
    }

    /**
     * Message "adoptDevices" (button in the instance configuration): moves the checked found devices
     * to the device table. The admin takes the answer (native) into the form - the user saves it.
     *
     * @param options - devices (current table of the admin), found (list of found devices of the admin)
     */
    private adoptDevices(options: Record<string, any>): Record<string, unknown> {
        const rows = Array.isArray(options.devices) ? options.devices : this.config.devices;
        const { devices, found, adopted, errors } = adoptFoundDevices(rows, options.found);

        if (errors.length) {
            return { error: 'invalidDeviceNames', args: [errors.join('; ')] };
        }
        if (!adopted.length) {
            return { result: 'noDevicesSelected' };
        }

        return { native: { devices, _found: found }, result: 'devicesAdopted', args: [adopted.join(', ')] };
    }

    /**
     * Message "getBackgroundEffects": effects of all devices (admin selection)
     *
     * @param options - device (optional)
     */
    private getBackgroundEffects(options: Record<string, any>): Array<{ value: string; label: string }> {
        const effects = new Set<string>();

        for (const device of this.getSelectedDevices(options.device)) {
            device.getEffects().forEach(effect => effects.add(effect));
        }

        return [...effects].sort((a, b) => a.localeCompare(b)).map(v => ({ value: v, label: v }));
    }

    /**
     * Message "getIcons": icons stored on the connected devices (admin selection) - value without extension
     * (the device looks for .gif, then .jpg)
     *
     * @param options - device (optional)
     */
    private async getIcons(options: Record<string, any>): Promise<Array<{ value: string; label: string }>> {
        const lists = await Promise.allSettled(this.getSelectedDevices(options.device).map(d => d.getIconList()));
        const icons = new Set<string>();

        for (const list of lists) {
            if (list.status === 'fulfilled') {
                list.value.forEach(icon => icons.add(icon.value));
            } else {
                this.log.debug(`[onMessage <getIcons>] Unable to get icons: ${list.reason}`);
            }
        }

        return [...icons]
            .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
            .map(name => ({ value: name, label: name }));
    }

    /**
     * Devices of the optional parameter "device" (all devices if empty or unknown)
     *
     * @param selector - name, comma separated names or a list of names
     */
    private getSelectedDevices(selector: unknown): AwtrixDevice[] {
        const { targets, error } = resolveTargetDevices(
            selector,
            [...this.devices.values()].map(device => device.definition),
        );

        return (error ? [] : targets).map(name => this.devices.get(name)!).filter(Boolean);
    }

    /**
     * Message "discover": searches Awtrix NG devices in the network.
     * Answers {error: null, devices} - or with format "select" a list for selectSendTo, value "<uid>|<host>|<port>".
     *
     * @param options - timeoutMs (1000 - 10000), format
     */
    private async discover(
        options: Record<string, unknown>,
    ): Promise<
        | { error: null; devices: DiscoveredDevice[] }
        | Array<{ value: string; label: string; description?: string; noTranslation: boolean }>
    > {
        const timeoutMs = Math.min(Math.max(Number(options.timeoutMs) || DEFAULT_DISCOVERY_TIMEOUT_MS, 1000), 10000);
        const devices = await discoverDevices({ timeoutMs, auth: this.getAuth(), log: this.log });
        this.log.debug(`[discover] found ${devices.length} device(s): ${JSON.stringify(devices)}`);

        if (options.format !== 'select') {
            return { error: null, devices };
        }

        const german = (await this.getForeignObjectAsync('system.config'))?.common?.language === 'de';
        const t = (en: string, de: string): string => (german ? de : en);

        if (devices.length === 0) {
            return [{ value: '', label: t('No device found', 'Keine Uhr gefunden'), noTranslation: true }];
        }

        // Which instance (and device name) uses which device
        const usedBy = new Map<string, string>();
        const instances = await this.getObjectViewAsync('system', 'instance', {
            startkey: `system.adapter.${this.name}.`,
            endkey: `system.adapter.${this.name}.香`,
        });
        for (const row of instances.rows) {
            const instance = row.id.replace('system.adapter.', '');
            const rows: unknown[] = Array.isArray(row.value?.native?.devices) ? row.value.native.devices : [];

            for (const entry of rows) {
                const device = entry as Partial<DeviceConfig> | null;
                if (!device?.name) {
                    continue;
                }
                const label = `${instance}.${device.name}`;
                if (device.deviceId) {
                    usedBy.set(normalizeDeviceId(device.deviceId), label);
                }
                if (device.host) {
                    usedBy.set(`${device.host}:${device.port || 80}`, label);
                }
            }
        }

        const boardNames: Record<string, string> = { tc002: 'TC002', awtrixng: 'ESP32', linux: 'Linux' };

        return devices.map(device => {
            const used = (device.id && usedBy.get(device.id)) || usedBy.get(`${device.host}:${device.port}`);
            const details = [
                device.boardType ? boardNames[device.boardType] || device.boardType : undefined,
                device.version ? `Firmware ${device.version}` : undefined,
                device.id || undefined,
                !device.reachable ? t('not reachable', 'nicht erreichbar') : undefined,
                device.authRequired ? t('username / password required', 'Benutzername / Passwort nötig') : undefined,
                used ? t(`configured as ${used}`, `eingerichtet als ${used}`) : undefined,
            ].filter(Boolean);

            return {
                value: `${device.id}|${device.host}|${device.port}`,
                label: `${device.name} (${device.host}${device.port !== 80 ? `:${device.port}` : ''})`,
                description: details.join(' · '),
                noTranslation: true,
            };
        });
    }

    private errorToString(error: unknown): string {
        return error instanceof Error ? error.message : String(error);
    }

    private async onUnload(callback: () => void): Promise<void> {
        try {
            await Promise.allSettled([...this.devices.values()].map(device => device.unload()));
            this.devices.clear();

            await this.setState('info.connection', { val: false, ack: true });
        } catch {
            // the instance has to stop anyway
        } finally {
            callback();
        }
    }
}
