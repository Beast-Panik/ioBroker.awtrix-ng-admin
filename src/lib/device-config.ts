import type { DiscoveredDevice } from './discovery';
import { normalizeDeviceId } from './discovery';

/** One configured device (row of the table "devices" in the instance configuration) */
export type DeviceConfig = {
    enabled: boolean;
    /** Name of the folder below the instance, e.g. "kitchen" -> awtrix-ng-admin.0.kitchen.*/
    name: string;
    host: string;
    port: number;
    /** uid (Wi-Fi MAC) of the device - used to find it again after its address has changed */
    deviceId: string;
    /** own credentials of the device (empty = credentials of the instance configuration) */
    userName: string;
    /** encrypted by the admin (column of encryptedAttributes) - decrypted by the adapter on start */
    userPassword: string;
    /** model at the last search, e.g. "TC002" (just shown in the table) */
    model?: string;
    /** firmware version at the last search (just shown in the table) */
    firmware?: string;
};

/** Credentials of the HTTP API (basic auth) */
export type DeviceAuth = { username: string; password: string };

/** Same rule as the validator of the table in admin/jsonConfig.json */
export const DEVICE_NAME_PATTERN = /^[A-Za-z0-9_-]{1,32}$/;

/** Names used by objects directly below the instance */
export const RESERVED_DEVICE_NAMES: ReadonlyArray<string> = ['info', 'apps', 'all'];

const DEFAULT_PORT = 80;

/**
 * Checks the name of a device (folder below the instance)
 *
 * @param name - name of the device
 * @returns error message or null (valid)
 */
export function checkDeviceName(name: unknown): string | null {
    if (typeof name !== 'string' || !name) {
        return 'name is missing';
    }
    if (!DEVICE_NAME_PATTERN.test(name)) {
        return `name "${name}" is invalid (allowed: A-Z, a-z, 0-9, _ and -, max. 32 characters)`;
    }
    if (RESERVED_DEVICE_NAMES.includes(name.toLowerCase())) {
        return `name "${name}" is reserved`;
    }
    return null;
}

/**
 * Normalizes the device table of the instance configuration. Rows with an invalid or duplicate name
 * (case is ignored) are skipped and reported.
 *
 * @param rows - native.devices
 */
export function validateDevices(rows: unknown): { devices: DeviceConfig[]; errors: string[] } {
    const devices: DeviceConfig[] = [];
    const errors: string[] = [];
    const names = new Set<string>();

    for (const [index, row] of (Array.isArray(rows) ? rows : []).entries()) {
        if (!row || typeof row !== 'object') {
            continue;
        }
        const entry = row as Record<string, unknown>;
        const name = typeof entry.name === 'string' ? entry.name.trim() : '';

        const nameError = checkDeviceName(name);
        if (nameError) {
            errors.push(`device ${index + 1}: ${nameError}`);
            continue;
        }
        if (names.has(name.toLowerCase())) {
            errors.push(`device ${index + 1}: name "${name}" is used more than once`);
            continue;
        }
        names.add(name.toLowerCase());

        const port = Number(entry.port);
        devices.push({
            enabled: entry.enabled !== false,
            name,
            host: typeof entry.host === 'string' ? entry.host.trim() : '',
            port: Number.isInteger(port) && port > 0 && port < 65536 ? port : DEFAULT_PORT,
            deviceId: typeof entry.deviceId === 'string' ? entry.deviceId.trim() : '',
            userName: typeof entry.userName === 'string' ? entry.userName.trim() : '',
            userPassword: typeof entry.userPassword === 'string' ? entry.userPassword : '',
        });
    }

    return { devices, errors };
}

/**
 * Credentials of a device: its own ones, otherwise the ones of the instance configuration
 *
 * @param device - device with optional own credentials (decrypted password)
 * @param fallback - credentials of the instance configuration
 * @param fallback.userName - user name of the instance configuration
 * @param fallback.userPassword - password of the instance configuration
 */
export function resolveDeviceAuth(
    device: Pick<DeviceConfig, 'userName' | 'userPassword'>,
    fallback: { userName?: string; userPassword?: string },
): DeviceAuth | undefined {
    if (device.userName) {
        return { username: device.userName, password: device.userPassword ?? '' };
    }
    if (fallback.userName) {
        return { username: fallback.userName, password: fallback.userPassword ?? '' };
    }
    return undefined;
}

const BOARD_NAMES: Record<string, string> = { tc002: 'TC002', awtrixng: 'ESP32', linux: 'Linux' };

/**
 * Model of a device from its board type, e.g. "TC002" (TC001 and other ESP32 devices just report "ESP32")
 *
 * @param boardType - board type of GET /api/v1/device
 */
export function boardName(boardType: string | undefined): string {
    return boardType ? (BOARD_NAMES[boardType.toLowerCase()] ?? boardType) : '';
}

/**
 * Model and firmware of a found device, e.g. "TC002, 1.3.0" (TC001 and other ESP32 devices just report "ESP32")
 *
 * @param device - device found in the network
 */
