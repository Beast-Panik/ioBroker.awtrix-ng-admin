/**
 * Finds Awtrix NG devices in the local network.
 *
 * The firmware announces itself in two ways:
 * - mDNS: the service `_awtrixng._tcp` with the TXT records `id` (Wi-Fi MAC, lower case without colons), `name`
 *   and `type`. Many routers forward mDNS between subnets, so this is the main way.
 * - UDP: the text `FIND_AWTRIXNG` sent as a broadcast to port 4210 is answered to port 4211 with `hostname[:port]`.
 *   Broadcasts stay in their subnet - this is the fallback for networks without mDNS.
 *
 * Every candidate is asked for `GET /api/v1/device`, which confirms it and gives uid, version and board type.
 */

import * as dgram from 'node:dgram';
import { isIPv4 } from 'node:net';
import * as os from 'node:os';
import { AwtrixApiError, AwtrixClient } from 'awtrix-ng-api';
import { Bonjour, type Service } from 'bonjour-service';

export const MDNS_SERVICE_TYPE = 'awtrixng';
export const UDP_DISCOVERY_PORT = 4210;
export const UDP_REPLY_PORT = 4211;
const UDP_REQUEST = 'FIND_AWTRIXNG';

export const DEFAULT_DISCOVERY_TIMEOUT_MS = 3000;
const DEFAULT_HTTP_TIMEOUT_MS = 2000;

export type DiscoverySource = 'mdns' | 'udp';

export interface DiscoveredDevice {
    /** uid of the device (Wi-Fi MAC, lower case without colons) - empty if unknown */
    id: string;
    /** hostname of the device, e.g. awtrixng-a1b2c3 */
    name: string;
    /** IPv4 address */
    host: string;
    port: number;
    version?: string;
    boardType?: string;
    /** the device answered GET /api/v1/device (also with 401) */
    reachable: boolean;
    /** the device asks for username / password */
    authRequired: boolean;
    sources: DiscoverySource[];
}

export interface DiscoveryOptions {
    /** how long to wait for announcements (ms) */
    timeoutMs?: number;
    /** timeout of the HTTP check of each device (ms) */
    httpTimeoutMs?: number;
    /** credentials for the HTTP check (devices with web login) */
    auth?: { username: string; password: string };
    log?: { debug(message: string): void };
}

interface Candidate {
    id: string;
    name: string;
    host: string;
    port: number;
    sources: Set<DiscoverySource>;
}

type AddCandidate = (candidate: Omit<Candidate, 'sources'> & { source: DiscoverySource }) => void;

/**
 * The uid in the form the device reports it: lower case hex digits, no separators (a4cf12b3c4d5).
 * Accepts a MAC address with colons or dashes too.
 *
 * @param id uid, MAC address or anything else
 */
export function normalizeDeviceId(id: unknown): string {
    return typeof id === 'string' ? id.toLowerCase().replace(/[^0-9a-f]/g, '') : '';
}

/**
 * Directed broadcast address of an interface, e.g. 192.168.1.255 for 192.168.1.42 / 255.255.255.0
 *
 * @param address IPv4 address of the interface
 * @param netmask IPv4 netmask of the interface
 */
export function directedBroadcast(address: string, netmask: string): string {
    const a = address.split('.').map(Number);
    const m = netmask.split('.').map(Number);
    return a.map((octet, i) => (octet | (~m[i] & 255)) & 255).join('.');
}

function broadcastTargets(): string[] {
    const targets = new Set<string>(['255.255.255.255']);
    for (const addresses of Object.values(os.networkInterfaces())) {
        for (const iface of addresses ?? []) {
            if (iface.family !== 'IPv4' || iface.internal || !iface.netmask) {
                continue;
            }
            const broadcast = directedBroadcast(iface.address, iface.netmask);
            if (broadcast !== iface.address) {
                targets.add(broadcast);
            }
        }
    }
    return [...targets];
}

function browseMdns(timeoutMs: number, add: AddCandidate, log?: DiscoveryOptions['log']): Promise<void> {
    return new Promise(resolve => {
        let bonjour: Bonjour;
        try {
            bonjour = new Bonjour(undefined, (error: unknown) =>
                log?.debug(`[discovery] mDNS error: ${String(error)}`),
            );
        } catch (error) {
            log?.debug(`[discovery] mDNS not available: ${error}`);
            resolve();
            return;
        }

        const onUp = (service: Service): void => {
            const txt = (service.txt ?? {}) as Record<string, unknown>;
            const host = service.addresses?.find(address => isIPv4(address)) ?? service.referer?.address;
            if (!host || !isIPv4(host)) {
                log?.debug(`[discovery] mDNS: ${service.name} without IPv4 address`);
                return;
            }
            add({
                id: normalizeDeviceId(txt.id),
                name: typeof txt.name === 'string' && txt.name ? txt.name : service.name,
                host,
                port: service.port || 80,
                source: 'mdns',
            });
        };

        const browser = bonjour.find({ type: MDNS_SERVICE_TYPE, protocol: 'tcp' }, onUp);

        // Ask a second time - a single query may get lost on Wi-Fi
        const requery = setTimeout(() => browser.update(), Math.min(1000, timeoutMs / 2));

        setTimeout(() => {
            clearTimeout(requery);
            try {
                browser.stop();
                bonjour.destroy();
            } catch (error) {
                log?.debug(`[discovery] mDNS cleanup failed: ${error}`);
            }
            resolve();
        }, timeoutMs);
    });
}

