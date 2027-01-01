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
var device_exports = {};
__export(device_exports, {
  AwtrixDevice: () => AwtrixDevice
});
module.exports = __toCommonJS(device_exports);
var import_node_events = require("node:events");
var import_awtrix_ng_api = require("awtrix-ng-api");
var import_builtin = require("./app-type/builtin");
var import_script = require("./app-type/script");
var import_user = require("./app-type/user");
var import_melody = require("./audio/melody");
var import_mp3 = require("./audio/mp3");
var import_radio = require("./audio/radio");
var import_clock_reserve = require("./clock-reserve");
var import_device_config = require("./device-config");
var import_timer_style = require("./layout/timer-style");
var import_device_objects = require("./device-objects");
var import_discovery = require("./discovery");
var import_screen = require("./screen");
const RELOCATE_INTERVAL_MS = 5 * 60 * 1e3;
function hasValues(expected, actual, ignore = []) {
  return Object.entries(expected).every(
    ([key, value]) => ignore.includes(key) || JSON.stringify(value) === JSON.stringify(actual == null ? void 0 : actual[key])
  );
}
const TIMER_SOUND = "timer:d=8,o=6,b=140:c,e,g,p,c,e,g,p,c,e,g";
const TIMER_ENDED = {
  en: "Timer finished",
  de: "Timer abgelaufen",
  ru: "\u0422\u0430\u0439\u043C\u0435\u0440 \u0438\u0441\u0442\u0451\u043A",
  pt: "Temporizador terminado",
  nl: "Timer afgelopen",
  fr: "Minuteur termin\xE9",
  it: "Timer scaduto",
  es: "Temporizador terminado",
  pl: "Minutnik zako\u0144czony",
  uk: "\u0422\u0430\u0439\u043C\u0435\u0440 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u043E",
  "zh-cn": "\u8BA1\u65F6\u7ED3\u675F"
};
const DEFAULT_CAPABILITIES = {
  loaded: false,
  effects: [
    "BrickBreaker",
    "Checkerboard",
    "ColorWaves",
    "Fade",
    "Fireworks",
    "LookingEyes",
    "Matrix",
    "MovingLine",
    "Pacifica",
    "PingPong",
    "Plasma",
    "PlasmaCloud",
    "Radar",
    "Ripple",
    "Snake",
    "SwirlIn",
    "SwirlOut",
    "TheaterChase",
    "TwinklingStars"
  ],
  overlays: ["rain", "snow", "drizzle", "storm", "thunder", "frost"],
  palettes: ["Cloud", "Lava", "Ocean", "Forest", "Stripe", "Party", "Heat", "Rainbow"],
  paletteEffects: [
    "Checkerboard",
    "ColorWaves",
    "Fade",
    "Fireworks",
    "MovingLine",
    "Pacifica",
    "Plasma",
    "PlasmaCloud",
    "Radar",
    "Ripple",
    "Snake",
    "SwirlIn",
    "SwirlOut",
    "TheaterChase",
    "TwinklingStars"
  ],
  transitions: [],
  radio: false,
  mp3: false,
  melody: false,
  sleep: false,
  display: null,
  layouts: false,
  fonts: []
};
class AwtrixDevice extends import_node_events.EventEmitter {
  adapter;
  definition;
  /** Name of the folder below the instance */
  name;
  /** Full id of the folder, e.g. awtrix-ng-admin.0.kitchen */
  namespace;
  log;
  // Functions of the adapter which do not depend on the folder of the device
  getObjectViewAsync;
  getForeignStateAsync;
  getForeignObjectAsync;
  getForeignObjectsAsync;
  subscribeForeignStatesAsync;
  subscribeForeignObjectsAsync;
  sendToAsync;
  formatValue;
  formatDate;
  setTimeout;
  clearTimeout;
  setInterval;
  clearInterval;
  currentVersion;
  displayedVersionWarning;
  apiClient;
  apiConnected;
  lastConnectionError;
  lastUptimeSeconds;
  welcomeSent;
  resyncFailedSteps;
  appOrderLock;
  radio;
  mp3;
  melody;
  capabilities;
  /** the apps are being initialized: their order is transferred at the end */
  initializingApps = false;
  /** timers whose end has been shown */
  endedTimers = /* @__PURE__ */ new Set();
  /** animated icons for timers which are stored on the device */
  rainbows = /* @__PURE__ */ new Map();
  refreshStateTimeout;
  downloadScreenContentInterval;
  firmwareUpdateBusy;
  firmwareUpdateCheckedOnStartup;
  relocateBusy;
  lastRelocateAttempt;
  wrongDeviceWarned;
  unloaded;
  /** The folder of the device exists (created with the first successful connection) */
  objectsCreated;
  /** global setting "uppercase" of the device (texts of layouts drawn by the adapter) */
  uppercase = false;
  apps;
  constructor(adapter, definition) {
    super();
    this.setMaxListeners(0);
    this.adapter = adapter;
    this.definition = definition;
    this.name = definition.name;
    this.namespace = `${adapter.namespace}.${definition.name}`;
    const prefix = `[${definition.name}] `;
    this.log = {
      level: adapter.log.level,
      silly: (message) => adapter.log.silly(prefix + message),
      debug: (message) => adapter.log.debug(prefix + message),
      info: (message) => adapter.log.info(prefix + message),
      warn: (message) => adapter.log.warn(prefix + message),
      error: (message) => adapter.log.error(prefix + message)
    };
    this.getObjectViewAsync = adapter.getObjectViewAsync.bind(adapter);
    this.getForeignStateAsync = adapter.getForeignStateAsync.bind(adapter);
    this.getForeignObjectAsync = adapter.getForeignObjectAsync.bind(adapter);
    this.getForeignObjectsAsync = adapter.getForeignObjectsAsync.bind(adapter);
    this.subscribeForeignStatesAsync = adapter.subscribeForeignStatesAsync.bind(adapter);
    this.subscribeForeignObjectsAsync = adapter.subscribeForeignObjectsAsync.bind(adapter);
    this.sendToAsync = adapter.sendToAsync.bind(adapter);
    this.formatValue = adapter.formatValue.bind(adapter);
    this.formatDate = adapter.formatDate.bind(adapter);
    this.setTimeout = adapter.setTimeout.bind(adapter);
    this.clearTimeout = adapter.clearTimeout.bind(adapter);
    this.setInterval = adapter.setInterval.bind(adapter);
    this.clearInterval = adapter.clearInterval.bind(adapter);
    this.currentVersion = void 0;
    this.displayedVersionWarning = false;
    this.apiClient = null;
    this.apiConnected = false;
    this.lastConnectionError = void 0;
    this.lastUptimeSeconds = void 0;
    this.welcomeSent = false;
    this.resyncFailedSteps = /* @__PURE__ */ new Set();
    this.appOrderLock = Promise.resolve();
    this.radio = null;
    this.mp3 = null;
    this.melody = null;
    this.capabilities = { ...DEFAULT_CAPABILITIES };
    this.refreshStateTimeout = void 0;
    this.downloadScreenContentInterval = void 0;
    this.firmwareUpdateBusy = false;
    this.firmwareUpdateCheckedOnStartup = false;
    this.relocateBusy = false;
    this.lastRelocateAttempt = 0;
    this.wrongDeviceWarned = false;
    this.unloaded = false;
    this.objectsCreated = false;
    this.apps = [];
  }
  /** Configuration of the instance (shared by all devices) */
  get config() {
    return this.adapter.config;
  }
  get FORBIDDEN_CHARS() {
    return this.adapter.FORBIDDEN_CHARS;
  }
  /**
   * Id relative to the adapter namespace
   *
   * @param id - id relative to the folder of the device
   */
  toAdapterId(id) {
    return `${this.name}.${id}`;
  }
  /**
   * Id relative to the folder of the device
   *
   * @param id - full id (other ids are returned unchanged)
   */
  removeNamespace(id) {
    return id.startsWith(`${this.namespace}.`) ? id.substring(this.namespace.length + 1) : id;
  }
  extendObject(id, objPart) {
    return this.adapter.extendObject(this.toAdapterId(id), objPart);
  }
  async setState(id, state) {
    await this.adapter.setState(this.toAdapterId(id), state);
  }
  async setStateChangedAsync(id, state) {
    await this.adapter.setStateChangedAsync(this.toAdapterId(id), state);
  }
  getStateAsync(id) {
    return this.adapter.getStateAsync(this.toAdapterId(id));
  }
  getStatesAsync(pattern) {
    return this.adapter.getStatesAsync(this.toAdapterId(pattern));
  }
  getObjectAsync(id) {
    return this.adapter.getObjectAsync(this.toAdapterId(id));
  }
  delObjectAsync(id, options) {
    return this.adapter.delObjectAsync(this.toAdapterId(id), options);
  }
  /** API client while the device is reachable (null = offline) */
  getConnectedClient() {
    return this.apiClient && this.apiConnected ? this.apiClient : null;
  }
  /** Background effects of the device (or the default list until the capabilities have been loaded) */
  getEffects() {
    return this.capabilities.effects;
  }
  /**
   * Creates the objects of the device and connects to it
   */
  async start() {
    if (await this.wasConnectedBefore()) {
      await this.createDeviceObjects();
      await this.setState("info.connection", { val: false, ack: true });
    }
    if (!this.definition.enabled) {
      this.log.info("Device is disabled in the instance configuration");
      return;
    }
    if (!this.definition.host) {
      if ((0, import_discovery.normalizeDeviceId)(this.definition.deviceId)) {
        this.log.info(
          `IP address not configured - searching device ${this.definition.deviceId} in the network`
        );
        await this.relocateDevice("no IP address configured");
      } else {
        this.log.error(
          "IP address not configured - please check the device table of the instance configuration"
        );
      }
      return;
    }
    try {
      this.apiClient = new import_awtrix_ng_api.AwtrixClient({
        host: this.definition.host,
        port: this.definition.port || 80,
        timeout: this.config.httpTimeout * 1e3 || 3e3,
        auth: this.adapter.getAuth(this.definition)
      });
    } catch (error) {
      this.log.error(`Unable to create API client - please check the instance configuration: ${error}`);
      return;
    }
    this.log.info(`Starting - connecting to ${this.apiClient.baseUrl}/`);
    this.radio = new import_radio.Radio(this, this.apiClient);
    this.mp3 = new import_mp3.Mp3(this, this.apiClient);
    this.melody = new import_melody.Melody(this, this.apiClient);
    this.refreshState();
  }
  /** The folder of the device exists - false until the device was reached once */
  hasObjects() {
    return this.objectsCreated;
  }
  /**
   * True if the folder of the device exists and the device answered before (meta.version is set).
   * A folder without answer (created by older versions before the first connection) is deleted.
   */
  async wasConnectedBefore() {
    var _a;
    if (!await this.adapter.getObjectAsync(this.name)) {
      return false;
    }
    const version = (_a = await this.getStateAsync("meta.version")) == null ? void 0 : _a.val;
    if (version !== null && version !== void 0 && version !== "") {
      return true;
    }
    this.log.info(
      "Deleting the objects of the device - it was never reachable (created with the first connection)"
    );
    await this.adapter.delObjectAsync(this.name, { recursive: true });
    return false;
  }
  /**
   * Creates the folder of the device and all objects of the template (just changed ones are written).
   * Objects below settings.* which are not part of the template anymore are deleted.
   */
  async createDeviceObjects() {
    await this.adapter.extendObject(this.name, {
      type: "device",
      common: {
        name: this.name,
        statusStates: { onlineId: `${this.namespace}.info.connection` }
      },
      native: {
        host: this.definition.host,
        port: this.definition.port,
        deviceId: this.definition.deviceId
      }
    });
    const existing = await this.getForeignObjectsAsync(`${this.namespace}.*`);
    const knownIds = /* @__PURE__ */ new Set();
    for (const template of import_device_objects.DEVICE_OBJECTS) {
      knownIds.add(template._id);
      const obj = existing[`${this.namespace}.${template._id}`];
      if (!obj || obj.type !== template.type || !hasValues(template.common, obj.common, ["states"]) || !hasValues(template.native, obj.native)) {
        await this.extendObject(template._id, {
          type: template.type,
          common: template.common,
          native: template.native
        });
      }
    }
    for (const id of Object.keys(existing)) {
      const idNoNamespace = this.removeNamespace(id);
      if (idNoNamespace.startsWith("settings.") && !knownIds.has(idNoNamespace)) {
        this.log.info(`[createDeviceObjects] Deleting obsolete object "${idNoNamespace}"`);
        await this.delObjectAsync(idNoNamespace);
      }
    }
    this.objectsCreated = true;
  }
  /**
   * Called by the adapter for every state change (own states and subscribed foreign states)
   *
   * @param id - full id
   * @param state - new state
   */
  async handleStateChange(id, state) {
    if (this.unloaded) {
      return;
    }
    if (id.startsWith(`${this.namespace}.`)) {
      await this.onStateChange(id, state);
    }
    this.emit("stateChange", id, state);
  }
  /**
   * Called by the adapter for every object change (subscribed foreign objects)
   *
   * @param id - full id
   * @param obj - new object
   */
  handleObjectChange(id, obj) {
    if (!this.unloaded) {
      this.emit("objectChange", id, obj);
    }
  }
  /**
   * The device is not reachable (or another one answers at its address): search it by its uid
   * and save the new address in the instance configuration - the instance restarts with it.
   *
   * @param reason - for the log
   */
  async relocateDevice(reason) {
    const deviceId = (0, import_discovery.normalizeDeviceId)(this.definition.deviceId);
    if (!deviceId || this.relocateBusy || Date.now() - this.lastRelocateAttempt < RELOCATE_INTERVAL_MS) {
      return;
    }
    this.relocateBusy = true;
    this.lastRelocateAttempt = Date.now();
    try {
      this.log.debug(`[relocate] ${reason} - searching device ${deviceId} in the network`);
      const devices = await this.adapter.findDevicesInNetwork();
      const device = devices.find((d) => d.id === deviceId && d.reachable);
      if (!device) {
        this.log.debug(
          `[relocate] device ${deviceId} not found (next search in ${RELOCATE_INTERVAL_MS / 6e4} min)`
        );
        return;
      }
      const port = this.definition.port || 80;
      if (device.host === this.definition.host && device.port === port) {
        this.log.debug(`[relocate] device ${deviceId} is still at ${device.host}:${device.port}`);
        return;
      }
      this.log.info(
        `Found device ${deviceId} at ${device.host}:${device.port} (configured: ${this.definition.host || "-"}:${port}) - saving the new address, the instance restarts`
      );
      await this.adapter.saveDeviceAddress(this.name, device.host, device.port);
    } catch (error) {
      this.log.warn(`[relocate] Search for device ${deviceId} failed: ${error}`);
    } finally {
      this.relocateBusy = false;
    }
  }
  /**
   * Stops timers and apps (removes apps from the device if configured)
   */
  async unload() {
    var _a, _b, _c;
    const removeFromDevice = this.apiConnected;
    if (!removeFromDevice && this.config.removeAppsOnStop && this.apps.length > 0) {
      this.log.info("[unload] Device is not reachable - unable to remove apps");
    }
    await Promise.allSettled(this.apps.map((app) => app.unloadAsync(removeFromDevice)));
    this.apps = [];
    this.unloaded = true;
    if (this.refreshStateTimeout) {
      this.clearTimeout(this.refreshStateTimeout);
      this.refreshStateTimeout = void 0;
    }
    if (this.downloadScreenContentInterval) {
      this.clearInterval(this.downloadScreenContentInterval);
      this.downloadScreenContentInterval = void 0;
    }
    (_a = this.radio) == null ? void 0 : _a.unload();
    (_b = this.mp3) == null ? void 0 : _b.unload();
    (_c = this.melody) == null ? void 0 : _c.unload();
    await this.setApiConnected(false);
    this.removeAllListeners();
  }
  isApiConnected() {
    return this.apiConnected;
  }
  async onStateChange(id, state) {
    var _a;
    if (id && state && !state.ack) {
      const idNoNamespace = this.removeNamespace(id);
      this.log.debug(`state ${idNoNamespace} changed: ${state.val}`);
      if (this.apiClient && this.apiConnected) {
        if (idNoNamespace.startsWith("settings.")) {
          this.log.debug(`changing setting ${idNoNamespace} power to ${state.val}`);
          const settingsObj = await this.getObjectAsync(idNoNamespace);
          if (settingsObj && ((_a = settingsObj.native) == null ? void 0 : _a.settingsKey)) {
            const settingsKey = settingsObj.native.settingsKey;
            const settingsUpdate = settingsKey.split(".").reduceRight((acc, key) => ({ [key]: acc }), state.val);
            this.apiClient.settings.update(settingsUpdate).then(async () => {
              await this.setState(idNoNamespace, { val: state.val, ack: true });
              await this.refreshSettings();
            }).catch((error) => {
              this.log.warn(`(settings) Unable to execute action: ${error}`);
            });
          } else {
            this.log.warn(`Unable to change setting of ${id} - settingsKey not found`);
          }
        } else if (idNoNamespace === "display.power") {
          this.log.debug(`changing display power to ${state.val}`);
          this.apiClient.display.setPower(!!state.val).then(async () => {
            await this.setState(idNoNamespace, { val: state.val, ack: true });
          }).catch((error) => {
            this.log.warn(`(power) Unable to execute action: ${error}`);
          });
        } else if (idNoNamespace === "display.overlay") {
          const overlay = state.val ? String(state.val) : "none";
          this.log.debug(`changing global weather overlay to ${overlay}`);
          (overlay === "none" ? this.apiClient.display.clearOverlay() : this.apiClient.display.setOverlay(overlay)).then(async () => {
            await this.setState(idNoNamespace, { val: overlay, ack: true });
          }).catch((error) => {
            this.log.warn(`(overlay) Unable to execute action: ${error}`);
          });
        } else if (idNoNamespace === "device.sleep") {
          if (!this.capabilities.sleep) {
            this.log.warn(
              `(device/sleep) Sleep mode is not supported by this device (it would not wake up again) - use display.power instead`
            );
            await this.setState(idNoNamespace, { val: 0, ack: true, c: "not supported" });
            return;
          }
          this.log.debug(`enable sleep mode of device for ${state.val} ms`);
          this.apiClient.device.sleep(Number(state.val)).then(async () => {
            await this.setState(idNoNamespace, { val: state.val, ack: true });
            await this.setApiConnected(false);
          }).catch((error) => {
            this.log.warn(`(device/sleep) Unable to execute action: ${error}`);
          });
        } else if (idNoNamespace.startsWith("display.moodlight.")) {
          this.updateMoodlightByStates().then(async () => {
            await this.setState(idNoNamespace, { val: state.val, ack: true });
          }).catch((error) => {
            this.log.warn(`(moodlight) Unable to execute action: ${error}`);
          });
        } else if (idNoNamespace.startsWith("audio.radio.")) {
          this.radio.onStateChange(idNoNamespace, state).catch((error) => {
            this.log.warn(`(radio) Unable to execute action: ${error}`);
          });
        } else if (idNoNamespace.startsWith("audio.mp3.")) {
          this.mp3.onStateChange(idNoNamespace, state).catch((error) => {
            this.log.warn(`(mp3) Unable to execute action: ${error}`);
          });
        } else if (idNoNamespace.startsWith("audio.melody.")) {
          this.melody.onStateChange(idNoNamespace, state).catch((error) => {
            this.log.warn(`(melody) Unable to execute action: ${error}`);
          });
        } else if (idNoNamespace === "device.reboot") {
          this.apiClient.device.reboot().then(async () => {
            this.log.info("rebooting device");
            await this.setState(idNoNamespace, { val: state.val, ack: true });
            await this.setApiConnected(false);
          }).catch((error) => {
            this.log.warn(`(device/reboot) Unable to execute action: ${error}`);
          });
        } else if (idNoNamespace === "notification.app") {
          const appName = state.val === null || state.val === void 0 ? "" : String(state.val).trim();
          if (appName) {
            this.renderAppNotification(appName).then((payload) => this.apiClient.notifications.send(payload)).then(async () => {
              await this.setState(idNoNamespace, { val: state.val, ack: true });
            }).catch((error) => {
              this.log.warn(`(notification.app) Unable to show app "${appName}": ${error}`);
            });
          } else {
            await this.setState(idNoNamespace, { val: state.val, ack: true });
          }
        } else if (idNoNamespace === "notification.dismiss") {
          this.apiClient.notifications.dismiss().then(async () => {
            this.log.info("dismissed notifications");
            await this.setState(idNoNamespace, { val: state.val, ack: true });
          }).catch((error) => {
            this.log.warn(`(notifications/active) Unable to execute action: ${error}`);
          });
        } else if (idNoNamespace === "apps.next") {
          this.log.debug("switching to next app");
          this.apiClient.apps.next().then(async () => {
            await this.setState(idNoNamespace, { val: state.val, ack: true });
          }).catch((error) => {
            this.log.warn(`(apps/next) Unable to execute action: ${error}`);
          });
        } else if (idNoNamespace === "apps.prev") {
          this.log.debug("switching to previous app");
          this.apiClient.apps.previous().then(async () => {
            await this.setState(idNoNamespace, { val: state.val, ack: true });
          }).catch((error) => {
            this.log.warn(`(apps/previous) Unable to execute action: ${error}`);
          });
        } else if (idNoNamespace.match(/indicator\.[0-9]{1}\..*$/g)) {
          const matches = idNoNamespace.match(/indicator\.([0-9]{1})\.(.*)$/);
          const indicatorNo = matches ? parseInt(matches[1]) : void 0;
          const action = matches ? matches[2] : void 0;
          this.log.debug(`Changed indicator ${indicatorNo} with action ${action}`);
          if (indicatorNo === 1 || indicatorNo === 2 || indicatorNo === 3) {
            this.updateIndicatorByStates(indicatorNo).then(async () => {
              await this.setState(idNoNamespace, { val: state.val, ack: true });
            }).catch((error) => {
              this.log.warn(`(indicator) Unable to perform action: ${error}`);
            });
          }
        } else if (idNoNamespace === "device.firmware.checkUpdate") {
          this.checkFirmwareUpdate().catch(async (error) => {
            this.log.warn(`(firmware/update-check) Unable to check for updates: ${error}`);
            await this.setState("device.firmware.status", {
              val: `Check failed: ${error instanceof Error ? error.message : String(error)}`,
              ack: true
            });
            await this.setState(idNoNamespace, { val: true, ack: true });
          });
        } else if (idNoNamespace === "device.firmware.install") {
          this.installFirmwareUpdate().catch(async (error) => {
            this.log.warn(`(firmware/update) Unable to install update: ${error}`);
            await this.setState("device.firmware.status", {
              val: `Install failed: ${error instanceof Error ? error.message : String(error)}`,
              ack: true
            });
            await this.setState(idNoNamespace, { val: true, ack: true });
          });
        }
      } else {
        this.log.warn(
          `Unable to perform action for ${idNoNamespace} - API is not connected (device not reachable?)`
        );
      }
    }
  }
  /**
   * Display of the device for layouts (undefined: capabilities not loaded yet)
   */
  getDisplayInfo() {
    if (!this.capabilities.loaded || !this.capabilities.display) {
      return void 0;
    }
    return {
      width: this.capabilities.display.width,
      height: this.capabilities.display.height,
      layouts: this.capabilities.layouts,
      fonts: this.capabilities.fonts,
      uppercase: this.uppercase
    };
  }
  /**
   * Page of an app with the current values as notification (without the lifetime of the app)
   *
   * @param name - name of an app of the instance configuration shown on this device
   */
  async renderAppNotification(name) {
    var _a;
    const app = this.findUserApp(name);
    if (!app) {
      throw new Error(`App "${name}" is not shown on this device`);
    }
    const result = await app.renderPage();
    if (!result.payload) {
      throw new Error((_a = result.error) != null ? _a : "unable to render the app");
    }
    const { lifetimeMs, lifetimeExpiry, ...payload } = result.payload;
    return payload;
  }
  /**
   * Notification at the end of a timer - once, even if several apps show the timer
   *
   * @param timer - timer that has ended
   * @param sound - play a sound
   */
  async notifyTimerEnd(timer, sound) {
    var _a;
    const key = `${timer.id}@${timer.end}`;
    if (!this.apiClient || !this.apiConnected || this.endedTimers.has(key)) {
      return;
    }
    this.endedTimers.add(key);
    const text = (_a = TIMER_ENDED[this.adapter.language]) != null ? _a : TIMER_ENDED.en;
    try {
      await this.apiClient.notifications.send({
        text: timer.label ? `${timer.label}: ${text}` : text,
        name: "timer",
        durationMs: 1e4,
        repeat: 1,
        wakeup: true,
        ...sound ? { sound: { rtttl: TIMER_SOUND } } : {}
      });
    } catch (error) {
      this.log.warn(`Unable to show the end of a timer: ${this.errorToString(error)}`);
    }
  }
  /**
   * App of the instance configuration by name
   *
   * @param name - name of the app
   */
  findUserApp(name) {
    const app = this.findAppWithName(name);
    return app instanceof import_user.AppType.UserApp ? app : void 0;
  }
  getWeatherOverlays() {
    return ["none", ...this.capabilities.overlays];
  }
  getPalettes() {
    return ["none", ...this.capabilities.palettes];
  }
  getPaletteEffects() {
    return ["none", ...this.capabilities.paletteEffects];
  }
  /**
   * Icons stored on the device (folder /ICONS) for the admin selection
   */
  async getIconList() {
    if (!this.apiClient || !this.apiConnected) {
      return [];
    }
    const fileList = await this.apiClient.files.list("/ICONS");
    const names = new Set(
      fileList.files.filter((f) => /\.(gif|jpg)$/i.test(f.name) && !f.name.startsWith(import_timer_style.RAINBOW_PREFIX)).map((f) => f.name.replace(/\.(gif|jpg)$/i, ""))
    );
    return [...names].sort((a, b) => a.localeCompare(b, void 0, { numeric: true })).map((name) => ({ value: name, label: name }));
  }
  /**
   * Stores the animated rainbow for timers on the device if it is missing
   *
   * @param size - size of the page
   * @param size.width - width in pixels
   * @param size.height - height in pixels
   */
  ensureRainbow(size) {
    const name = (0, import_timer_style.rainbowIcon)(size.width, size.height);
    let stored = this.rainbows.get(name);
    if (!stored) {
      stored = (async () => {
        try {
          const { files } = this.apiClient;
          if (!(await files.list("/ICONS")).files.some((f) => f.name === `${name}.gif`)) {
            await files.uploadIcon(`${name}.gif`, (0, import_timer_style.rainbowGif)(size.width, size.height));
          }
          return true;
        } catch (error) {
          this.log.warn(`Unable to store the rainbow for timers: ${this.errorToString(error)}`);
          return false;
        }
      })();
      this.rainbows.set(name, stored);
    }
    return stored;
  }
  /** Checks again whether the rainbow is on the device (e.g. after an app was refused) */
  forgetRainbow() {
    this.rainbows.clear();
  }
  async setApiConnected(connection) {
    if (connection !== this.apiConnected) {
      this.forgetRainbow();
      await this.setStateChangedAsync("info.connection", { val: connection, ack: true });
      this.apiConnected = connection;
      await this.adapter.updateConnectionState();
      if (connection) {
        this.log.debug("API is online");
        await this.resyncDevice();
      } else {
        if (this.downloadScreenContentInterval) {
          this.clearInterval(this.downloadScreenContentInterval);
          this.downloadScreenContentInterval = void 0;
        }
        this.lastUptimeSeconds = void 0;
        this.resyncFailedSteps.clear();
        this.log.debug("API is offline");
      }
    }
  }
  /**
   * Transfers everything the device should know (settings, apps, app order, indicators, ...).
   * Called when the device comes online and when a reboot was detected (pushed apps are held in RAM only).
   * Each step is executed on its own - failed steps are retried with the next state refresh.
   *
   * @param onlySteps - just execute these steps (retry of failed steps)
   */
  async resyncDevice(onlySteps) {
    if (!onlySteps) {
      this.sendWelcomeNotification();
    }
    const steps = [
      ["settings", () => this.refreshSettings()],
      ["capabilities", () => this.refreshCapabilities()],
      ["display", () => this.refreshDisplay()],
      ["audio", () => this.refreshAudio(true)],
      ["apps", () => this.createAppObjects()],
      ["indicators", () => this.updateAllIndicatorsByStates()],
      ["moodlight", () => this.updateMoodlightByStates()],
      ["screenContent", () => this.initScreenContentDownload()]
    ];
    const failedSteps = /* @__PURE__ */ new Set();
    for (const [step, fn] of steps) {
      if (onlySteps && !onlySteps.has(step)) {
        continue;
      }
      try {
        await fn();
      } catch (error) {
        failedSteps.add(step);
        this.log.debug(`[resyncDevice] Step "${step}" failed: ${error}`);
        if (!this.apiConnected) {
          break;
        }
      }
    }
    if (failedSteps.size > 0) {
      const msg = `[resyncDevice] Unable to transfer ${[...failedSteps].join(", ")} - retrying with next refresh`;
      if (this.resyncFailedSteps.size === 0) {
        this.log.warn(msg);
      } else {
        this.log.debug(msg);
      }
    } else if (this.resyncFailedSteps.size > 0) {
      this.log.info("[resyncDevice] Transferred all remaining data successfully");
    }
    this.resyncFailedSteps = failedSteps;
  }
  sendWelcomeNotification() {
    var _a;
    if (!this.welcomeSent) {
      this.apiClient.notifications.send({
        durationMs: 2e3,
        draw: [
          ["circle", 3, 4, 3, "#164477"],
          // ["circle", cx, cy, r, color]
          ["line", 3, 3, 3, 8, "#3399cc"],
          // ["line", x1, y1, x2, y2, color]
          ["pixel", 3, 1, "#3399cc"],
          // ["pixel", x, y, color]
          ["text", 10, 2, (_a = this.adapter.version) != null ? _a : "", "#164477"]
          // ["text", x, y, "HI", color]
        ]
      }).then(() => {
        this.welcomeSent = true;
      }).catch((error) => {
        this.log.warn(`(welcome notification) Unable to send: ${error}`);
      });
    }
  }
  async initScreenContentDownload() {
    if (this.config.downloadScreenContent) {
      if (!this.downloadScreenContentInterval) {
        this.log.debug(
          `[initScreenContentDownload] Downloading screen contents every ${this.config.downloadScreenContentInterval} seconds`
        );
        const downloadInterval = Math.min(Math.max(this.config.downloadScreenContentInterval, 5), 86400) * 1e3;
        this.downloadScreenContentInterval = this.setInterval(() => {
          if (this.apiClient && this.apiConnected) {
            this.apiClient.display.getScreen().then(async (screen) => {
              await this.setStateChangedAsync("display.content", {
                val: (0, import_screen.screenToSvg)(screen),
                ack: true
              });
            }).catch((error) => {
              this.log.debug(`(display/screen) received error: ${error}`);
            });
          }
        }, downloadInterval);
      }
    } else {
      await this.setState("display.content", {
        val: `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="160"/>`,
        ack: true,
        c: "Feature disabled",
        q: 1
      });
    }
  }
  async getFirmwareUpdateInfo() {
    await this.setStateChangedAsync("device.firmware.available", { val: false, ack: true });
    const result = await new import_awtrix_ng_api.FirmwareUpdater(this.apiClient).check({ timeout: 1e4 });
    this.currentVersion = result.currentVersion;
    await this.setStateChangedAsync("device.firmware.latestVersion", { val: result.latestVersion, ack: true });
    await this.setStateChangedAsync("device.firmware.available", { val: result.available, ack: true });
    return result.available ? result.update : null;
  }
  async checkFirmwareUpdate() {
    if (this.firmwareUpdateBusy) {
      return;
    }
    this.firmwareUpdateBusy = true;
    await this.setState("device.firmware.status", { val: "Checking for firmware updates", ack: true });
    try {
      const update = await this.getFirmwareUpdateInfo();
      await this.setState("device.firmware.checkUpdate", { val: true, ack: true });
      if (update) {
        await this.setState("device.firmware.status", {
          val: `Update ${update.version} is available`,
          ack: true
        });
        this.log.info(`Firmware update ${update.version} is available`);
      } else {
        await this.setState("device.firmware.status", {
          val: "No firmware update available",
          ack: true
        });
        this.log.info("No firmware update is available");
      }
    } finally {
      this.firmwareUpdateBusy = false;
    }
  }
  async installFirmwareUpdate() {
    if (this.firmwareUpdateBusy) {
      return;
    }
    this.firmwareUpdateBusy = true;
    await this.setState("device.firmware.status", { val: "Preparing firmware update", ack: true });
    try {
      const update = await this.getFirmwareUpdateInfo();
      if (!update) {
        await this.setState("device.firmware.status", {
          val: "No firmware update available",
          ack: true
        });
        this.log.info("No firmware update is available to install");
        return;
      }
      const updater = new import_awtrix_ng_api.FirmwareUpdater(this.apiClient);
      await this.setState("device.firmware.status", {
        val: `Downloading firmware ${update.version}`,
        ack: true
      });
      const firmware = await updater.download(update);
      await this.setState("device.firmware.status", {
        val: `Installing firmware ${update.version}`,
        ack: true
      });
      await this.apiClient.system.updateFirmware(firmware, update.image);
      await this.setState("device.firmware.install", { val: true, ack: true });
      await this.setState("device.firmware.status", { val: "Device is rebooting", ack: true });
      this.log.info(`Installing firmware update ${update.version}`);
      await this.setApiConnected(false);
    } finally {
      this.firmwareUpdateBusy = false;
    }
  }
  refreshState() {
    this.log.debug("refreshing device state");
    this.apiClient.device.get().then(async (content) => {
      var _a, _b, _c, _d, _e;
      this.lastConnectionError = void 0;
      const expectedId = (0, import_discovery.normalizeDeviceId)(this.definition.deviceId);
      if (expectedId && content.uid && (0, import_discovery.normalizeDeviceId)(content.uid) !== expectedId) {
        if (!this.wrongDeviceWarned) {
          this.log.warn(
            `Another device answers at ${this.apiClient.baseUrl} (uid ${content.uid}, expected ${expectedId}) - searching the configured device in the network`
          );
          this.wrongDeviceWarned = true;
        }
        await this.setApiConnected(false);
        await this.relocateDevice("another device answers");
        return;
      }
      this.wrongDeviceWarned = false;
      if (!this.objectsCreated) {
        this.log.info("Device reached for the first time - creating its objects");
        await this.createDeviceObjects();
      }
      const rebootDetected = this.apiConnected && this.lastUptimeSeconds !== void 0 && content.uptimeSeconds < this.lastUptimeSeconds;
      this.lastUptimeSeconds = content.uptimeSeconds;
      if (rebootDetected) {
        this.log.info("Device was rebooted - transferring apps and settings again");
        await this.resyncDevice();
      } else if (this.apiConnected && this.resyncFailedSteps.size > 0) {
        await this.resyncDevice(new Set(this.resyncFailedSteps));
      } else {
        await this.setApiConnected(true);
      }
      this.currentVersion = String(content.version);
      if (!this.firmwareUpdateCheckedOnStartup) {
        this.firmwareUpdateCheckedOnStartup = true;
        this.checkFirmwareUpdate().catch(async (error) => {
          this.log.warn(`(firmware/update-check) Startup check failed: ${error}`);
          await this.setState("device.firmware.status", {
            val: `Check failed: ${error instanceof Error ? error.message : String(error)}`,
            ack: true
          });
        });
      }
      if (this.currentVersion && (0, import_awtrix_ng_api.compareFirmwareVersions)(this.adapter.supportedVersion, this.currentVersion) > 0 && !this.displayedVersionWarning) {
        this.log.warn(
          `You should update your Awtrix NG firmware - supported version of this adapter is ${this.adapter.supportedVersion} (or later). Your current version is ${this.currentVersion}`
        );
        this.displayedVersionWarning = true;
      }
      await this.setStateChangedAsync("meta.uid", { val: content.uid, ack: true });
      await this.setStateChangedAsync("meta.version", { val: content.version, ack: true });
      await this.setStateChangedAsync("meta.boardType", { val: content.boardType, ack: true });
      await this.setStateChangedAsync("meta.model", { val: (0, import_device_config.boardName)(content.boardType), ack: true });
      await this.setStateChangedAsync("meta.soc", { val: content.soc, ack: true });
      await this.setStateChangedAsync("sensor.lux", { val: (_a = content.lightLevel) != null ? _a : null, ack: true });
      await this.setStateChangedAsync("sensor.temp", { val: (_b = content.temperature) != null ? _b : null, ack: true });
      await this.setStateChangedAsync("sensor.humidity", { val: (_c = content.humidity) != null ? _c : null, ack: true });
      await this.setStateChangedAsync("display.brightness", { val: content.brightness, ack: true });
      await this.setStateChangedAsync("device.battery", { val: (_d = content.batteryPercent) != null ? _d : null, ack: true });
      await this.setStateChangedAsync("device.usbPower", { val: (_e = content.usbPower) != null ? _e : null, ack: true });
      await this.setStateChangedAsync("device.ipAddress", { val: content.ipAddress, ack: true });
      await this.setStateChangedAsync("device.wifiSignal", { val: content.wifiRssi, ack: true });
      await this.setStateChangedAsync("device.freeRAM", { val: content.freeHeapBytes, ack: true });
      await this.setStateChangedAsync("device.uptime", { val: content.uptimeSeconds, ack: true });
      if (this.capabilities.loaded && !this.resyncFailedSteps.has("audio")) {
        await this.refreshAudio(false).catch((error) => {
          this.log.debug(`[refreshState] Unable to refresh audio: ${error}`);
        });
      }
    }).catch((error) => {
      this.currentVersion = void 0;
      this.logRequestError(error);
      this.log.debug(`(stats) received error - API is now offline: ${error}`);
      this.setApiConnected(false).catch((err) => {
        this.log.warn(`[refreshState] Set API connected to false failed: ${err}`);
      });
      if (error instanceof import_awtrix_ng_api.AwtrixConnectionError) {
        this.relocateDevice("device not reachable").catch((error2) => {
          this.log.debug(`[refreshState] Search for device failed: ${error2}`);
        });
      }
    });
    this.log.debug("re-creating refresh state timeout");
    this.refreshStateTimeout = this.refreshStateTimeout || this.setTimeout(() => {
      this.refreshStateTimeout = void 0;
      this.refreshState();
    }, 60 * 1e3);
  }
  flattenObject(obj, prefix = "") {
    return Object.keys(obj).reduce((acc, key) => {
      const newPath = prefix ? `${prefix}.${key}` : key;
      const value = obj[key];
      if (typeof value === "object" && value !== null && !Array.isArray(value)) {
        Object.assign(acc, this.flattenObject(value, newPath));
      } else {
        acc[newPath] = value;
      }
      return acc;
    }, {});
  }
  async refreshSettings() {
    var _a, _b;
    try {
      const content = this.flattenObject(await this.apiClient.settings.get());
      if (typeof content.uppercase === "boolean" && content.uppercase !== this.uppercase) {
        this.uppercase = content.uppercase;
        if (this.capabilities.loaded && !this.capabilities.layouts) {
          for (const app of this.apps) {
            if (app instanceof import_user.AppType.UserApp) {
              await app.refresh();
            }
          }
        }
      }
      const settingsStates = await this.getObjectViewAsync("system", "state", {
        startkey: `${this.namespace}.settings.`,
        endkey: `${this.namespace}.settings.\u9999`
      });
      const knownSettings = {};
      for (const settingsObj of settingsStates.rows) {
        if ((_b = (_a = settingsObj.value) == null ? void 0 : _a.native) == null ? void 0 : _b.settingsKey) {
          knownSettings[settingsObj.value.native.settingsKey] = {
            id: this.removeNamespace(settingsObj.id),
            role: settingsObj.value.common.role
          };
        }
      }
      const unknownSettings = [];
      for (const [settingsKey, val] of Object.entries(content)) {
        if (Object.prototype.hasOwnProperty.call(knownSettings, settingsKey)) {
          this.log.debug(
            `[refreshSettings] updating settings value "${knownSettings[settingsKey].id}" to ${String(val)}`
          );
          await this.setStateChangedAsync(knownSettings[settingsKey].id, {
            val,
            ack: true,
            c: "Updated from API"
          });
        } else {
          unknownSettings.push(settingsKey);
        }
      }
      this.log.debug(`[refreshSettings] Missing setting objects for keys: ${JSON.stringify(unknownSettings)}`);
    } catch (error) {
      this.log.debug(`(settings) Received error: ${error}`);
      throw error;
    }
  }
  async refreshCapabilities() {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i;
    const capabilities = await this.apiClient.device.capabilities();
    this.log.debug(`[refreshCapabilities] Existing capabilities "${JSON.stringify(capabilities)}"`);
    this.capabilities = {
      loaded: true,
      effects: (_a = capabilities.effects) != null ? _a : DEFAULT_CAPABILITIES.effects,
      overlays: (_b = capabilities.overlays) != null ? _b : DEFAULT_CAPABILITIES.overlays,
      palettes: (_c = capabilities.palettes) != null ? _c : DEFAULT_CAPABILITIES.palettes,
      paletteEffects: (_d = capabilities.paletteEffects) != null ? _d : DEFAULT_CAPABILITIES.paletteEffects,
      transitions: (_e = capabilities.transitions) != null ? _e : DEFAULT_CAPABILITIES.transitions,
      radio: ((_f = capabilities.audio) == null ? void 0 : _f.radio) === true,
      mp3: ((_g = capabilities.audio) == null ? void 0 : _g.mp3) === true,
      melody: ((_h = capabilities.audio) == null ? void 0 : _h.rtttl) === true,
      // platform is missing on older firmware (ESP32 only)
      sleep: !capabilities.platform || capabilities.platform.id === "esp32",
      display: capabilities.display && capabilities.display.width > 0 && capabilities.display.height > 0 ? { width: capabilities.display.width, height: capabilities.display.height } : null,
      layouts: !!capabilities.layouts,
      fonts: ((_i = capabilities.fonts) != null ? _i : []).map((f) => f.name).filter((name) => typeof name === "string")
    };
    const states = {};
    for (const transition of this.capabilities.transitions) {
      states[transition] = transition;
    }
    await this.extendObject("settings.apps.transitionEffect", { common: { states } });
    const overlayStates = {};
    for (const overlay of this.getWeatherOverlays()) {
      overlayStates[overlay] = overlay;
    }
    await this.extendObject("display.overlay", { common: { states: overlayStates } });
  }
  /**
   * State of the display which is not part of GET device (e.g. global weather overlay)
   */
  async refreshDisplay() {
    const display = await this.apiClient.display.get();
    await this.setStateChangedAsync("display.overlay", { val: display.overlay || "none", ack: true });
  }
  /**
   * Radio stations, mp3 files, melodies and playback state (just if supported by the device).
   * Objects of unsupported features are deleted.
   *
   * @param forceObjectSync - create / check objects even if the lists are unchanged
   */
  async refreshAudio(forceObjectSync) {
    if (!this.capabilities.loaded) {
      throw new Error("capabilities of device unknown");
    }
    const players = [
      [this.radio, this.capabilities.radio],
      [this.mp3, this.capabilities.mp3],
      [this.melody, this.capabilities.melody]
    ];
    const audioState = players.some(([, supported]) => supported) ? await this.apiClient.audio.getState() : void 0;
    const errors = [];
    for (const [player, supported] of players) {
      try {
        if (supported) {
          await player.refresh(forceObjectSync, audioState);
        } else {
          await player.remove();
        }
      } catch (error) {
        errors.push(this.errorToString(error));
      }
    }
    if (errors.length > 0) {
      throw new Error(errors.join(", "));
    }
  }
  isValidUserAppName(name) {
    const reservedNames = [
      // builtin apps
      "time",
      "date",
      "temperature",
      "humidity",
      "battery",
      "status",
      // script of this adapter
      import_clock_reserve.CLOCK_RESERVE_NAME.toLowerCase(),
      // reserved by the device (routes)
      "active",
      "next",
      "previous",
      "order",
      // would collide with the state apps.prev
      "prev"
    ];
    return (0, import_awtrix_ng_api.isValidAppName)(name) && !reservedNames.includes(name.toLowerCase());
  }
  findAppWithName(name) {
    return this.apps.find((app) => app.getName() === name);
  }
  async createAppObjects() {
    var _a;
    if (!this.apiClient || !this.apiConnected) {
      throw new Error("API_OFFLINE");
    }
    const apiClient = this.apiClient;
    let content;
    try {
      content = await apiClient.apps.list();
    } catch (error) {
      this.log.debug(`[createAppObjects] received error: ${error}`);
      throw error;
    }
    const userAppDefs = ((_a = this.config.apps) != null ? _a : []).filter((a) => (0, import_device_config.appMatchesDevice)(a, this.name));
    const builtinApps = content.filter((a) => a.origin === "builtin").map((a) => a.name);
    const scriptApps = content.filter((a) => a.origin === "script" && a.name !== import_clock_reserve.CLOCK_RESERVE_NAME).map((a) => a.name);
    for (const app of [...this.apps]) {
      const vanished = app instanceof import_builtin.AppType.Builtin && !builtinApps.includes(app.getName()) || app instanceof import_script.AppType.Script && !scriptApps.includes(app.getName());
      if (vanished) {
        this.log.debug(`[createAppObjects] app "${app.getName()}" is not present on the device anymore`);
        await app.unloadAsync(false);
        this.apps.splice(this.apps.indexOf(app), 1);
      }
    }
    for (const builtinAppName of builtinApps) {
      if (!this.findAppWithName(builtinAppName)) {
        this.apps.push(new import_builtin.AppType.Builtin(apiClient, this, builtinAppName));
      }
    }
    for (const scriptAppName of scriptApps) {
      if (!this.findAppWithName(scriptAppName)) {
        this.apps.push(new import_script.AppType.Script(apiClient, this, scriptAppName));
      }
    }
    for (const definition of userAppDefs) {
      if (!this.isValidUserAppName(definition.name)) {
        this.log.warn(
          `App name "${definition.name}" is invalid or reserved (allowed: A-Z, a-z, 0-9, _ and -, max. 32 characters). Skipping app!`
        );
      } else if (!this.findAppWithName(definition.name)) {
        this.apps.push(new import_user.AppType.UserApp(apiClient, this, definition));
      }
    }
    const userApps = userAppDefs.map((a) => a.name);
    const allApps = [...builtinApps, ...scriptApps, ...userApps.filter((name) => !scriptApps.includes(name))];
    const appsAll = [];
    const appsKeep = [];
    const failedApps = [];
    const existingChannels = await this.getObjectViewAsync("system", "channel", {
      startkey: `${this.namespace}.apps.`,
      endkey: `${this.namespace}.apps.\u9999`
    });
    for (const existingChannel of existingChannels.rows) {
      const id = this.removeNamespace(existingChannel.id);
      if (id.split(".").length === 2) {
        appsAll.push(id);
      }
    }
    this.initializingApps = true;
    for (const name of allApps) {
      const isBuiltinApp = builtinApps.includes(name);
      const isScriptApp = scriptApps.includes(name);
      const isUserApp = userApps.includes(name);
      const app = this.findAppWithName(name);
      if (app) {
        this.log.debug(`[createAppObjects] found (keep): apps.${app.getNameClean()}`);
        appsKeep.push(`apps.${app.getNameClean()}`);
        try {
          await this.extendObject(`apps.${app.getNameClean()}`, {
            type: "channel",
            common: {
              name: `App ${name}`,
              desc: `${app.getDescription()} app`,
              icon: app.getIconForObjectTree()
            },
            native: {
              isBuiltinApp,
              isScriptApp,
              isUserApp
            }
          });
          const appInfo = content.find((a) => a.name === app.getName());
          await app.createObjects();
          await app.init(appInfo);
          await app.refresh();
        } catch (error) {
          failedApps.push(name);
          this.log.warn(`[createAppObjects] Unable to initialize app "${name}": ${error}`);
        }
      }
    }
    this.initializingApps = false;
    for (const app of appsAll) {
      if (!appsKeep.includes(app)) {
        await this.delObjectAsync(app, { recursive: true });
        this.log.debug(`[createAppObjects] deleted: ${app}`);
      }
    }
    await this.runAppOrderExclusive(() => this.normalizeAppOrder());
    await this.sendAppOrder();
    await this.updateClockReserve(content);
    if (failedApps.length > 0) {
      throw new Error(`Unable to initialize apps: ${failedApps.join(", ")}`);
    }
    return appsKeep.length;
  }
  /**
   * While the built-in time is switched off, a script shows the time as long as the own clock app is missing
   * (e.g. ioBroker is not running) - else the display would stay dark. The script is removed if it is not needed.
   *
   * @param content - apps of the device
   */
  async updateClockReserve(content) {
    const client = this.apiClient;
    const display = this.getDisplayInfo();
    if (!client || !display) {
      return;
    }
    try {
      const list = content != null ? content : await client.apps.list();
      const installed = list.some((a) => a.name === import_clock_reserve.CLOCK_RESERVE_NAME && a.origin === "script");
      const clock = this.apps.find((a) => a instanceof import_user.AppType.UserApp && a.isClock() && a.enabled());
      const builtin = this.findAppWithName("Time");
      if (!clock || !builtin || builtin.enabled()) {
        if (installed) {
          await client.scripts.delete(import_clock_reserve.CLOCK_RESERVE_NAME);
        }
        return;
      }
      const auth = this.adapter.getAuth(this.definition);
      const source = (0, import_clock_reserve.clockReserveScript)(
        clock.getName(),
        display,
        auth ? `Basic ${Buffer.from(`${auth.username}:${auth.password}`).toString("base64")}` : void 0
      );
      if (!installed || await client.scripts.getSource(import_clock_reserve.CLOCK_RESERVE_NAME) !== source) {
        const result = await client.scripts.install(import_clock_reserve.CLOCK_RESERVE_NAME, source);
        if (result.error) {
          throw new Error(result.error.message);
        }
        this.log.info("Installed the script that shows the time while ioBroker is not running");
      }
    } catch (error) {
      this.log.warn(`Unable to update the script "${import_clock_reserve.CLOCK_RESERVE_NAME}": ${this.errorToString(error)}`);
    }
  }
  /** An app has been switched on or off */
  async appEnabledChanged() {
    await this.updateClockReserve();
  }
  async refreshAppOrder() {
    if (this.apiClient && this.apiConnected && !this.initializingApps) {
      try {
        await this.sendAppOrder();
      } catch (err) {
        this.log.error(`[refreshAppOrder] Failed to change app order: ${err}`);
      }
    }
  }
  /**
   * Operations on the app order are executed one after another (e.g. multiple slot changes at once)
   *
   * @param fn - operation
   */
  async runAppOrderExclusive(fn) {
    const result = this.appOrderLock.then(fn);
    this.appOrderLock = result.catch(() => void 0);
    return result;
  }
  /**
   * All apps sorted by their current position (apps without position at the end)
   */
  getAppsSortedBySlot() {
    return [...this.apps].sort(
      (a, b) => {
        var _a, _b;
        return ((_a = a.getSlot()) != null ? _a : Number.MAX_SAFE_INTEGER) - ((_b = b.getSlot()) != null ? _b : Number.MAX_SAFE_INTEGER) || a.getName().localeCompare(b.getName());
      }
    );
  }
  /**
   * Brings the positions of all apps into a dense order (0 ... n-1). Apps without a position
   * (new apps or first start) are appended - sorted by their position on the device.
   */
  async normalizeAppOrder() {
    const appsWithSlot = this.apps.filter((a) => a.getSlot() !== null);
    const appsWithoutSlot = this.apps.filter((a) => a.getSlot() === null).sort(
      (a, b) => {
        var _a, _b;
        return ((_a = a.getDeviceSlot()) != null ? _a : Number.MAX_SAFE_INTEGER) - ((_b = b.getDeviceSlot()) != null ? _b : Number.MAX_SAFE_INTEGER) || a.getName().localeCompare(b.getName());
      }
    );
    const sorted = [
      ...appsWithSlot.sort((a, b) => a.getSlot() - b.getSlot() || a.getName().localeCompare(b.getName())),
      ...appsWithoutSlot
    ];
    await this.applyAppSlots(sorted);
  }
  /**
   * Sets the position of each app to its index in the given list and updates the slot states
   *
   * @param sorted - all apps in the new order
   * @param movedApp - app which has been moved by the user (state is acknowledged even if unchanged)
   */
  async applyAppSlots(sorted, movedApp) {
    for (const [index, app] of sorted.entries()) {
      const changed = app.getSlot() !== index;
      app.setSlot(index);
      if (changed || app === movedApp) {
        await this.setState(`apps.${app.getNameClean()}.slot`, { val: index, ack: true, c: "app order" });
      } else {
        await this.setStateChangedAsync(`apps.${app.getNameClean()}.slot`, { val: index, ack: true });
      }
    }
  }
  /**
   * Moves the app to the given position - all other apps are shifted
   *
   * @param app - app to move
   * @param position - new position (0 = first)
   */
  async moveApp(app, position) {
    await this.runAppOrderExclusive(async () => {
      const sorted = this.getAppsSortedBySlot().filter((a) => a !== app);
      const index = Math.max(0, Math.min(Math.round(position), sorted.length));
      sorted.splice(index, 0, app);
      await this.applyAppSlots(sorted, app);
    });
    await this.refreshAppOrder();
  }
  /**
   * Transfers the order of all apps. Disabled apps are part of the order too (and listed in disabled),
   * so they keep their place on the device and apps.setEnabled() switches them on at the right position.
   * The device switches on every app which is not listed in disabled - so always send all disabled apps.
   */
  async sendAppOrder() {
    await this.apiClient.apps.setOrder({
      order: this.getAppsSortedBySlot().map((a) => a.getName()),
      disabled: this.apps.filter((a) => !a.enabled()).map((a) => a.getName())
    });
  }
  async updateAllIndicatorsByStates() {
    const errors = [];
    for (const i of [1, 2, 3]) {
      try {
        await this.updateIndicatorByStates(i);
      } catch (error) {
        errors.push(`indicator ${i}: ${this.errorToString(error)}`);
      }
    }
    if (errors.length > 0) {
      throw new Error(errors.join(", "));
    }
  }
  async updateIndicatorByStates(index) {
    this.log.debug(`Updating indicator with index ${index}`);
    const indicatorStates = await this.getStatesAsync(`indicator.${index}.*`);
    const indicatorValues = Object.entries(indicatorStates).reduce(
      (acc, [objId, state]) => ({
        ...acc,
        [this.removeNamespace(objId)]: state.val
      }),
      {}
    );
    if (indicatorValues[`indicator.${index}.active`]) {
      const indicator = {
        color: indicatorValues[`indicator.${index}.color`]
      };
      if (indicator.color !== "0") {
        const blink = indicatorValues[`indicator.${index}.blink`];
        if (blink > 0) {
          indicator.blinkMs = blink;
        } else {
          const fade = indicatorValues[`indicator.${index}.fade`];
          indicator.fadeMs = fade;
        }
      }
      return this.apiClient.indicators.set(index, indicator);
    }
    return this.apiClient.indicators.clear(index);
  }
  async updateMoodlightByStates() {
    this.log.debug(`Updating moodlight`);
    const moodlightStates = await this.getStatesAsync("display.moodlight.*");
    const moodlightValues = Object.entries(moodlightStates).reduce(
      (acc, [objId, state]) => ({
        ...acc,
        [this.removeNamespace(objId)]: state.val
      }),
      {}
    );
    if (moodlightValues["display.moodlight.active"]) {
      const moodlight = {
        brightness: moodlightValues["display.moodlight.brightness"],
        color: String(moodlightValues["display.moodlight.color"]).toUpperCase()
      };
      return this.apiClient.display.setMoodlight(moodlight);
    }
    return this.apiClient.display.disableMoodlight();
  }
  errorToString(error) {
    return error instanceof Error ? error.message : String(error);
  }
  logRequestError(error) {
    var _a;
    if (error instanceof import_awtrix_ng_api.AwtrixApiError) {
      if (error.isUnauthorized) {
        this.log.warn(
          "Unable to perform request. Looks like the device is protected with username / password. Check instance configuration!"
        );
      } else {
        this.log.warn(`received error response: ${error.message}`);
      }
    } else if (error instanceof import_awtrix_ng_api.AwtrixConnectionError) {
      const connectionError = (_a = error.code) != null ? _a : error.kind;
      if (connectionError === this.lastConnectionError) {
        this.log.debug(error.message);
      } else {
        this.log.info(`error ${connectionError}: ${error.message}`);
        this.lastConnectionError = connectionError;
      }
    } else {
      this.log.error(this.errorToString(error));
    }
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AwtrixDevice
});
//# sourceMappingURL=device.js.map
