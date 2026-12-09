/**
 * One live value of a device in the device table of the instance configuration: status (info.connection), model
 * (meta.model) or firmware (meta.version). Unlike the column type "state" of json-config it does not need the object:
 * the states of a device that was just added appear as soon as the instance reached it, without reloading the page.
 */
import { html, nothing, render } from 'lit/html.js';
import { IobWebComponent, defineWebComponent } from '@iobroker/web-components/element';
import { adapterInstance } from './instance';

type Field = 'connection' | 'model' | 'version';

type DeviceStateSettings = {
    /** instance of the adapter, e.g. awtrix-ng-admin.0 */
    instance?: string;
    /** name of the device (folder below the instance) */
    device?: string;
    /** the value to show */
    field?: Field;
};

const PATHS: Record<Field, string> = {
    connection: 'info.connection',
    model: 'meta.model',
    version: 'meta.version',
};

const ONLINE: Record<string, [string, string]> = {
    en: ['online', 'offline'],
    de: ['online', 'offline'],
    ru: ['онлайн', 'офлайн'],
    fr: ['en ligne', 'hors ligne'],
    es: ['en línea', 'sin conexión'],
    uk: ['онлайн', 'офлайн'],
    'zh-cn': ['在线', '离线'],
};

const STYLE = `
:host { display: block; height: 100%; }
.value { display: flex; align-items: center; height: 100%; font-family: var(--iob-font-family, inherit); font-size: 14px;
    color: var(--iob-text, inherit); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.online { color: #4caf50; }
.offline { opacity: 0.6; }
`;

class AwtrixDeviceState extends IobWebComponent<DeviceStateSettings> {
    public constructor() {
        super();
        this.attachShadow({ mode: 'open' });
    }

    /** ID of the shown state, null without a device name */
    #stateId(settings: DeviceStateSettings): string | null {
        const device = String(settings.device ?? '').trim();
        if (!device) {
            return null;
        }
        const field: Field = settings.field && settings.field in PATHS ? settings.field : 'connection';
        return `${adapterInstance(settings.instance)}.${device}.${PATHS[field]}`;
    }

    protected override getStateIds(settings: DeviceStateSettings): (string | null)[] {
        return [this.#stateId(settings)];
    }

    protected override render(): void {
        if (!this.shadowRoot) {
            return;
        }
        const id = this.#stateId(this.settings);
        const val = id ? this.states[id]?.val : undefined;
        let content: unknown = nothing;
        if (val !== undefined && val !== null && val !== '') {
            if (this.settings.field === 'connection' || !this.settings.field) {
                const [online, offline] = ONLINE[this.systemLang] ?? ONLINE.en;
                content = val
                    ? html`<span class="online">${online}</span>`
                    : html`<span class="offline">${offline}</span>`;
            } else {
                content = String(val);
            }
        }
        render(
            html`<style>
                    ${STYLE}
                </style>
                <div class="value">${content}</div>`,
            this.shadowRoot,
        );
    }
}

defineWebComponent('awtrix-device-state', AwtrixDeviceState);