export function describeDiscoveredDevice(
    device: Pick<DiscoveredDevice, 'boardType' | 'version' | 'authRequired'>,
): string {
    const parts = [boardName(device.boardType), device.version ?? ''].filter(Boolean);

    if (parts.length === 0 && device.authRequired) {
        parts.push('login required');
    }

    return parts.join(', ');
}

/**
 * Name of a device with model and firmware, e.g. "kitchen (TC002, 1.3.0)"
 *
 * @param name - name of the device in the table
 * @param device - device found in the network
 */
export function labelDiscoveredDevice(
    name: string,
    device: Pick<DiscoveredDevice, 'boardType' | 'version' | 'authRequired'>,
): string {
    const details = describeDiscoveredDevice(device);
    return details ? `${name} (${details})` : name;
}

/**
 * Suggests a free name for a device found in the network, e.g. "awtrixng-77b961"
 *
 * @param device - found device (name from mDNS / hostname)
 * @param taken - names which are already used
 */
export function suggestDeviceName(device: Pick<DiscoveredDevice, 'name' | 'id'>, taken: Iterable<string>): string {
    const used = new Set([...taken].map(n => n.toLowerCase()));

    let base = String(device.name || '')
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, '_')
        .replace(/_{2,}/g, '_')
        .replace(/^[_-]+|[_-]+$/g, '');
    if (!base) {
        base = device.id ? `clock_${device.id.slice(-6)}` : 'clock';
    }
    if (RESERVED_DEVICE_NAMES.includes(base)) {
        base = `clock_${base}`;
    }
    base = base.slice(0, 32);

    let name = base;
    for (let i = 2; used.has(name.toLowerCase()); i++) {
        const suffix = `_${i}`;
        name = `${base.slice(0, 32 - suffix.length)}${suffix}`;
    }

    return name;
}

/** One device of the search that is not in the device table yet (row of the list "found devices" in the admin) */
export type FoundDevice = {
    /** checked = move it to the device table with "adopt" */
    adopt: boolean;
    /** suggested name of the folder - may be changed before adopting */
    name: string;
    host: string;
    port: number;
    deviceId: string;
    model: string;
    firmware: string;
};

/** What happened to a device of the search */
export type DiscoveredMatch = {
    /** name of its row in the device table, or the suggested name of a new device */
    name: string;
    device: DiscoveredDevice;
    /** new = not in the table (listed as found device), updated = address or uid changed, known = unchanged */
    status: 'new' | 'updated' | 'known';
};

/**
 * Normalizes the rows of the device table without dropping invalid ones (the admin shows their errors)
 *
 * @param rows - current table (may contain unsaved changes of the admin)
 */
function tableRows(rows: unknown): DeviceConfig[] {
    return (Array.isArray(rows) ? rows : [])
        .filter(row => row && typeof row === 'object')
        .map(row => {
            const entry = row as Record<string, unknown>;
            const port = Number(entry.port);
            return {
                ...entry,
                enabled: entry.enabled !== false,
                name: typeof entry.name === 'string' ? entry.name : '',
                host: typeof entry.host === 'string' ? entry.host : '',
                port: Number.isInteger(port) && port > 0 ? port : DEFAULT_PORT,
                deviceId: typeof entry.deviceId === 'string' ? entry.deviceId : '',
                userName: typeof entry.userName === 'string' ? entry.userName : '',
                // still encrypted - kept as it is
                userPassword: typeof entry.userPassword === 'string' ? entry.userPassword : '',
            };
        });
}

/**
 * Sorts the devices found in the network: a device is known if its uid or its address (host and port) is already
 * in the table. Known devices get the uid (if missing), a changed address (if found by uid), model and firmware.
 * The others are returned as found devices with a suggested name - they are not added to the table.
 *
 * @param rows - current table (may contain unsaved changes of the admin)
 * @param found - result of the search
 */
export function mergeDiscoveredDevices(
    rows: unknown,
    found: ReadonlyArray<DiscoveredDevice>,
): {
    devices: DeviceConfig[];
    /** devices which are not in the table */
    found: FoundDevice[];
    /** every device of the search with the name of its row and what happened */
    matches: DiscoveredMatch[];
} {
    const devices = tableRows(rows);
    const newDevices: FoundDevice[] = [];
    const matches: DiscoveredMatch[] = [];

    // model and firmware are shown in the table - unknown values (e.g. login required) keep the old ones
    const setInfo = (row: DeviceConfig, device: DiscoveredDevice): void => {
        const model = boardName(device.boardType);
        if (model) {
            row.model = model;
        }
        if (device.version) {
            row.firmware = device.version;
        }
    };

    for (const device of found) {
        const byId = device.id ? devices.find(d => normalizeDeviceId(d.deviceId) === device.id) : undefined;
        const byAddress = devices.find(d => d.host === device.host && d.port === device.port);

        if (byId) {
            const changed = byId.host !== device.host || byId.port !== device.port;
            if (changed) {
                byId.host = device.host;
                byId.port = device.port;
            }
            setInfo(byId, device);
            matches.push({ name: byId.name || device.name, device, status: changed ? 'updated' : 'known' });
        } else if (byAddress) {
            const changed = !!device.id && !normalizeDeviceId(byAddress.deviceId);
            if (changed) {
                byAddress.deviceId = device.id;
            }
            setInfo(byAddress, device);
            matches.push({ name: byAddress.name || device.name, device, status: changed ? 'updated' : 'known' });
        } else {
            const name = suggestDeviceName(device, [...devices.map(d => d.name), ...newDevices.map(d => d.name)]);
            newDevices.push({
                adopt: true,
                name,
                host: device.host,
                port: device.port,
                deviceId: device.id,
                model: boardName(device.boardType),
                firmware: device.version ?? '',
            });
            matches.push({ name, device, status: 'new' });
        }
    }

    return { devices, found: newDevices, matches };
}

