/**
 * "Show on clock" of the app editor: renders the (not yet saved) areas with the current values on a device, shows them
 * as notification for a moment and reads the pixels of the display.
 */
import { AppType as AppTypeAbstract } from '../app-type/abstract';
import type { AwtrixDevice } from '../device';
import { normalizeAreas } from './areas';
import { AreaPage } from './page';

/** Name of the preview notification */
export const PREVIEW_NOTIFICATION = 'app-preview';

/** The preview stays on the display for this time */
const PREVIEW_DURATION_MS = 10_000;

export interface PreviewResult {
    width: number;
    height: number;
    /** pixels row by row, 0xRRGGBB */
    pixels: number[];
    warnings: string[];
}

const sleep = (ms: number): Promise<void> => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Shows the areas on the device and reads the display
 *
 * @param device - device
 * @param app - app of the editor
 * @param app.name - name of the app (values written by scripts)
 * @param app.areas - areas of the app
 * @param app.background - background color
 * @param app.timer - settings of the timer
 */
export async function previewApp(
    device: AwtrixDevice,
    app: { name?: string; areas: unknown; background?: string; timer?: unknown },
): Promise<PreviewResult> {
    const client = device.getConnectedClient();
    if (!client) {
        throw new Error('API is not connected (device offline ?)');
    }

    const page = new AreaPage(device, normalizeAreas(app.areas), app.background, app.timer);
    await page.binding.init(false);

    const appNameC = AppTypeAbstract.cleanAppName(app.name ?? '', device.FORBIDDEN_CHARS);
    if (appNameC) {
        for (const id of page.inputIds()) {
            const state = await device.getForeignStateAsync(`${device.adapter.namespace}.apps.${appNameC}.${id}`);
            page.binding.inputs.set(id, state?.val ?? undefined);
        }
    }

    if (page.timer) {
        // not subscribed if no saved app has a timer
        await device.adapter.alexaTimers.read();
    }
    const { payload, error, warnings } = await page.render(Date.now(), true);
    if (!payload) {
        throw new Error(error ?? 'unable to render the app');
    }

    await client.notifications.send({
        ...payload,
        name: PREVIEW_NOTIFICATION,
        durationMs: PREVIEW_DURATION_MS,
        stack: false,
        wakeup: true,
    });
    await sleep(900);
    const screen = await client.display.getScreen();

    return { width: screen.width, height: screen.height, pixels: Array.from(screen.pixels), warnings };
}
