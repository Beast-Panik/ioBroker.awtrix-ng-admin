import type { AwtrixNg } from '../awtrix-ng';
import type { AppDefinition } from './adapter-config';
import { AppType as AppTypeAbstract } from './app-type/abstract';
import type { AreaContent } from './layout/areas';
import { normalizeAreas } from './layout/areas';

/** Attributes of the state of a content written by scripts */
function inputCommon(content: AreaContent): Partial<ioBroker.StateCommon> {
    switch (content.kind) {
        case 'progress':
            return { type: 'number', role: 'value', def: 0 };
        case 'chart':
            return { type: 'string', role: 'json', def: '[]' };
        default:
            return { type: 'mixed', role: 'text' };
    }
}

/**
 * States for the contents with the source "script" below apps.<app>.<content> - shared by all devices which show the
 * app. Channels and states of removed apps and contents are deleted.
 *
 * @param adapter - adapter instance
 * @param apps - apps of the instance configuration
 */
export async function createAppInputObjects(adapter: AwtrixNg, apps: ReadonlyArray<AppDefinition>): Promise<void> {
    const keep = new Set<string>();

    for (const app of apps) {
        const appNameC = AppTypeAbstract.cleanAppName(String(app?.name ?? ''), adapter.FORBIDDEN_CHARS);
        const contents = normalizeAreas(app?.areas).flatMap(a => a.contents.filter(c => c.source === 'input'));
        if (!appNameC || !contents.length || keep.has(appNameC)) {
            continue;
        }

        if (!keep.size) {
            await adapter.extendObject('apps', {
                type: 'channel',
                common: {
                    name: {
                        en: 'Contents written by scripts (all devices)',
                        de: 'Inhalte aus Skripten (alle Geräte)',
                        ru: 'Содержимое из скриптов (все устройства)',
                        pt: 'Conteúdos de scripts (todos os dispositivos)',
                        nl: 'Inhoud uit scripts (alle apparaten)',
                        fr: 'Contenus des scripts (tous les appareils)',
                        it: 'Contenuti dagli script (tutti i dispositivi)',
                        es: 'Contenidos de scripts (todos los dispositivos)',
                        pl: 'Treści ze skryptów (wszystkie urządzenia)',
                        uk: 'Вміст зі скриптів (усі пристрої)',
                        'zh-cn': '脚本写入的内容（所有设备）',
                    },
                },
                native: {},
            });
        }
        keep.add(appNameC);
        await adapter.extendObject(`apps.${appNameC}`, { type: 'channel', common: { name: app.name }, native: {} });

        for (const content of contents) {
            keep.add(`${appNameC}.${content.id}`);
            await adapter.extendObject(`apps.${appNameC}.${content.id}`, {
                type: 'state',
                common: {
                    name: `${app.name} ${content.id} (${content.kind})`,
                    read: true,
                    write: true,
                    ...inputCommon(content),
                } as ioBroker.StateCommon,
                native: { appInput: content.id },
            });
        }
    }

    const prefix = `${adapter.namespace}.apps.`;
    for (const type of ['state', 'channel'] as const) {
        const rows = await adapter.getObjectViewAsync('system', type, { startkey: prefix, endkey: `${prefix}\u9999` });
        for (const row of rows.rows) {
            if (!keep.has(row.id.substring(prefix.length))) {
                adapter.log.debug(`Deleting ${row.id} (not used by an app anymore)`);
                await adapter.delForeignObjectAsync(row.id);
            }
        }
    }
}