/**
 * Moves the checked found devices to the device table. Their names must be valid and unique (case is ignored)
 * - otherwise nothing is moved and the errors are returned.
 *
 * @param rows - current device table (may contain unsaved changes of the admin)
 * @param foundRows - list of found devices of the admin (column adopt = move it)
 */
export function adoptFoundDevices(
    rows: unknown,
    foundRows: unknown,
): { devices: DeviceConfig[]; found: FoundDevice[]; adopted: string[]; errors: string[] } {
    const devices = tableRows(rows);
    const found: FoundDevice[] = (Array.isArray(foundRows) ? foundRows : [])
        .filter(row => row && typeof row === 'object')
        .map(row => {
            const entry = row as Record<string, unknown>;
            const port = Number(entry.port);
            return {
                adopt: entry.adopt === true,
                name: typeof entry.name === 'string' ? entry.name.trim() : '',
                host: typeof entry.host === 'string' ? entry.host.trim() : '',
                port: Number.isInteger(port) && port > 0 && port < 65536 ? port : DEFAULT_PORT,
                deviceId: typeof entry.deviceId === 'string' ? entry.deviceId.trim() : '',
                model: typeof entry.model === 'string' ? entry.model : '',
                firmware: typeof entry.firmware === 'string' ? entry.firmware : '',
            };
        });

    const names = new Set(devices.map(d => d.name.trim().toLowerCase()));
    const errors: string[] = [];
    const adopt = found.filter(row => row.adopt);

    for (const row of adopt) {
        const nameError = checkDeviceName(row.name);
        if (nameError) {
            errors.push(nameError);
        } else if (names.has(row.name.toLowerCase())) {
            errors.push(`name "${row.name}" is used more than once`);
        }
        names.add(row.name.toLowerCase());
    }
    if (errors.length) {
        return { devices, found, adopted: [], errors };
    }

    for (const row of adopt) {
        devices.push({
            enabled: true,
            name: row.name,
            host: row.host,
            port: row.port,
            deviceId: row.deviceId,
            userName: '',
            userPassword: '',
            model: row.model,
            firmware: row.firmware,
        });
    }

    return {
        devices,
        found: found.filter(row => !row.adopt),
        adopted: adopt.map(row => row.name),
        errors,
    };
}

/**
 * Resolves the optional parameter "device" of a message (name, comma separated names or a list of names)
 *
 * @param selector - parameter "device" (empty = all enabled devices)
 * @param devices - configured devices
 */
export function resolveTargetDevices(
    selector: unknown,
    devices: ReadonlyArray<Pick<DeviceConfig, 'name' | 'enabled'>>,
): { targets: string[]; error: string | null } {
    let names: string[];

    if (selector === undefined || selector === null || selector === '') {
        names = [];
    } else if (typeof selector === 'string') {
        names = selector.split(',');
    } else if (Array.isArray(selector) && selector.every(n => typeof n === 'string')) {
        names = selector;
    } else {
        return { targets: [], error: 'Parameter "device" must be a name or a list of names' };
    }

    names = [...new Set(names.map(n => n.trim()).filter(Boolean))];

    if (names.length === 0) {
        const targets = devices.filter(d => d.enabled).map(d => d.name);
        return { targets, error: targets.length === 0 ? 'No enabled device configured' : null };
    }

    const unknown = names.filter(n => !devices.some(d => d.name === n));
    if (unknown.length > 0) {
        return {
            targets: [],
            error: `Unknown device: ${unknown.join(', ')} (configured: ${devices.map(d => d.name).join(', ') || '-'})`,
        };
    }

    const disabled = names.filter(n => devices.some(d => d.name === n && !d.enabled));
    if (disabled.length > 0) {
        return { targets: [], error: `Device is disabled: ${disabled.join(', ')}` };
    }

    return { targets: names, error: null };
}

/**
 * An app of the instance configuration is shown on the device if its list of devices is empty or contains the device
 *
 * @param app - row of customApps, historyApps or expertApps
 * @param app.devices - names of the devices (empty = all)
 * @param deviceName - name of the device
 */
export function appMatchesDevice(app: { devices?: unknown }, deviceName: string): boolean {
    // a single name (configuration edited by hand) is accepted as well
    const names = (
        typeof app.devices === 'string' ? app.devices.split(',') : Array.isArray(app.devices) ? app.devices : []
    )
        .map(name => String(name).trim())
        .filter(Boolean);

    return names.length === 0 || names.includes(deviceName);
}
