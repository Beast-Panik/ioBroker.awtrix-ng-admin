/**
 * Preview of the layout editor: renders a (not yet saved) layout with the current values on a device, shows it as
 * held notification and reads the pixels of the display.
 */
import type { NotificationPayload } from 'awtrix-ng-api';
import type { AwtrixDevice } from '../device';
import { AppType as AppTypeAbstract } from '../app-type/abstract';
import { LayoutBinding, formatNumber, historyCharts } from './bindings';
import type { AppLayout } from './model';
import { normalizeLayout, parseSizeKey } from './model';
import { pickVariant, renderLayout } from './render';
import type { AppValues } from './resolve';
import { resolveElement } from './resolve';

/** Name of the preview notification (dismissed after reading the display) */
export const PREVIEW_NOTIFICATION = 'layout-preview';

/** Values for elements with the source "app" if the app is not (yet) shown on the device */
export const SAMPLE_APP_VALUES: Required<Pick<AppValues, 'text' | 'value' | 'unit' | 'chart'>> = {
    text: '21.5°C',
    value: 50,
    unit: '°C',
    chart: [3, 5, 4, 8, 6, 9, 7, 10, 6, 4, 5, 8, 7, 9, 11, 10],
};

export interface PreviewResult {
    width: number;
    height: number;
    /** pixels row by row, 0xRRGGBB */
    pixels: number[];
    /** shown variant, e.g. 32x8 */
    variant: string;
    /** offset of a centered smaller variant */
    offset: [number, number];
    warnings: string[];
    /** payload sent to the device */
    payload: NotificationPayload;
}

const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Shows the layout on the device and reads the display
 *
 * @param device - device
 * @param rawLayout - layout of the editor
 * @param options - app of the layout (values of the source "app" and inputs), variant to show (default: the one
 *   the device would choose)
 * @param options.app - name of the app
 * @param options.variant - size key of the variant
 */
export async function previewLayout(
    device: AwtrixDevice,
    rawLayout: unknown,
    options: { app?: string; variant?: string },
): Promise<PreviewResult> {
    const client = device.getConnectedClient();
    if (!client) {
        throw new Error('API is not connected (device offline ?)');
    }
    const display = device.getDisplayInfo();
    if (!display) {
        throw new Error('size of the display is unknown');
    }

    let layout: AppLayout = normalizeLayout(rawLayout);
    if (options.variant) {
        const size = parseSizeKey(options.variant);
        const variant = layout.variants[options.variant];
        if (!size || !variant) {
            throw new Error(`the layout has no variant ${options.variant}`);
        }
        if (size.width > display.width || size.height > display.height) {
            throw new Error(
                `the variant ${options.variant} does not fit on the display (${display.width}x${display.height})`,
            );
        }
        layout = { version: layout.version, variants: { [options.variant]: variant } };
    }

    const picked = pickVariant(layout, display);
    if (!picked) {
        throw new Error(`No layout for ${display.width}x${display.height} pixels (or smaller)`);
    }

    const binding = new LayoutBinding(device, layout);
    await binding.init(false);
    await binding.refreshHistory(historyCharts(picked.variant.elements), true);

    const appValues: AppValues = { ...SAMPLE_APP_VALUES };
    if (options.app) {
        // inputs of expert apps
        const appNameC = AppTypeAbstract.cleanAppName(options.app, device.FORBIDDEN_CHARS);
        for (const element of picked.variant.elements) {
            if ('source' in element && element.source === 'input') {
                const state = await device.getForeignStateAsync(
                    `${device.adapter.namespace}.apps.${appNameC}.layout.${element.id}`,
                );
                binding.inputs.set(element.id, state?.val ?? undefined);
            }
        }

        const values = device.findUserApp(options.app)?.currentAppValues();
        for (const [key, value] of Object.entries(values ?? {})) {
            if (value !== undefined) {
                (appValues as Record<string, unknown>)[key] = value;
            }
        }
    }

    const ctx = binding.context(appValues, (value, decimals) => formatNumber(device, value, decimals));
    const resolved = picked.variant.elements.map(element => resolveElement(element, ctx));
    const { payload, warnings } = renderLayout(picked, resolved, display);

    const notification = {
        ...payload,
        name: PREVIEW_NOTIFICATION,
        hold: true,
        stack: false,
        wakeup: true,
    } as NotificationPayload;

    await client.notifications.send(notification);
    try {
        await sleep(900);
        const screen = await client.display.getScreen();

        return {
            width: screen.width,
            height: screen.height,
            pixels: Array.from(screen.pixels),
            variant: picked.key,
            offset: [picked.dx, picked.dy],
            warnings: [...binding.errors(), ...warnings],
            payload: notification,
        };
    } finally {
        await client.notifications.dismissByName(PREVIEW_NOTIFICATION).catch(() => undefined);
    }
}
