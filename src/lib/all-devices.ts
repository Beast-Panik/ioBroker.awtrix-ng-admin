/**
 * Objects below <namespace>.all - a write there goes to all enabled devices:
 * - a mirror of the writable states of a device (display, settings, indicators, ...), except the firmware
 * - all.notification.*: a one-time notification for all devices
 */
import type { DeviceObjectTemplate } from './device-objects';
import { DEVICE_OBJECTS } from './device-objects';

/** Folder below the instance (reserved as device name) */
export const ALL_FOLDER = 'all';

/** States of a device which are not mirrored (firmware is installed per device) */
const NOT_MIRRORED = [/^info(\.|$)/, /^device\.firmware(\.|$)/];

/** Option states of the notification for all devices (no own action on write) */
export const ALL_NOTIFICATION_OPTIONS = ['icon', 'textColor', 'durationMs', 'hold', 'wakeup', 'sound'] as const;

function names(
    en: string,
    de: string,
    ru: string,
    pt: string,
    nl: string,
    fr: string,
    it: string,
    es: string,
    pl: string,
    uk: string,
    zh: string,
): ioBroker.StringOrTranslated {
    return { en, de, ru, pt, nl, fr, it, es, pl, uk, 'zh-cn': zh };
}

function notificationState(
    id: string,
    common: Partial<ioBroker.StateCommon> & { name: ioBroker.StringOrTranslated },
): DeviceObjectTemplate {
    return {
        _id: `notification.${id}`,
        type: 'state',
        common: { read: true, write: true, ...common },
        native: {},
    };
}

/** Objects of the notification for all devices (below all.notification) */
export const ALL_NOTIFICATION_OBJECTS: DeviceObjectTemplate[] = [
    notificationState('text', {
        name: names(
            'Text - shows a notification on all devices',
            'Text - zeigt eine Benachrichtigung auf allen Uhren',
            'Текст - показывает уведомление на всех устройствах',
            'Texto - mostra uma notificação em todos os dispositivos',
            'Tekst - toont een melding op alle apparaten',
            'Texte - affiche une notification sur tous les appareils',
            'Testo - mostra una notifica su tutti i dispositivi',
            'Texto - muestra una notificación en todos los dispositivos',
            'Tekst - pokazuje powiadomienie na wszystkich urządzeniach',
            'Текст - показує сповіщення на всіх пристроях',
            '文本 - 在所有设备上显示通知',
        ),
        type: 'string',
        role: 'text',
        def: '',
    }),
    notificationState('icon', {
        name: names(
            'Icon',
            'Symbol',
            'Значок',
            'Ícone',
            'Pictogram',
            'Icône',
            'Icona',
            'Icono',
            'Ikona',
            'Значок',
            '图标',
        ),
        type: 'string',
        role: 'text',
        def: '',
    }),
    notificationState('textColor', {
        name: names(
            'Text color',
            'Textfarbe',
            'Цвет текста',
            'Cor do texto',
            'Tekstkleur',
            'Couleur du texte',
            'Colore del testo',
            'Color del texto',
            'Kolor tekstu',
            'Колір тексту',
            '文字颜色',
        ),
        type: 'string',
        role: 'level.color.rgb',
        def: '',
    }),
    notificationState('durationMs', {
        name: names(
            'Duration (0 = default)',
            'Dauer (0 = Standard)',
            'Длительность (0 = по умолчанию)',
            'Duração (0 = padrão)',
            'Duur (0 = standaard)',
            'Durée (0 = par défaut)',
            'Durata (0 = predefinita)',
            'Duración (0 = predeterminada)',
            'Czas trwania (0 = domyślny)',
            'Тривалість (0 = за замовчуванням)',
            '持续时间（0 = 默认）',
        ),
        type: 'number',
        role: 'level.timer',
        unit: 'ms',
        min: 0,
        def: 0,
    }),
    notificationState('hold', {
        name: names(
            'Keep on screen until dismissed',
            'Anzeigen, bis sie gelöscht wird',
            'Показывать до удаления',
            'Manter no ecrã até ser descartada',
            'Weergeven tot ze wordt verwijderd',
            "Afficher jusqu'à suppression",
            'Mostrare fino alla rimozione',
            'Mostrar hasta que se descarte',
            'Wyświetlaj do usunięcia',
            'Показувати до видалення',
            '保持显示直到关闭',
        ),
        type: 'boolean',
        role: 'switch',
        def: false,
    }),
    notificationState('wakeup', {
        name: names(
            'Show also when the display is off',
            'Auch bei ausgeschalteter Anzeige zeigen',
            'Показывать и при выключенном дисплее',
            'Mostrar também com o ecrã desligado',
            'Ook tonen als het scherm uit is',
            "Afficher aussi quand l'écran est éteint",
            'Mostrare anche a display spento',
            'Mostrar también con la pantalla apagada',
            'Pokazuj także przy wyłączonym ekranie',
            'Показувати й за вимкненого дисплея',
            '显示屏关闭时也显示',
        ),
        type: 'boolean',
        role: 'switch',
        def: false,
    }),
    notificationState('sound', {
        name: names(
            'Sound (name of a stored sound)',
            'Ton (Name eines gespeicherten Tons)',
            'Звук (имя сохранённого звука)',
            'Som (nome de um som guardado)',
            'Geluid (naam van een opgeslagen geluid)',
            "Son (nom d'un son enregistré)",
            'Suono (nome di un suono salvato)',
            'Sonido (nombre de un sonido guardado)',
            'Dźwięk (nazwa zapisanego dźwięku)',
            'Звук (назва збереженого звуку)',
            '声音（已存储声音的名称）',
        ),
        type: 'string',
        role: 'text',
        def: '',
    }),
    notificationState('json', {
        name: names(
            'Notification as JSON (all options) - shows it on all devices',
            'Benachrichtigung als JSON (alle Optionen) - zeigt sie auf allen Uhren',
            'Уведомление в формате JSON (все параметры) - показывает его на всех устройствах',
            'Notificação em JSON (todas as opções) - mostra-a em todos os dispositivos',
            'Melding als JSON (alle opties) - toont deze op alle apparaten',
            'Notification en JSON (toutes les options) - affichée sur tous les appareils',
            'Notifica come JSON (tutte le opzioni) - mostrata su tutti i dispositivi',
            'Notificación como JSON (todas las opciones) - se muestra en todos los dispositivos',
            'Powiadomienie jako JSON (wszystkie opcje) - pokazuje je na wszystkich urządzeniach',
            'Сповіщення як JSON (усі параметри) - показує його на всіх пристроях',
            'JSON 格式的通知（所有选项）- 在所有设备上显示',
        ),
        type: 'string',
        role: 'json',
        def: '',
    }),
];

