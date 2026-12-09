import type { AppInfo, AwtrixClient, ClassicAppPayload, PayloadTiming } from 'awtrix-ng-api';
import type { AwtrixNg } from '../../../awtrix-ng';
import type { AwtrixDevice } from '../../device';
import type { ExpertApp } from '../../adapter-config';
import type { LayoutElement } from '../../layout/model';
import { hasLayout, normalizeLayout } from '../../layout/model';
import type { AppValues } from '../../layout/resolve';
import { AppType as UserAppType } from '../user';

// eslint-disable-next-line @typescript-eslint/no-namespace
export namespace AppType {
    export class Expert extends UserAppType.UserApp {
        private appDefinition: ExpertApp;
        private appStates: { [key: string]: ioBroker.StateValue };
        private refreshTimeout: ioBroker.Timeout | undefined;
        private baseObject: ClassicAppPayload;

        public constructor(apiClient: AwtrixClient, device: AwtrixDevice, definition: ExpertApp) {
            super(apiClient, device, definition);

            this.appDefinition = definition;
            this.appStates = {};
            this.refreshTimeout = undefined;
            this.baseObject = {};
        }

        public override getDescription(): string {
            return 'expert';
        }

        public override getIconForObjectTree(): string {
            return 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgNTEyIj48IS0tIUZvbnQgQXdlc29tZSBGcmVlIDYuNy4yIGJ5IEBmb250YXdlc29tZSAtIGh0dHBzOi8vZm9udGF3ZXNvbWUuY29tIExpY2Vuc2UgLSBodHRwczovL2ZvbnRhd2Vzb21lLmNvbS9saWNlbnNlL2ZyZWUgQ29weXJpZ2h0IDIwMjUgRm9udGljb25zLCBJbmMuLS0+PHBhdGggZD0iTTk2IDEyOGExMjggMTI4IDAgMSAxIDI1NiAwQTEyOCAxMjggMCAxIDEgOTYgMTI4ek0wIDQ4Mi4zQzAgMzgzLjggNzkuOCAzMDQgMTc4LjMgMzA0bDkxLjQgMEMzNjguMiAzMDQgNDQ4IDM4My44IDQ0OCA0ODIuM2MwIDE2LjQtMTMuMyAyOS43LTI5LjcgMjkuN0wyOS43IDUxMkMxMy4zIDUxMiAwIDQ5OC43IDAgNDgyLjN6TTUwNCAzMTJsMC02NC02NCAwYy0xMy4zIDAtMjQtMTAuNy0yNC0yNHMxMC43LTI0IDI0LTI0bDY0IDAgMC02NGMwLTEzLjMgMTAuNy0yNCAyNC0yNHMyNCAxMC43IDI0IDI0bDAgNjQgNjQgMGMxMy4zIDAgMjQgMTAuNyAyNCAyNHMtMTAuNyAyNC0yNCAyNGwtNjQgMCAwIDY0YzAgMTMuMy0xMC43IDI0LTI0IDI0cy0yNC0xMC43LTI0LTI0eiIvPjwvc3ZnPg==';
        }

        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        public override async init(appInfo?: AppInfo): Promise<void> {
            const appName = this.getName();

            // Input states are shared by all devices (below the instance, not below the device)
            const inputPrefix = this.getInputPrefix();
            const appObjects = await this.device.getObjectViewAsync('system', 'state', {
                startkey: `${inputPrefix}.`,
                endkey: `${inputPrefix}.\u9999`,
            });

            // Find all input states
            for (const appObj of appObjects.rows) {
                if (appObj.value.type === 'state') {
                    const appState = await this.device.getForeignStateAsync(appObj.id);

                    if (appState) {
                        if (appObj.value?.native?.layoutElement) {
                            this.layoutBinding?.inputs.set(appObj.value.native.layoutElement, appState.val);
                        } else if (appObj.value?.native?.attribute) {
                            this.appStates[appObj.value.native.attribute] = appState.val;
                        } else if (appObj.value?.native?.isBaseObject) {
                            try {
                                this.baseObject = JSON.parse(appState.val as string);
                            } catch (err) {
                                this.device.log.error(
                                    `[init] Failed to parse base object for expert app "${appName}": ${appState.val} (${err})`,
                                );
                            }
                        }
                    }
                }
            }

            this.device.log.debug(
                `[initExpertApp] current states of app "${appName}": ${JSON.stringify(this.appStates)}`,
            );

            await super.init();
        }

