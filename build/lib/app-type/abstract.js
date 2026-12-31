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
var abstract_exports = {};
__export(abstract_exports, {
  AppType: () => AppType
});
module.exports = __toCommonJS(abstract_exports);
var AppType;
((AppType2) => {
  function cleanAppName(name, forbiddenChars) {
    return name.replace(forbiddenChars, "_").replace(/[.\s/]+/g, "_").replace(/_{2,}/g, "_").replace(/^_+|_+$/g, "");
  }
  AppType2.cleanAppName = cleanAppName;
  class AbstractApp {
    name;
    nameClean;
    apiClient;
    device;
    isEnabled;
    /** app exists on the device (last known status) */
    isPresent;
    slot;
    deviceSlot;
    stateChangeHandler;
    objectChangeHandler;
    constructor(apiClient, device, name) {
      this.apiClient = apiClient;
      this.device = device;
      this.name = name;
      this.nameClean = cleanAppName(name, this.device.FORBIDDEN_CHARS);
      this.isEnabled = false;
      this.isPresent = false;
      this.slot = null;
      this.deviceSlot = null;
      this.stateChangeHandler = this.onStateChange.bind(this);
      this.objectChangeHandler = this.onObjectChange.bind(this);
      device.on("stateChange", this.stateChangeHandler);
      device.on("objectChange", this.objectChangeHandler);
    }
    /**
     * Stops all timers and event listeners of this app (e.g. instance stopped or app removed from device).
     *
     * @param removeFromDevice - remove the app from the device (if configured and supported by the app type)
     */
    // eslint-disable-next-line @typescript-eslint/require-await, @typescript-eslint/no-unused-vars
    async unloadAsync(removeFromDevice) {
      this.device.removeListener("stateChange", this.stateChangeHandler);
      this.device.removeListener("objectChange", this.objectChangeHandler);
    }
    async init(appInfo) {
      var _a, _b, _c;
      const appNameC = this.getNameClean();
      const appEnabledState = await this.device.getStateAsync(`apps.${appNameC}.enabled`);
      const appSlotState = await this.device.getStateAsync(`apps.${appNameC}.slot`);
      const appInfoDevice = appInfo && appInfo.origin !== "module" ? appInfo : void 0;
      if (appEnabledState && typeof appEnabledState.val === "boolean") {
        this.isEnabled = appEnabledState.val;
      } else {
        this.isEnabled = (_a = appInfoDevice == null ? void 0 : appInfoDevice.enabled) != null ? _a : true;
      }
      this.slot = appSlotState && typeof appSlotState.val === "number" ? appSlotState.val : null;
      this.deviceSlot = (_b = appInfoDevice == null ? void 0 : appInfoDevice.slot) != null ? _b : null;
      if (!appEnabledState || !(appEnabledState == null ? void 0 : appEnabledState.ack) || (appEnabledState == null ? void 0 : appEnabledState.val) !== this.isEnabled) {
        await this.device.setState(`apps.${appNameC}.enabled`, {
          val: this.isEnabled,
          ack: true,
          c: "init"
        });
      }
      await this.setAppStatus((_c = appInfo == null ? void 0 : appInfo.present) != null ? _c : false);
    }
    /**
     * Updates the status states of the app (own namespace - status of this device).
     *
     * @param present - app exists on the device (undefined = unchanged)
     * @param lastError - last error message (null = no error, undefined = unchanged)
     */
    async setAppStatus(present, lastError) {
      const appNameC = this.getNameClean();
      if (present !== void 0) {
        this.isPresent = present;
      }
      try {
        if (present !== void 0) {
          await this.device.setStateChangedAsync(`apps.${appNameC}.present`, { val: present, ack: true });
        }
        if (lastError !== void 0) {
          await this.device.setStateChangedAsync(`apps.${appNameC}.lastError`, {
            val: lastError,
            ack: true
          });
        }
      } catch (error) {
        this.device.log.debug(`[setAppStatus] Unable to update status of app "${this.getName()}": ${error}`);
      }
    }
    /**
     * Creates or replaces the app on the device (pushed app) and updates the status states.
     *
     * @param payload - app definition (classic or layout)
     * @param context - description for log messages
     * @param warning - shown in lastError after a successful transfer (e.g. parts of a layout the device cannot show)
     */
    async pushApp(payload, context, warning = null) {
      const appName = this.getName();
      try {
        await this.apiClient.apps.push(appName, payload);
        await this.setAppStatus(true, warning);
        return true;
      } catch (error) {
        this.device.log.warn(`[pushApp] Unable to update app "${appName}" (${context}): ${error}`);
        await this.setAppStatus(void 0, error instanceof Error ? error.message : String(error));
        return false;
      }
    }
    /**
     * Removes the app from the device and updates the status states.
     *
     * @param context - description for log messages
     */
    async removeApp(context) {
      const appName = this.getName();
      this.device.log.debug(`[removeApp] Going to remove app "${appName}" (${context})`);
      try {
        await this.apiClient.apps.delete(appName);
        await this.setAppStatus(false, null);
        return true;
      } catch (error) {
        this.device.log.warn(`[removeApp] Unable to remove app "${appName}" (${context}): ${error}`);
        await this.setAppStatus(void 0, error instanceof Error ? error.message : String(error));
        return false;
      }
    }
    // eslint-disable-next-line @typescript-eslint/require-await
    async refresh() {
      return true;
    }
    getName() {
      return this.name;
    }
    getNameClean() {
      return this.nameClean;
    }
    enabled() {
      return this.isEnabled;
    }
    getSlot() {
      return this.slot;
    }
    /**
     * Position of the app on the device (when it was initialized) - used to sort new apps
     */
    getDeviceSlot() {
      return this.deviceSlot;
    }
    /**
     * Sets the position of the app - just called by the device, which keeps all slots dense (0 ... n-1)
     *
     * @param slot - new position
     */
    setSlot(slot) {
      this.slot = slot;
    }
    async createObjects() {
      const appName = this.getName();
      const appNameC = this.getNameClean();
      this.device.log.debug(`[createObjects] Creating objects for app "${appName}"`);
      await this.device.extendObject(`apps.${appNameC}.enabled`, {
        type: "state",
        common: {
          name: {
            en: "Enabled",
            de: "Aktiviert",
            ru: "\u0412\u043A\u043B\u044E\u0447\u0435\u043D\u043E",
            pt: "Ativado",
            nl: "Ingeschakeld",
            fr: "Activ\xE9",
            it: "Abilitato",
            es: "Activado",
            pl: "W\u0142\u0105czone",
            uk: "\u0423\u0432\u0456\u043C\u043A\u043D\u0435\u043D\u043E",
            "zh-cn": "\u5DF2\u555F\u7528"
          },
          type: "boolean",
          role: "switch.enable",
          read: true,
          write: true
          // no def: a default value would be taken as stored value by init() and switch on apps which are off on the device
        },
        native: {}
      });
      await this.device.extendObject(`apps.${appNameC}.slot`, {
        type: "state",
        common: {
          name: {
            en: "Position in loop",
            de: "Position in der Schleife",
            ru: "\u041F\u043E\u0437\u0438\u0446\u0438\u044F \u0432 \u0446\u0438\u043A\u043B\u0435",
            pt: "Posi\xE7\xE3o no ciclo",
            nl: "Positie in de lus",
            fr: "Position dans la boucle",
            it: "Posizione nel ciclo",
            es: "Posici\xF3n en el bucle",
            pl: "Pozycja w p\u0119tli",
            uk: "\u041F\u043E\u0437\u0438\u0446\u0456\u044F \u0432 \u0446\u0438\u043A\u043B\u0456",
            "zh-cn": "Position in loop"
          },
          type: "number",
          role: "level",
          read: true,
          write: true
        },
        native: {}
      });
      await this.device.extendObject(`apps.${appNameC}.present`, {
        type: "state",
        common: {
          name: {
            en: "Present on device",
            de: "Auf dem Ger\xE4t vorhanden",
            ru: "\u041F\u0440\u0438\u0441\u0443\u0442\u0441\u0442\u0432\u0443\u0435\u0442 \u043D\u0430 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0435",
            pt: "Presente no dispositivo",
            nl: "Aanwezig op apparaat",
            fr: "Pr\xE9sent sur l'appareil",
            it: "Presente sul dispositivo",
            es: "Presente en el dispositivo",
            pl: "Obecna na urz\u0105dzeniu",
            uk: "\u041F\u0440\u0438\u0441\u0443\u0442\u043D\u0456\u0439 \u043D\u0430 \u043F\u0440\u0438\u0441\u0442\u0440\u043E\u0457",
            "zh-cn": "\u5B58\u5728\u4E8E\u8BBE\u5907\u4E0A"
          },
          type: "boolean",
          role: "indicator",
          read: true,
          write: false,
          def: false
        },
        native: {}
      });
      await this.device.extendObject(`apps.${appNameC}.lastError`, {
        type: "state",
        common: {
          name: {
            en: "Last error",
            de: "Letzter Fehler",
            ru: "\u041F\u043E\u0441\u043B\u0435\u0434\u043D\u044F\u044F \u043E\u0448\u0438\u0431\u043A\u0430",
            pt: "\xDAltimo erro",
            nl: "Laatste fout",
            fr: "Derni\xE8re erreur",
            it: "Ultimo errore",
            es: "\xDAltimo error",
            pl: "Ostatni b\u0142\u0105d",
            uk: "\u041E\u0441\u0442\u0430\u043D\u043D\u044F \u043F\u043E\u043C\u0438\u043B\u043A\u0430",
            "zh-cn": "\u6700\u540E\u4E00\u4E2A\u9519\u8BEF"
          },
          type: "string",
          role: "text",
          read: true,
          write: false
        },
        native: {}
      });
      await this.device.extendObject(`apps.${appNameC}.activate`, {
        type: "state",
        common: {
          name: {
            en: "Activate",
            de: "Aktivieren",
            ru: "\u0410\u043A\u0442\u0438\u0432\u0438\u0440\u043E\u0432\u0430\u0442\u044C",
            pt: "Ativar",
            nl: "Activeren",
            fr: "Activer",
            it: "Attivare",
            es: "Activar",
            pl: "Aktywuj",
            uk: "\u0410\u043A\u0442\u0438\u0432\u0443\u0432\u0430\u0442\u0438",
            "zh-cn": "\u542F\u7528"
          },
          type: "boolean",
          role: "button",
          read: false,
          write: true
        },
        native: {}
      });
    }
    async onStateChange(id, state) {
      const appName = this.getName();
      const appNameC = this.getNameClean();
      if (id) {
        if (state && !state.ack) {
          if (id === `${this.device.namespace}.apps.${appNameC}.activate`) {
            if (state.val) {
              if (this.isEnabled) {
                this.apiClient.apps.switchTo(appName).then(async () => {
                  await this.device.setState(this.device.removeNamespace(id), {
                    val: state.val,
                    ack: true
                  });
                }).catch((error) => {
                  this.device.log.warn(
                    `[onStateChange] ${appName}: (apps/activate) Unable to execute action: ${error}`
                  );
                });
              } else {
                this.device.log.warn(
                  `[onStateChange] ${appName}: App is not enabled - unable to activate`
                );
              }
            } else {
              this.device.log.warn(`[onStateChange] ${appName}: Received invalid value for state ${id}`);
            }
          }
        }
      }
      await this.stateChanged(id, state);
    }
    async stateChanged(id, state) {
      if (id && state && !state.ack) {
        const appName = this.getName();
        const appNameC = this.getNameClean();
        const idOwnNamespace = this.device.removeNamespace(id);
        if (id === `${this.device.namespace}.apps.${appNameC}.enabled`) {
          const enabled = !!state.val;
          this.device.log.debug(`[onStateChange] ${appName}: Enabled of app changed to ${enabled}`);
          await this.setEnabledOnDevice(enabled).then(async () => {
            this.isEnabled = enabled;
            await this.device.setState(idOwnNamespace, {
              val: enabled,
              ack: true,
              c: "onStateChange"
            });
            await this.device.appEnabledChanged();
          }).catch((error) => {
            this.device.log.warn(
              `[onStateChange] ${appName}: Unable to change enabled state of app: ${error}`
            );
          });
        } else if (id === `${this.device.namespace}.apps.${appNameC}.slot`) {
          if (typeof state.val === "number" && Number.isFinite(state.val)) {
            this.device.log.debug(`[onStateChange] ${appName}: Moving app to position ${state.val}`);
            await this.device.moveApp(this, state.val);
          } else {
            this.device.log.warn(
              `[onStateChange] ${appName}: Invalid position "${state.val}" - expected a number`
            );
            await this.device.setState(idOwnNamespace, {
              val: this.slot,
              ack: true,
              c: "invalid value"
            });
          }
        }
      }
    }
    /**
     * Switches the app on or off on the device
     *
     * @param enabled - new state
     */
    async setEnabledOnDevice(enabled) {
      return this.apiClient.apps.setEnabled(this.getName(), enabled);
    }
    async onObjectChange(id, obj) {
      await this.objectChanged(id, obj);
    }
    /* eslint-disable @typescript-eslint/no-unused-vars */
    async objectChanged(id, obj) {
    }
  }
  AppType2.AbstractApp = AbstractApp;
})(AppType || (AppType = {}));
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AppType
});
//# sourceMappingURL=abstract.js.map