/**
 * States of a device which are mirrored below all (writable, not the firmware) with their channels and folders
 *
 * @param template - objects of a device
 */
export function mirroredObjects(
    template: ReadonlyArray<DeviceObjectTemplate> = DEVICE_OBJECTS,
): DeviceObjectTemplate[] {
    const states = template.filter(
        o => o.type === 'state' && o.common.write === true && !NOT_MIRRORED.some(re => re.test(o._id)),
    );
    const parents = new Set<string>();
    for (const state of states) {
        const parts = state._id.split('.');
        for (let i = 1; i < parts.length; i++) {
            parents.add(parts.slice(0, i).join('.'));
        }
    }

    return template.filter(o => (o.type === 'state' ? states.includes(o) : parents.has(o._id)));
}

/**
 * All objects below <namespace>.all (ids relative to the folder)
 */
export function allDeviceObjects(): DeviceObjectTemplate[] {
    const objects = mirroredObjects();
    if (!objects.some(o => o._id === 'notification')) {
        objects.push({ _id: 'notification', type: 'channel', common: { name: 'Notification' }, native: {} });
    }
    return [...objects, ...ALL_NOTIFICATION_OBJECTS];
}

/**
 * Notification for all devices from the text and the option states (empty options are left out)
 *
 * @param text - text of the notification
 * @param options - values of the option states (icon, textColor, durationMs, hold, wakeup, sound)
 */
export function buildAllNotification(text: string, options: Record<string, unknown>): Record<string, unknown> {
    const notification: Record<string, unknown> = { text };

    if (typeof options.icon === 'string' && options.icon.trim()) {
        notification.icon = options.icon.trim();
    }
    if (typeof options.textColor === 'string' && options.textColor.trim()) {
        notification.textColor = options.textColor.trim();
    }
    const durationMs = Number(options.durationMs);
    if (Number.isFinite(durationMs) && durationMs > 0) {
        notification.durationMs = Math.round(durationMs);
    }
    if (options.hold === true) {
        notification.hold = true;
    }
    if (options.wakeup === true) {
        notification.wakeup = true;
    }
    if (typeof options.sound === 'string' && options.sound.trim()) {
        notification.sound = options.sound.trim();
    }

    return notification;
}
