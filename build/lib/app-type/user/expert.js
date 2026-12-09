"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var expert_exports = {};
__export(expert_exports, {
  AppType: () => AppType
});
module.exports = __toCommonJS(expert_exports);
var import_model = require("../../layout/model");
var import_user = require("../user");
var AppType;
((AppType2) => {
  class Expert extends import_user.AppType.UserApp {
    appDefinition;
    appStates;
    refreshTimeout;
    baseObject;
    constructor(apiClient, device, definition) {
      super(apiClient, device, definition);
      this.appDefinition = definition;
      this.appStates = {};
      this.refreshTimeout = void 0;
      this.baseObject = {};
    }
    getDescription() {
      return "expert";
    }
    getIconForObjectTree() {
      return "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA2NDAgNTEyIj48IS0tIUZvbnQgQXdlc29tZSBGcmVlIDYuNy4yIGJ5IEBmb250YXdlc29tZSAtIGh0dHBzOi8vZm9udGF3ZXNvbWUuY29tIExpY2Vuc2UgLSBodHRwczovL2ZvbnRhd2Vzb21lLmNvbS9saWNlbnNlL2ZyZWUgQ29weXJpZ2h0IDIwMjUgRm9udGljb25zLCBJbmMuLS0+PHBhdGggZD0iTTk2IDEyOGExMjggMTI4IDAgMSAxIDI1NiAwQTEyOCAxMjggMCAxIDEgOTYgMTI4ek0wIDQ4Mi4zQzAgMzgzLjggNzkuOCAzMDQgMTc4LjMgMzA0bDkxLjQgMEMzNjguMiAzMDQgNDQ4IDM4My44IDQ0OCA0ODIuM2MwIDE2LjQtMTMuMyAyOS43LTI5LjcgMjkuN0wyOS43IDUxMkMxMy4zIDUxMiAwIDQ5OC43IDAgNDgyLjN6TTUwNCAzMTJsMC02NC02NCAwYy0xMy4zIDAtMjQtMTAuNy0yNC0yNHMxMC43LTI0IDI0LTI0bDY0IDAgMC02NGMwLTEzLjMgMTAuNy0yNCAyNC0yNHMyNCAxMC43IDI0IDI0bDAgNjQgNjQgMGMxMy4zIDAgMjQgMTAuNyAyNCAyNHMtMTAuNyAyNC0yNCAyNGwtNjQgMCAwIDY0YzAgMTMuMy0xMC43IDI0LTI0IDI0cy0yNC0xMC43LTI0LTI0eiIvPjwvc3ZnPg==";
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async init(appInfo) {
      var _a, _b, _c, _d, _e, _f, _g;
      const appName = this.getName();
      const inputPrefix = this.getInputPrefix();
      const appObjects = await this.device.getObjectViewAsync("system", "state", {
        startkey: `${inputPrefix}.`,
        endkey: `${inputPrefix}.\u9999`
      });
      for (const appObj of appObjects.rows) {
        if (appObj.value.type === "state") {
          const appState = await this.device.getForeignStateAsync(appObj.id);
          if (appState) {
            if ((_b = (_a = appObj.value) == null ? void 0 : _a.native) == null ? void 0 : _b.layoutElement) {
              (_c = this.layoutBinding) == null ? void 0 : _c.inputs.set(appObj.value.native.layoutElement, appState.val);
            } else if ((_e = (_d = appObj.value) == null ? void 0 : _d.native) == null ? void 0 : _e.attribute) {
              this.appStates[appObj.value.native.attribute] = appState.val;
            } else if ((_g = (_f = appObj.value) == null ? void 0 : _f.native) == null ? void 0 : _g.isBaseObject) {
              try {
                this.baseObject = JSON.parse(appState.val);
              } catch (err) {
                this.device.log.error(
                  `[init] Failed to parse base object for expert app "${appName}": ${appState.val} (${err})`
                );
              }
            }
          }
        }
      }
      this.device.log.debug(
        `[initExpertApp] current states of app "${appName}": ${JSON.stringify(this.appStates)}`
      );
      await super.init();
    }
    getAppValues() {
      const progress = this.appStates.progress;
      return {
        text: typeof this.appStates.text === "string" ? this.appStates.text : void 0,
        color: typeof this.appStates.textColor === "string" ? this.appStates.textColor : void 0,
        icon: typeof this.appStates.icon === "string" ? this.appStates.icon : void 0,
        value: typeof progress === "number" && Number.isFinite(progress) ? progress : void 0
      };
    }
    getLayoutTiming() {
      const timing = { ...this.getLifetimeOptions() };
      if (typeof this.appStates.durationMs === "number" && this.appStates.durationMs > 0) {
        timing.durationMs = this.appStates.durationMs;
      }
      return timing;
    }
    async refresh() {
      if (this.hasLayout()) {
        return await super.refresh() ? this.refreshLayout() : false;
      }
      let refreshed = false;
      if (await super.refresh()) {
        this.device.log.debug(
          `[refresh] Refreshing app with values "${this.appDefinition.name}": ${JSON.stringify(this.appStates)}`
        );
        const app = {
          ...this.getLifetimeOptions(),
          // can be overwritten by base object
          ...this.baseObject,
          text: typeof this.appStates.text === "string" ? this.appStates.text : "",
          textCase: "asTyped",
          // show as sent
          textColor: typeof this.appStates.textColor === "string" ? this.appStates.textColor : "#FFFFFF",
          backgroundColor: typeof this.appStates.background === "string" ? this.appStates.background : "#000000",
          icon: typeof this.appStates.icon === "string" ? this.appStates.icon : "",
          scroll: {
            speed: typeof this.appStates.scrollSpeed === "number" ? this.appStates.scrollSpeed : 100
          }
        };
        if (this.appStates.durationMs && typeof this.appStates.durationMs === "number" && this.appStates.durationMs > 0) {
          app.durationMs = this.appStates.durationMs;
        }
        if (this.appStates.overlay && typeof this.appStates.overlay === "string" && this.appStates.overlay !== "none") {
          if (this.device.getWeatherOverlays().includes(this.appStates.overlay)) {
            app.overlay = this.appStates.overlay;
          }
        }
        if (this.appStates.progress && typeof this.appStates.progress === "number") {
          if (this.appStates.progress >= 0 && this.appStates.progress <= 100) {
            app.progress = this.appStates.progress;
            app.progressColor = typeof this.appStates.progressColor === "string" ? this.appStates.progressColor : "#00FF00";
            app.progressTrackColor = typeof this.appStates.progressTrackColor === "string" ? this.appStates.progressTrackColor : "#FFFFFF";
          }
        }
        await this.pushApp(app, "expert app");
        refreshed = true;
        this.scheduleKeepAlive();
      }
      return refreshed;
    }
    /**
     * Id of the channel with the input states of the app, e.g. awtrix-ng-admin.0.apps.weather
     */
    getInputPrefix() {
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
    static async createInputObjects(adapter, appNameC, overlays) {
      await adapter.extendObject(`apps.${appNameC}.baseObject`, {
        type: "state",
        common: {
          name: {
            en: "Base object",
            de: "Basisobjekt",
            ru: "\u0411\u0430\u0437\u043E\u0432\u044B\u0439 \u043E\u0431\u044A\u0435\u043A\u0442",
            pt: "Objeto base",
            nl: "Basisobject",
            fr: "Objet de base",
            it: "Oggetto di base",
            es: "Objeto de base",
            pl: "Obiekt bazowy",
            uk: "\u041E\u0431'\u0454\u043A\u0442 \u0431\u0430\u0437\u0438",
            "zh-cn": "\u57FA\u51C6\u5BF9\u8C61"
          },
          type: "string",
          role: "json",
          read: true,
          write: true,
          def: "{}"
        },
        native: {
          isBaseObject: true
        }
      });
      await adapter.extendObject(`apps.${appNameC}.text`, {
        type: "state",
        common: {
          name: {
            en: "Text",
            de: "Text",
            ru: "\u0422\u0435\u043A\u0441\u0442",
            pt: "Texto",
            nl: "Text",
            fr: "Texte",
            it: "Testo",
            es: "Texto",
            pl: "Tekst",
            uk: "\u0413\u043E\u043B\u043E\u0432\u043D\u0430",
            "zh-cn": "\u6848\u6587"
          },
          type: "string",
          role: "text",
          read: true,
          write: true,
          def: ""
        },
        native: {
          attribute: "text"
        }
      });
      await adapter.extendObject(`apps.${appNameC}.textColor`, {
        type: "state",
        common: {
          name: {
            en: "Text color",
            de: "Textfarbe",
            ru: "\u0422\u0435\u043A\u0441\u0442\u043E\u0432\u044B\u0439 \u0446\u0432\u0435\u0442",
            pt: "Cor do texto",
            nl: "Tekstkleur",
            fr: "Couleur du texte",
            it: "Colore del testo",
            es: "Color de texto",
            pl: "Kolor tekstu",
            uk: "\u041A\u043E\u043B\u0456\u0440 \u0442\u0435\u043A\u0441\u0442\u0443",
            "zh-cn": "\u6587\u672C\u989C\u8272"
          },
          type: "string",
          role: "level.color.rgb",
          read: true,
          write: true,
          def: "#FFFFFF"
        },
        native: {
          attribute: "textColor"
        }
      });
      await adapter.extendObject(`apps.${appNameC}.backgroundColor`, {
        type: "state",
        common: {
          name: {
            en: "Background color",
            de: "Hintergrundfarbe",
            ru: "\u0424\u043E\u043D\u043E\u0432\u044B\u0439 \u0446\u0432\u0435\u0442",
            pt: "Cor de fundo",
            nl: "Achtergrondkleur",
            fr: "Couleur de fond",
            it: "Colore dello sfondo",
            es: "Color de fondo",
            pl: "Kolor t\u0142a",
            uk: "\u041A\u043E\u043B\u0456\u0440 \u0444\u043E\u043D\u0443",
            "zh-cn": "\u80CC\u666F\u989C\u8272"
          },
          type: "string",
          role: "level.color.rgb",
          read: true,
          write: true,
          def: "#000000"
        },
        native: {
          attribute: "background"
        }
      });
      await adapter.extendObject(`apps.${appNameC}.icon`, {
        type: "state",
        common: {
          name: {
            en: "Icon",
            de: "Symbol",
            ru: "\u0418\u043C\u044F",
            pt: "\xCDcone",
            nl: "Icoon",
            fr: "Ic\xF4ne",
            it: "Icona",
            es: "Icono",
            pl: "Ikona",
            uk: "\u0437\u043D\u0430\u0447\u043E\u043A",
            "zh-cn": "\u56FE\u6807"
          },
          type: "string",
          role: "text",
          read: true,
          write: true,
          def: ""
        },
        native: {
          attribute: "icon"
        }
      });
      await adapter.extendObject(`apps.${appNameC}.durationMs`, {
        type: "state",
        common: {
          name: {
            en: "Duration",
            de: "Dauer",
            ru: "\u041F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C",
            pt: "Dura\xE7\xE3o",
            nl: "Duur",
            fr: "Dur\xE9e",
            it: "Durata",
            es: "Duraci\xF3n",
            pl: "Czas trwania",
            uk: "\u0422\u0440\u0438\u0432\u0430\u043B\u0456\u0441\u0442\u044C",
            "zh-cn": "\u65F6\u957F"
          },
          type: "number",
          role: "level.timer",
          read: true,
          write: true,
          def: 0,
          unit: "ms"
        },
        native: {
          attribute: "durationMs"
        }
      });
      await adapter.extendObject(`apps.${appNameC}.overlay`, {
        type: "state",
        common: {
          name: {
            en: "Weather style",
            de: "Wetter-Stil",
            ru: "\u0421\u0442\u0438\u043B\u044C \u043F\u043E\u0433\u043E\u0434\u044B",
            pt: "Estilo meteorol\xF3gico",
            nl: "Weerstijl",
            fr: "Style m\xE9t\xE9o",
            it: "Stile meteorologico",
            es: "Estilo meteorol\xF3gico",
            pl: "Styl pogodowy",
            uk: "\u0421\u0442\u0438\u043B\u044C \u043F\u043E\u0433\u043E\u0434\u0438",
            "zh-cn": "Weather style"
          },
          type: "string",
          role: "text",
          read: true,
          write: true,
          def: "none",
          states: ((overlays2) => {
            return Object.fromEntries(overlays2.map((item) => [item, item]));
          })(overlays)
        },
        native: {
          attribute: "overlay"
        }
      });
      await adapter.extendObject(`apps.${appNameC}.scrollSpeed`, {
        type: "state",
        common: {
          name: {
            en: "Scroll speed",
            de: "Scrollgeschwindigkeit",
            ru: "\u0421\u043A\u043E\u0440\u043E\u0441\u0442\u044C \u0441\u0432\u0438\u0442\u043A\u0430",
            pt: "Velocidade de rolagem",
            nl: "Schuifsnelheid",
            fr: "Vitesse de d\xE9filement",
            it: "Velocit\xE0 di scorrimento",
            es: "Velocidad de desplazamiento",
            pl: "Przewi\u0144 pr\u0119dko\u015B\u0107",
            uk: "\u0428\u0432\u0438\u0434\u043A\u0456\u0441\u0442\u044C \u043F\u0440\u043E\u043A\u0440\u0443\u0442\u043A\u0438",
            "zh-cn": "\u6EDA\u52A8\u901F\u5EA6"
          },
          type: "number",
          role: "level.timer",
          read: true,
          write: true,
          def: 100,
          unit: "%",
          min: 0,
          max: 100
        },
        native: {
          attribute: "scrollSpeed"
        }
      });
      await adapter.extendObject(`apps.${appNameC}.progress`, {
        type: "folder",
        common: {
          name: {
            en: "Progress bar",
            de: "Fortschrittsleiste",
            ru: "\u041F\u0440\u043E\u0433\u0440\u0435\u0441\u0441",
            pt: "Barra de progresso",
            nl: "Voortgangsbalk",
            fr: "Barre de progression",
            it: "Barra di avanzamento",
            es: "Progresos",
            pl: "Pasek post\u0119pu",
            uk: "\u041F\u0440\u043E\u0433\u0440\u0435\u0441 \u0431\u0430\u0440",
            "zh-cn": "\u8FDB\u5EA6\u680F"
          }
        }
      });
      await adapter.extendObject(`apps.${appNameC}.progress.percent`, {
        type: "state",
        common: {
          name: {
            en: "Progress",
            de: "Fortschritt",
            ru: "\u041F\u0440\u043E\u0433\u0440\u0435\u0441\u0441",
            pt: "Progressos",
            nl: "Voortgang",
            fr: "Progr\xE8s accomplis",
            it: "Progressi",
            es: "Progresos",
            pl: "Post\u0119py",
            uk: "\u041F\u0440\u043E\u0433\u0440\u0435\u0441",
            "zh-cn": "\u8FDB\u5C55"
          },
          type: "number",
          role: "level",
          read: true,
          write: true,
          def: 0,
          unit: "%",
          min: 0,
          max: 100
        },
        native: {
          attribute: "progress"
        }
      });
      await adapter.extendObject(`apps.${appNameC}.progress.color`, {
        type: "state",
        common: {
          name: {
            en: "Color",
            de: "Farbe",
            ru: "\u0426\u0432\u0435\u0442",
            pt: "Cor",
            nl: "Kleur",
            fr: "Couleur",
            it: "Colore",
            es: "Color",
            pl: "Kolor",
            uk: "\u041A\u043E\u043B\u0456\u0440",
            "zh-cn": "\u989C\u8272"
          },
          type: "string",
          role: "level.color.rgb",
          read: true,
          write: true,
          def: "#00FF00"
        },
        native: {
          attribute: "progressColor"
        }
      });
      await adapter.extendObject(`apps.${appNameC}.progress.trackColor`, {
        type: "state",
        common: {
          name: {
            en: "Background color",
            de: "Hintergrundfarbe",
            ru: "\u0424\u043E\u043D\u043E\u0432\u044B\u0439 \u0446\u0432\u0435\u0442",
            pt: "Cor de fundo",
            nl: "Achtergrondkleur",
            fr: "Couleur de fond",
            it: "Colore dello sfondo",
            es: "Color de fondo",
            pl: "Kolor t\u0142a",
            uk: "\u041A\u043E\u043B\u0456\u0440 \u0444\u043E\u043D\u0443",
            "zh-cn": "\u80CC\u666F\u989C\u8272"
          },
          type: "string",
          role: "level.color.rgb",
          read: true,
          write: true,
          def: "#FFFFFF"
        },
        native: {
          attribute: "progressTrackColor"
        }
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
    static async createLayoutInputObjects(adapter, appNameC, rawLayout) {
      const prefix = `apps.${appNameC}.layout`;
      const inputs = /* @__PURE__ */ new Map();
      const layout = (0, import_model.normalizeLayout)(rawLayout);
      if ((0, import_model.hasLayout)(layout)) {
        for (const variant of Object.values(layout.variants)) {
          for (const element of variant.elements) {
            if ("source" in element && element.source === "input" && !inputs.has(element.id)) {
              inputs.set(element.id, element);
            }
          }
        }
      }
      if (inputs.size) {
        await adapter.extendObject(prefix, {
          type: "channel",
          common: {
            name: {
              en: "Inputs of the layout",
              de: "Eingaben des Layouts",
              ru: "\u0412\u0445\u043E\u0434\u043D\u044B\u0435 \u0434\u0430\u043D\u043D\u044B\u0435 \u043C\u0430\u043A\u0435\u0442\u0430",
              pt: "Entradas do layout",
              nl: "Invoer van de lay-out",
              fr: "Entr\xE9es de la mise en page",
              it: "Input del layout",
              es: "Entradas del dise\xF1o",
              pl: "Dane wej\u015Bciowe uk\u0142adu",
              uk: "\u0412\u0445\u0456\u0434\u043D\u0456 \u0434\u0430\u043D\u0456 \u043C\u0430\u043A\u0435\u0442\u0430",
              "zh-cn": "\u5E03\u5C40\u7684\u8F93\u5165"
            }
          },
          native: {}
        });
      }
      for (const [elementId, element] of inputs) {
        const common = element.type === "progress" ? { type: "number", role: "value" } : element.type === "chart" ? { type: "string", role: "json", def: "[]" } : element.type === "icon" ? { type: "string", role: "text", def: "" } : { type: "mixed", role: "text" };
        await adapter.extendObject(`${prefix}.${elementId}`, {
          type: "state",
          common: {
            name: {
              en: `Layout element ${elementId} (${element.type})`,
              de: `Layout-Element ${elementId} (${element.type})`,
              ru: `\u042D\u043B\u0435\u043C\u0435\u043D\u0442 \u043C\u0430\u043A\u0435\u0442\u0430 ${elementId} (${element.type})`,
              pt: `Elemento do layout ${elementId} (${element.type})`,
              nl: `Lay-outelement ${elementId} (${element.type})`,
              fr: `\xC9l\xE9ment de mise en page ${elementId} (${element.type})`,
              it: `Elemento del layout ${elementId} (${element.type})`,
              es: `Elemento del dise\xF1o ${elementId} (${element.type})`,
              pl: `Element uk\u0142adu ${elementId} (${element.type})`,
              uk: `\u0415\u043B\u0435\u043C\u0435\u043D\u0442 \u043C\u0430\u043A\u0435\u0442\u0430 ${elementId} (${element.type})`,
              "zh-cn": `\u5E03\u5C40\u5143\u7D20 ${elementId} (${element.type})`
            },
            read: true,
            write: true,
            ...common
          },
          native: {
            layoutElement: elementId
          }
        });
      }
      const existing = await adapter.getObjectViewAsync("system", "state", {
        startkey: `${adapter.namespace}.${prefix}.`,
        endkey: `${adapter.namespace}.${prefix}.\u9999`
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
    async unloadAsync(removeFromDevice) {
      if (this.refreshTimeout) {
        this.device.clearTimeout(this.refreshTimeout);
        this.refreshTimeout = void 0;
      }
      await super.unloadAsync(removeFromDevice);
    }
    async stateChanged(id, state) {
      var _a, _b, _c;
      await super.stateChanged(id, state);
      if (id && state && !state.ack && id.startsWith(`${this.getInputPrefix()}.`)) {
        const appName = this.getName();
        const obj = await this.device.getForeignObjectAsync(id);
        if ((_a = obj == null ? void 0 : obj.native) == null ? void 0 : _a.layoutElement) {
          const elementId = obj.native.layoutElement;
          if (this.layoutBinding && this.layoutBinding.inputs.get(elementId) !== state.val) {
            this.layoutBinding.inputs.set(elementId, state.val);
            this.scheduleRefresh();
          }
        } else if ((_b = obj == null ? void 0 : obj.native) == null ? void 0 : _b.attribute) {
          const attr = obj.native.attribute;
          if (this.appStates[attr] !== state.val) {
            this.device.log.debug(
              `[onStateChange] New value for expert app "${appName}": "${state.val}" (${attr})`
            );
            this.appStates[attr] = state.val;
            this.scheduleRefresh();
          } else {
            this.device.log.debug(
              `[onStateChange] New value for expert app "${appName}" IGNORED (not changed): "${state.val}" (${attr})`
            );
          }
        } else if ((_c = obj == null ? void 0 : obj.native) == null ? void 0 : _c.isBaseObject) {
          try {
            this.baseObject = JSON.parse(state.val);
            this.device.log.debug(
              `[onStateChange] New base object for expert app "${appName}": ${state.val}`
            );
            this.scheduleRefresh();
          } catch (err) {
            this.device.log.debug(
              `[onStateChange] Ignoring invalid base object for expert app "${appName}": ${state.val} (${err})`
            );
          }
        }
      }
    }
    scheduleRefresh() {
      if (!this.refreshTimeout) {
        this.refreshTimeout = this.device.setTimeout(async () => {
          this.refreshTimeout = void 0;
          await this.refresh();
        }, 100);
      }
    }
  }
  AppType2.Expert = Expert;
})(AppType || (AppType = {}));
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AppType
});
//# sourceMappingURL=expert.js.map