        protected override getAppValues(): AppValues {
            const progress = this.appStates.progress;

            return {
                text: typeof this.appStates.text === 'string' ? this.appStates.text : undefined,
                color: typeof this.appStates.textColor === 'string' ? this.appStates.textColor : undefined,
                icon: typeof this.appStates.icon === 'string' ? this.appStates.icon : undefined,
                value: typeof progress === 'number' && Number.isFinite(progress) ? progress : undefined,
            };
        }

        protected override getLayoutTiming(): PayloadTiming {
            const timing: PayloadTiming = { ...this.getLifetimeOptions() };

            if (typeof this.appStates.durationMs === 'number' && this.appStates.durationMs > 0) {
                timing.durationMs = this.appStates.durationMs;
            }

            return timing;
        }

        public override async refresh(): Promise<boolean> {
            if (this.hasLayout()) {
                return (await super.refresh()) ? this.refreshLayout() : false;
            }

            let refreshed = false;

            if (await super.refresh()) {
                this.device.log.debug(
                    `[refresh] Refreshing app with values "${this.appDefinition.name}": ${JSON.stringify(this.appStates)}`,
                );

                const app: ClassicAppPayload = {
                    ...this.getLifetimeOptions(), // can be overwritten by base object
                    ...this.baseObject,
                    text: typeof this.appStates.text === 'string' ? this.appStates.text : '',
                    textCase: 'asTyped', // show as sent
                    textColor: typeof this.appStates.textColor === 'string' ? this.appStates.textColor : '#FFFFFF',
                    backgroundColor:
                        typeof this.appStates.background === 'string' ? this.appStates.background : '#000000',
                    icon: typeof this.appStates.icon === 'string' ? this.appStates.icon : '',
                    scroll: {
                        speed: typeof this.appStates.scrollSpeed === 'number' ? this.appStates.scrollSpeed : 100,
                    },
                };

                if (
                    this.appStates.durationMs &&
                    typeof this.appStates.durationMs === 'number' &&
                    this.appStates.durationMs > 0
                ) {
                    app.durationMs = this.appStates.durationMs;
                }

                if (
                    this.appStates.overlay &&
                    typeof this.appStates.overlay === 'string' &&
                    this.appStates.overlay !== 'none'
                ) {
                    if (this.device.getWeatherOverlays().includes(this.appStates.overlay)) {
                        app.overlay = this.appStates.overlay;
                    }
                }

                if (this.appStates.progress && typeof this.appStates.progress === 'number') {
                    if (this.appStates.progress >= 0 && this.appStates.progress <= 100) {
                        app.progress = this.appStates.progress;

                        // colors
                        app.progressColor =
                            typeof this.appStates.progressColor === 'string' ? this.appStates.progressColor : '#00FF00';
                        app.progressTrackColor =
                            typeof this.appStates.progressTrackColor === 'string'
                                ? this.appStates.progressTrackColor
                                : '#FFFFFF';
                    }
                }

                await this.pushApp(app, 'expert app');

                refreshed = true;
                this.scheduleKeepAlive();
            }

            return refreshed;
        }

        /**
         * Id of the channel with the input states of the app, e.g. awtrix-ng-admin.0.apps.weather
         */
        private getInputPrefix(): string {
            return `${this.device.adapter.namespace}.apps.${this.getNameClean()}`;
        }