function searchUdp(timeoutMs: number, add: AddCandidate, log?: DiscoveryOptions['log']): Promise<void> {
    return new Promise(resolve => {
        const socket = dgram.createSocket({ type: 'udp4', reuseAddr: true });
        let finished = false;
        const pending: { timer?: NodeJS.Timeout } = {};

        const finish = (): void => {
            if (finished) {
                return;
            }
            finished = true;
            clearTimeout(pending.timer);
            try {
                socket.close();
            } catch {
                // already closed
            }
            resolve();
        };
        pending.timer = setTimeout(finish, timeoutMs);

        socket.on('error', error => {
            log?.debug(`[discovery] UDP error: ${error.message}`);
            finish();
        });

        socket.on('message', (message, remote) => {
            // Answer: "hostname" or "hostname:port" (port only if it is not 80)
            const reply = message.toString('utf8').trim();
            const match = /^([\w.-]{1,64})(?::(\d{1,5}))?$/.exec(reply);
            if (!match || reply === UDP_REQUEST || !isIPv4(remote.address)) {
                return;
            }
            add({
                id: '',
                name: match[1],
                host: remote.address,
                port: Number(match[2]) || 80,
                source: 'udp',
            });
        });

        socket.bind(UDP_REPLY_PORT, () => {
            try {
                socket.setBroadcast(true);
            } catch (error) {
                log?.debug(`[discovery] UDP broadcast not allowed: ${error}`);
                finish();
                return;
            }
            const request = Buffer.from(UDP_REQUEST);
            for (const target of broadcastTargets()) {
                socket.send(request, UDP_DISCOVERY_PORT, target, error => {
                    if (error) {
                        log?.debug(`[discovery] UDP request to ${target} failed: ${error.message}`);
                    }
                });
            }
        });
    });
}

async function checkCandidate(candidate: Candidate, options: DiscoveryOptions): Promise<DiscoveredDevice> {
    const device: DiscoveredDevice = {
        id: candidate.id,
        name: candidate.name,
        host: candidate.host,
        port: candidate.port,
        reachable: false,
        authRequired: false,
        sources: [...candidate.sources].sort(),
    };

    try {
        const client = new AwtrixClient({
            host: candidate.host,
            port: candidate.port,
            timeout: options.httpTimeoutMs ?? DEFAULT_HTTP_TIMEOUT_MS,
            auth: options.auth,
        });
        const state = await client.device.get();

        device.reachable = true;
        device.id = normalizeDeviceId(state.uid) || device.id;
        device.name = state.hostname || device.name;
        device.version = state.version;
        device.boardType = String(state.boardType);
    } catch (error) {
        if (error instanceof AwtrixApiError && error.isUnauthorized) {
            device.reachable = true;
            device.authRequired = true;
        } else {
            options.log?.debug(`[discovery] ${candidate.host}:${candidate.port} does not answer: ${error}`);
        }
    }

    return device;
}

/**
 * Searches Awtrix NG devices with mDNS and UDP at the same time and checks each one over HTTP.
 * Takes about timeoutMs plus the HTTP check (parallel for all devices).
 *
 * @param options timeouts, credentials and logger
 */
export async function discoverDevices(options: DiscoveryOptions = {}): Promise<DiscoveredDevice[]> {
    const timeoutMs = options.timeoutMs ?? DEFAULT_DISCOVERY_TIMEOUT_MS;
    const candidates = new Map<string, Candidate>();

    const add: AddCandidate = ({ source, ...found }) => {
        const key = `${found.host}:${found.port}`;
        const known = candidates.get(key);
        if (known) {
            known.id = known.id || found.id;
            known.name = known.name || found.name;
            known.sources.add(source);
        } else {
            candidates.set(key, { ...found, sources: new Set([source]) });
            options.log?.debug(`[discovery] ${source}: ${found.name} at ${key}`);
        }
    };

    await Promise.all([browseMdns(timeoutMs, add, options.log), searchUdp(timeoutMs, add, options.log)]);

    const checked = await Promise.all([...candidates.values()].map(candidate => checkCandidate(candidate, options)));

    // A device may have answered under one address only, but keep it once per uid anyway
    const byId = new Map<string, DiscoveredDevice>();
    const result: DiscoveredDevice[] = [];
    for (const device of checked) {
        const known = device.id ? byId.get(device.id) : undefined;
        if (known) {
            known.sources = [...new Set([...known.sources, ...device.sources])].sort();
            continue;
        }
        if (device.id) {
            byId.set(device.id, device);
        }
        result.push(device);
    }

    return result.sort((a, b) => a.name.localeCompare(b.name) || a.host.localeCompare(b.host));
}