        /**
         * Creates the input states of an expert app below the instance (apps.<app>.*) - shared by all devices.
         * Called by the adapter, which also acknowledges the values.
         *
         * @param adapter - adapter instance
         * @param appNameC - clean name of the app
         * @param overlays - available weather overlays
         */
        public static async createInputObjects(
            adapter: AwtrixNg,
            appNameC: string,
            overlays: Array<string>,
        ): Promise<void> {
            await adapter.extendObject(`apps.${appNameC}.baseObject`, {
                type: 'state',
                common: {
                    name: {
                        en: 'Base object',
                        de: 'Basisobjekt',
                        ru: 'Базовый объект',
                        pt: 'Objeto base',
                        nl: 'Basisobject',
                        fr: 'Objet de base',
                        it: 'Oggetto di base',
                        es: 'Objeto de base',
                        pl: 'Obiekt bazowy',
                        uk: "Об'єкт бази",
                        'zh-cn': '基准对象',
                    },
                    type: 'string',
                    role: 'json',
                    read: true,
                    write: true,
                    def: '{}',
                },
                native: {
                    isBaseObject: true,
                },
            });

            await adapter.extendObject(`apps.${appNameC}.text`, {
                type: 'state',
                common: {
                    name: {
                        en: 'Text',
                        de: 'Text',
                        ru: 'Текст',
                        pt: 'Texto',
                        nl: 'Text',
                        fr: 'Texte',
                        it: 'Testo',
                        es: 'Texto',
                        pl: 'Tekst',
                        uk: 'Головна',
                        'zh-cn': '案文',
                    },
                    type: 'string',
                    role: 'text',
                    read: true,
                    write: true,
                    def: '',
                },
                native: {
                    attribute: 'text',
                },
            });

            await adapter.extendObject(`apps.${appNameC}.textColor`, {
                type: 'state',
                common: {
                    name: {
                        en: 'Text color',
                        de: 'Textfarbe',
                        ru: 'Текстовый цвет',
                        pt: 'Cor do texto',
                        nl: 'Tekstkleur',
                        fr: 'Couleur du texte',
                        it: 'Colore del testo',
                        es: 'Color de texto',
                        pl: 'Kolor tekstu',
                        uk: 'Колір тексту',
                        'zh-cn': '文本颜色',
                    },
                    type: 'string',
                    role: 'level.color.rgb',
                    read: true,
                    write: true,
                    def: '#FFFFFF',
                },
                native: {
                    attribute: 'textColor',
                },
            });

            await adapter.extendObject(`apps.${appNameC}.backgroundColor`, {
                type: 'state',
                common: {
                    name: {
                        en: 'Background color',
                        de: 'Hintergrundfarbe',
                        ru: 'Фоновый цвет',
                        pt: 'Cor de fundo',
                        nl: 'Achtergrondkleur',
                        fr: 'Couleur de fond',
                        it: 'Colore dello sfondo',
                        es: 'Color de fondo',
                        pl: 'Kolor tła',
                        uk: 'Колір фону',
                        'zh-cn': '背景颜色',
                    },
                    type: 'string',
                    role: 'level.color.rgb',
                    read: true,
                    write: true,
                    def: '#000000',
                },
                native: {
                    attribute: 'background',
                },
            });

            await adapter.extendObject(`apps.${appNameC}.icon`, {
                type: 'state',
                common: {
                    name: {
                        en: 'Icon',
                        de: 'Symbol',
                        ru: 'Имя',
                        pt: 'Ícone',
                        nl: 'Icoon',
                        fr: 'Icône',
                        it: 'Icona',
                        es: 'Icono',
                        pl: 'Ikona',
                        uk: 'значок',
                        'zh-cn': '图标',
                    },
                    type: 'string',
                    role: 'text',
                    read: true,
                    write: true,
                    def: '',
                },
                native: {
                    attribute: 'icon',
                },
            });

            await adapter.extendObject(`apps.${appNameC}.durationMs`, {
                type: 'state',
                common: {
                    name: {
                        en: 'Duration',
                        de: 'Dauer',
                        ru: 'Продолжительность',
                        pt: 'Duração',
                        nl: 'Duur',
                        fr: 'Durée',
                        it: 'Durata',
                        es: 'Duración',
                        pl: 'Czas trwania',
                        uk: 'Тривалість',
                        'zh-cn': '时长',
                    },
                    type: 'number',
                    role: 'level.timer',
                    read: true,
                    write: true,
                    def: 0,
                    unit: 'ms',
                },
                native: {
                    attribute: 'durationMs',
                },
            });

            await adapter.extendObject(`apps.${appNameC}.overlay`, {
                type: 'state',
                common: {
                    name: {
                        en: 'Weather style',
                        de: 'Wetter-Stil',
                        ru: 'Стиль погоды',
                        pt: 'Estilo meteorológico',
                        nl: 'Weerstijl',
                        fr: 'Style météo',
                        it: 'Stile meteorologico',
                        es: 'Estilo meteorológico',
                        pl: 'Styl pogodowy',
                        uk: 'Стиль погоди',
                        'zh-cn': 'Weather style',
                    },
                    type: 'string',
                    role: 'text',
                    read: true,
                    write: true,
                    def: 'none',
                    states: ((overlays: Array<string>) => {
                        return Object.fromEntries(overlays.map(item => [item, item]));
                    })(overlays),
                },
                native: {
                    attribute: 'overlay',
                },
            });

            await adapter.extendObject(`apps.${appNameC}.scrollSpeed`, {
                type: 'state',
                common: {
                    name: {
                        en: 'Scroll speed',
                        de: 'Scrollgeschwindigkeit',
                        ru: 'Скорость свитка',
                        pt: 'Velocidade de rolagem',
                        nl: 'Schuifsnelheid',
                        fr: 'Vitesse de défilement',
                        it: 'Velocità di scorrimento',
                        es: 'Velocidad de desplazamiento',
                        pl: 'Przewiń prędkość',
                        uk: 'Швидкість прокрутки',
                        'zh-cn': '滚动速度',
                    },
                    type: 'number',
                    role: 'level.timer',
                    read: true,
                    write: true,
                    def: 100,
                    unit: '%',
                    min: 0,
                    max: 100,
                },
                native: {
                    attribute: 'scrollSpeed',
                },
            });

            await adapter.extendObject(`apps.${appNameC}.progress`, {
                type: 'folder',
                common: {
                    name: {
                        en: 'Progress bar',
                        de: 'Fortschrittsleiste',
                        ru: 'Прогресс',
                        pt: 'Barra de progresso',
                        nl: 'Voortgangsbalk',
                        fr: 'Barre de progression',
                        it: 'Barra di avanzamento',
                        es: 'Progresos',
                        pl: 'Pasek postępu',
                        uk: 'Прогрес бар',
                        'zh-cn': '进度栏',
                    },
                },
            });

            await adapter.extendObject(`apps.${appNameC}.progress.percent`, {
                type: 'state',
                common: {
                    name: {
                        en: 'Progress',
                        de: 'Fortschritt',
                        ru: 'Прогресс',
                        pt: 'Progressos',
                        nl: 'Voortgang',
                        fr: 'Progrès accomplis',
                        it: 'Progressi',
                        es: 'Progresos',
                        pl: 'Postępy',
                        uk: 'Прогрес',
                        'zh-cn': '进展',
                    },
                    type: 'number',
                    role: 'level',
                    read: true,
                    write: true,
                    def: 0,
                    unit: '%',
                    min: 0,
                    max: 100,
                },
                native: {
                    attribute: 'progress',
                },
            });

            await adapter.extendObject(`apps.${appNameC}.progress.color`, {
                type: 'state',
                common: {
                    name: {
                        en: 'Color',
                        de: 'Farbe',
                        ru: 'Цвет',
                        pt: 'Cor',
                        nl: 'Kleur',
                        fr: 'Couleur',
                        it: 'Colore',
                        es: 'Color',
                        pl: 'Kolor',
                        uk: 'Колір',
                        'zh-cn': '颜色',
                    },
                    type: 'string',
                    role: 'level.color.rgb',
                    read: true,
                    write: true,
                    def: '#00FF00',
                },
                native: {
                    attribute: 'progressColor',
                },
            });

            await adapter.extendObject(`apps.${appNameC}.progress.trackColor`, {
                type: 'state',
                common: {
                    name: {
                        en: 'Background color',
                        de: 'Hintergrundfarbe',
                        ru: 'Фоновый цвет',
                        pt: 'Cor de fundo',
                        nl: 'Achtergrondkleur',
                        fr: 'Couleur de fond',
                        it: 'Colore dello sfondo',
                        es: 'Color de fondo',
                        pl: 'Kolor tła',
                        uk: 'Колір фону',
                        'zh-cn': '背景颜色',
                    },
                    type: 'string',
                    role: 'level.color.rgb',
                    read: true,
                    write: true,
                    def: '#FFFFFF',
                },
                native: {
                    attribute: 'progressTrackColor',
                },
            });
        }

        /**
         * Input states of the layout elements with the source "input" below apps.<app>.layout.<element> - shared by
         * all devices. Inputs of removed elements are deleted.
         *
         * @param adapter - adapter instance
         * @param appNameC - clean name of the app
         * @param rawLayout - layout of the app (configuration)
         */
        public static async createLayoutInputObjects(
            adapter: AwtrixNg,
            appNameC: string,
            rawLayout: unknown,
        ): Promise<void> {
            const prefix = `apps.${appNameC}.layout`;
            const inputs = new Map<string, LayoutElement>();
            const layout = normalizeLayout(rawLayout);

            if (hasLayout(layout)) {
                for (const variant of Object.values(layout.variants)) {
                    for (const element of variant.elements) {
                        if ('source' in element && element.source === 'input' && !inputs.has(element.id)) {
                            inputs.set(element.id, element);
                        }
                    }
                }
            }

            if (inputs.size) {
                await adapter.extendObject(prefix, {
                    type: 'channel',
                    common: {
                        name: {
                            en: 'Inputs of the layout',
                            de: 'Eingaben des Layouts',
                            ru: 'Входные данные макета',
                            pt: 'Entradas do layout',
                            nl: 'Invoer van de lay-out',
                            fr: 'Entrées de la mise en page',
                            it: 'Input del layout',
                            es: 'Entradas del diseño',
                            pl: 'Dane wejściowe układu',
                            uk: 'Вхідні дані макета',
                            'zh-cn': '布局的输入',
                        },
                    },
                    native: {},
                });
            }

            for (const [elementId, element] of inputs) {
                const common: Partial<ioBroker.StateCommon> =
                    element.type === 'progress'
                        ? { type: 'number', role: 'value' }
                        : element.type === 'chart'
                          ? { type: 'string', role: 'json', def: '[]' }
                          : element.type === 'icon'
                            ? { type: 'string', role: 'text', def: '' }
                            : { type: 'mixed', role: 'text' };

                await adapter.extendObject(`${prefix}.${elementId}`, {
                    type: 'state',
                    common: {
                        name: {
                            en: `Layout element ${elementId} (${element.type})`,
                            de: `Layout-Element ${elementId} (${element.type})`,
                            ru: `Элемент макета ${elementId} (${element.type})`,
                            pt: `Elemento do layout ${elementId} (${element.type})`,
                            nl: `Lay-outelement ${elementId} (${element.type})`,
                            fr: `Élément de mise en page ${elementId} (${element.type})`,
                            it: `Elemento del layout ${elementId} (${element.type})`,
                            es: `Elemento del diseño ${elementId} (${element.type})`,
                            pl: `Element układu ${elementId} (${element.type})`,
                            uk: `Елемент макета ${elementId} (${element.type})`,
                            'zh-cn': `布局元素 ${elementId} (${element.type})`,
                        },
                        read: true,
                        write: true,
                        ...common,
                    } as ioBroker.StateCommon,
                    native: {
                        layoutElement: elementId,
                    },
                });
            }

            // inputs of removed elements
            const existing = await adapter.getObjectViewAsync('system', 'state', {
                startkey: `${adapter.namespace}.${prefix}.`,
                endkey: `${adapter.namespace}.${prefix}.\u9999`,
            });
            for (const row of existing.rows) {
                const elementId = row.id.substring(`${adapter.namespace}.${prefix}.`.length);
                if (!inputs.has(elementId)) {
                    adapter.log.debug(`[createLayoutInputObjects] Deleting input of removed layout element ${row.id}`);
                    await adapter.delForeignObjectAsync(row.id);
                }
            }
            if (!inputs.size) {
                const channel = await adapter.getObjectAsync(prefix);
                if (channel) {
                    await adapter.delObjectAsync(prefix, { recursive: true });
                }
            }
        }

        public override async unloadAsync(removeFromDevice: boolean): Promise<void> {
            if (this.refreshTimeout) {
                this.device.clearTimeout(this.refreshTimeout);
                this.refreshTimeout = undefined;
            }

            await super.unloadAsync(removeFromDevice);
        }

        protected override async stateChanged(id: string, state: ioBroker.State | null | undefined): Promise<void> {
            await super.stateChanged(id, state);

            // Values of the shared input states (acknowledged by the adapter)
            if (id && state && !state.ack && id.startsWith(`${this.getInputPrefix()}.`)) {
                const appName = this.getName();
                const obj = await this.device.getForeignObjectAsync(id);

                if (obj?.native?.layoutElement) {
                    const elementId = obj.native.layoutElement as string;

                    if (this.layoutBinding && this.layoutBinding.inputs.get(elementId) !== state.val) {
                        this.layoutBinding.inputs.set(elementId, state.val);
                        this.scheduleRefresh();
                    }
                } else if (obj?.native?.attribute) {
                    const attr = obj.native.attribute as string;

                    if (this.appStates[attr] !== state.val) {
                        this.device.log.debug(
                            `[onStateChange] New value for expert app "${appName}": "${state.val}" (${attr})`,
                        );

                        this.appStates[attr] = state.val;
                        this.scheduleRefresh();
                    } else {
                        this.device.log.debug(
                            `[onStateChange] New value for expert app "${appName}" IGNORED (not changed): "${state.val}" (${attr})`,
                        );
                    }
                } else if (obj?.native?.isBaseObject) {
                    try {
                        this.baseObject = JSON.parse(state.val as string);
                        this.device.log.debug(
                            `[onStateChange] New base object for expert app "${appName}": ${state.val}`,
                        );

                        this.scheduleRefresh();
                    } catch (err) {
                        // the adapter logs the error (once for all devices)
                        this.device.log.debug(
                            `[onStateChange] Ignoring invalid base object for expert app "${appName}": ${state.val} (${err})`,
                        );
                    }
                }
            }
        }

        private scheduleRefresh(): void {
            if (!this.refreshTimeout) {
                this.refreshTimeout = this.device.setTimeout(async () => {
                    this.refreshTimeout = undefined;

                    await this.refresh();
                }, 100);
            }
        }
    }
}
