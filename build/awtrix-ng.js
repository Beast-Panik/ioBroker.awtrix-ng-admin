"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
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
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var awtrix_ng_exports = {};
__export(awtrix_ng_exports, {
  AwtrixNg: () => AwtrixNg
});
module.exports = __toCommonJS(awtrix_ng_exports);
var utils = __toESM(require("@iobroker/adapter-core"));
var import_abstract = require("./lib/app-type/abstract");
var import_expert = require("./lib/app-type/user/expert");
var import_all_devices = require("./lib/all-devices");
var import_device = require("./lib/device");
var import_device_config = require("./lib/device-config");
var import_discovery = require("./lib/discovery");
var import_help = require("./lib/help");
var import_model = require("./lib/layout/model");
var import_preview = require("./lib/layout/preview");
const DISCOVERY_CACHE_MS = 60 * 1e3;
const DEFAULT_OVERLAYS = ["none", "rain", "snow", "drizzle", "storm", "thunder", "frost"];
const APP_NOTIFICATION_OPTIONS = ["name", "hold", "stack", "wakeup", "sound", "durationMs", "repeat"];
class AwtrixNg extends utils.Adapter {
  /** Recommended firmware version - a warning is logged for devices with an older version */
  supportedVersion;
  devices;
  discoveryCache;
  configLock;
  /** images of icons for the layout editor (name -> data URL) */
  iconImages;
  constructor(options = {}) {
    super({
      ...options,
      name: "awtrix-ng-admin",
      useFormatDate: true
    });
    this.supportedVersion = "1.3.0";
    this.devices = /* @__PURE__ */ new Map();
    this.discoveryCache = void 0;
    this.configLock = Promise.resolve();
    this.iconImages = /* @__PURE__ */ new Map();
    this.on("ready", this.onReady.bind(this));
    this.on("stateChange", this.onStateChange.bind(this));
    this.on("objectChange", this.onObjectChange.bind(this));
    this.on("message", this.onMessage.bind(this));
    this.on("unload", this.onUnload.bind(this));
  }
  async onReady() {
    await this.setState("info.connection", { val: false, ack: true });
    const { devices, errors } = (0, import_device_config.validateDevices)(this.config.devices);
    for (const error of errors) {
      this.log.error(`Instance configuration: ${error} - device skipped`);
    }
    if (devices.length === 0) {
      this.log.warn('No device configured - add your devices in the instance configuration (tab "Devices")');
    }
    await this.deleteRemovedDevices(devices);
    await this.createExpertInputObjects();
    await this.createAllDeviceObjects();
    await this.subscribeStatesAsync("*");
    for (const definition of devices) {
      const userPassword = definition.userPassword ? this.decrypt(definition.userPassword) : "";
      this.devices.set(definition.name, new import_device.AwtrixDevice(this, { ...definition, userPassword }));
    }
    await Promise.all(
      [...this.devices.values()].map(
        (device) => device.start().catch((error) => {
          device.log.error(`Unable to start: ${this.errorToString(error)}`);
        })
      )
    );
  }
  /**
   * Deletes the folders of devices which have been removed from (or renamed in) the instance configuration
   *
   * @param devices - configured devices
   */
  async deleteRemovedDevices(devices) {
    try {
      const names = new Set(devices.map((d) => d.name));
      const folders = await this.getObjectViewAsync("system", "device", {
        startkey: `${this.namespace}.`,
        endkey: `${this.namespace}.\u9999`
      });
      for (const row of folders.rows) {
        const name = row.id.substring(this.namespace.length + 1);
        if (!name.includes(".") && !names.has(name)) {
          this.log.info(`Deleting objects of device "${name}" (not configured anymore)`);
          await this.delObjectAsync(name, { recursive: true });
        }
      }
    } catch (error) {
      this.log.warn(`[deleteRemovedDevices] Unable to delete objects of removed devices: ${error}`);
    }
  }
  /**
   * Input states of expert apps below apps.<app>.* - shared by all devices which show the app.
   * Channels of removed expert apps are deleted.
   */
  async createExpertInputObjects() {
    var _a, _b;
    const keep = /* @__PURE__ */ new Set();
    try {
      await this.extendObject("apps", {
        type: "channel",
        common: {
          name: {
            en: "Inputs of expert apps (all devices)",
            de: "Eingaben der Experten-Apps (alle Ger\xE4te)",
            ru: "\u0412\u0445\u043E\u0434\u043D\u044B\u0435 \u0434\u0430\u043D\u043D\u044B\u0435 \u044D\u043A\u0441\u043F\u0435\u0440\u0442\u043D\u044B\u0445 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0439 (\u0432\u0441\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430)",
            pt: "Entradas das aplica\xE7\xF5es especializadas (todos os dispositivos)",
            nl: "Invoer van expert-apps (alle apparaten)",
            fr: "Entr\xE9es des applications expertes (tous les appareils)",
            it: "Input delle app esperte (tutti i dispositivi)",
            es: "Entradas de las aplicaciones expertas (todos los dispositivos)",
            pl: "Dane wej\u015Bciowe aplikacji eksperckich (wszystkie urz\u0105dzenia)",
            uk: "\u0412\u0445\u0456\u0434\u043D\u0456 \u0434\u0430\u043D\u0456 \u0435\u043A\u0441\u043F\u0435\u0440\u0442\u043D\u0438\u0445 \u0437\u0430\u0441\u0442\u043E\u0441\u0443\u043D\u043A\u0456\u0432 (\u0443\u0441\u0456 \u043F\u0440\u0438\u0441\u0442\u0440\u043E\u0457)",
            "zh-cn": "\u4E13\u5BB6\u5E94\u7528\u7684\u8F93\u5165\uFF08\u6240\u6709\u8BBE\u5907\uFF09"
          }
        },
        native: {}
      });
      for (const app of (_a = this.config.expertApps) != null ? _a : []) {
        const appNameC = import_abstract.AppType.cleanAppName(String((_b = app == null ? void 0 : app.name) != null ? _b : ""), this.FORBIDDEN_CHARS);
        if (!appNameC || keep.has(appNameC)) {
          continue;
        }
        keep.add(appNameC);
        await this.extendObject(`apps.${appNameC}`, {
          type: "channel",
          common: { name: `Expert app ${app.name}` },
          native: {}
        });
        await import_expert.AppType.Expert.createInputObjects(this, appNameC, DEFAULT_OVERLAYS);
        await import_expert.AppType.Expert.createLayoutInputObjects(this, appNameC, app.layout);
      }
      const channels = await this.getObjectViewAsync("system", "channel", {
        startkey: `${this.namespace}.apps.`,
        endkey: `${this.namespace}.apps.\u9999`
      });
      for (const row of channels.rows) {
        const appNameC = row.id.substring(`${this.namespace}.apps.`.length);
        if (!appNameC.includes(".") && !keep.has(appNameC)) {
          this.log.debug(`[createExpertInputObjects] Deleting inputs of removed expert app "${appNameC}"`);
          await this.delObjectAsync(`apps.${appNameC}`, { recursive: true });
        }
      }
    } catch (error) {
      this.log.warn(`[createExpertInputObjects] Unable to create input states of expert apps: ${error}`);
    }
  }
  async onStateChange(id, state) {
    if (!id) {
      return;
    }
    for (const device of this.devices.values()) {
      try {
        await device.handleStateChange(id, state);
      } catch (error) {
        device.log.warn(`[onStateChange] Unable to handle change of ${id}: ${error}`);
      }
    }
    if (state && !state.ack && id.startsWith(`${this.namespace}.apps.`)) {
      await this.acknowledgeExpertInput(id, state);
    }
    if (state && !state.ack && id.startsWith(`${this.namespace}.${import_all_devices.ALL_FOLDER}.`)) {
      await this.handleAllDevicesWrite(id.substring(`${this.namespace}.${import_all_devices.ALL_FOLDER}.`.length), state);
    }
  }
  /**
   * Objects below <namespace>.all: mirror of the writable states of a device and the notification for all devices
   */
  async createAllDeviceObjects() {
    try {
      await this.extendObject(import_all_devices.ALL_FOLDER, {
        type: "folder",
        common: {
          name: {
            en: "All devices",
            de: "Alle Uhren",
            ru: "\u0412\u0441\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430",
            pt: "Todos os dispositivos",
            nl: "Alle apparaten",
            fr: "Tous les appareils",
            it: "Tutti i dispositivi",
            es: "Todos los dispositivos",
            pl: "Wszystkie urz\u0105dzenia",
            uk: "\u0423\u0441\u0456 \u043F\u0440\u0438\u0441\u0442\u0440\u043E\u0457",
            "zh-cn": "\u6240\u6709\u8BBE\u5907"
          }
        },
        native: {}
      });
      const objects = (0, import_all_devices.allDeviceObjects)();
      const keep = new Set(objects.map((o) => `${this.namespace}.${import_all_devices.ALL_FOLDER}.${o._id}`));
      for (const obj of objects) {
        await this.extendObject(`${import_all_devices.ALL_FOLDER}.${obj._id}`, {
          type: obj.type,
          common: obj.common,
          native: obj.native
        });
      }
      const existing = await this.getForeignObjectsAsync(`${this.namespace}.${import_all_devices.ALL_FOLDER}.*`);
      for (const id of Object.keys(existing).sort((a, b) => b.length - a.length)) {
        if (!keep.has(id)) {
          this.log.debug(`[createAllDeviceObjects] Deleting obsolete object ${id}`);
          await this.delForeignObjectAsync(id);
        }
      }
    } catch (error) {
      this.log.warn(`[createAllDeviceObjects] Unable to create the states for all devices: ${error}`);
    }
  }
  /**
   * Write to <namespace>.all.*: sends the notification or sets the same state of all enabled devices
   *
   * @param id - id below the folder all, e.g. display.power
   * @param state - written state (ack false)
   */
  async handleAllDevicesWrite(id, state) {
    var _a, _b;
    const ack = () => this.setState(`${import_all_devices.ALL_FOLDER}.${id}`, { val: state.val, ack: true, c: "onStateChange" });
    try {
      if (id === "notification.text" || id === "notification.json") {
        let notification;
        if (id === "notification.text") {
          const text = state.val === null || state.val === void 0 ? "" : String(state.val);
          if (!text) {
            await ack();
            return;
          }
          const options = {};
          for (const option of import_all_devices.ALL_NOTIFICATION_OPTIONS) {
            options[option] = (_a = await this.getStateAsync(`${import_all_devices.ALL_FOLDER}.notification.${option}`)) == null ? void 0 : _a.val;
          }
          notification = (0, import_all_devices.buildAllNotification)(text, options);
        } else {
          try {
            notification = JSON.parse(String(state.val));
          } catch (error) {
            this.log.error(`[all.notification.json] Invalid JSON: ${state.val} (${error})`);
            return;
          }
          if (!notification || typeof notification !== "object" || Array.isArray(notification)) {
            this.log.error(`[all.notification.json] Expected an object: ${state.val}`);
            return;
          }
        }
        await ack();
        const answer = await this.sendNotificationToDevices(notification);
        if (answer.error) {
          this.log.warn(`[${import_all_devices.ALL_FOLDER}.${id}] ${answer.error}`);
        }
        return;
      }
      if (id === "notification.app") {
        const appName = state.val === null || state.val === void 0 ? "" : String(state.val).trim();
        await ack();
        if (!appName) {
          return;
        }
        const options = {};
        for (const option of import_all_devices.ALL_NOTIFICATION_OPTIONS) {
          options[option] = (_b = await this.getStateAsync(`${import_all_devices.ALL_FOLDER}.notification.${option}`)) == null ? void 0 : _b.val;
        }
        const { text, icon, textColor, ...notification } = (0, import_all_devices.buildAllNotification)("", options);
        notification.app = appName;
        const answer = await this.sendNotificationToDevices(notification);
        if (answer.error) {
          this.log.warn(`[${import_all_devices.ALL_FOLDER}.${id}] ${answer.error}`);
        }
        return;
      }
      if (import_all_devices.ALL_NOTIFICATION_OPTIONS.some((option) => id === `notification.${option}`)) {
        await ack();
        return;
      }
      if (!(0, import_all_devices.mirroredObjects)().some((o) => o.type === "state" && o._id === id)) {
        return;
      }
      const targets = [...this.devices.values()].filter(
        (device) => device.definition.enabled && device.hasObjects()
      );
      this.log.debug(
        `[${import_all_devices.ALL_FOLDER}.${id}] ${JSON.stringify(state.val)} -> ${targets.map((d) => d.name).join(", ")}`
      );
      for (const device of targets) {
        await this.setState(`${device.name}.${id}`, { val: state.val, ack: false, c: import_all_devices.ALL_FOLDER });
      }
      await ack();
    } catch (error) {
      this.log.warn(`[${import_all_devices.ALL_FOLDER}.${id}] Unable to send to all devices: ${error}`);
    }
  }
  /**
   * Input states of expert apps are acknowledged once (the devices just read the value)
   *
   * @param id - full id
   * @param state - new value (ack: false)
   */
  async acknowledgeExpertInput(id, state) {
    var _a, _b, _c;
    try {
      const obj = await this.getForeignObjectAsync(id);
      if ((_a = obj == null ? void 0 : obj.native) == null ? void 0 : _a.isBaseObject) {
        try {
          JSON.parse(state.val);
        } catch (error) {
          this.log.error(`Invalid base object for expert app (${id}): ${state.val} (${error})`);
          return;
        }
      } else if (!((_b = obj == null ? void 0 : obj.native) == null ? void 0 : _b.attribute) && !((_c = obj == null ? void 0 : obj.native) == null ? void 0 : _c.layoutElement)) {
        return;
      }
      await this.setForeignStateAsync(id, { val: state.val, ack: true, c: "onStateChange" });
    } catch (error) {
      this.log.warn(`[acknowledgeExpertInput] Unable to acknowledge ${id}: ${error}`);
    }
  }
  onObjectChange(id, obj) {
    for (const device of this.devices.values()) {
      device.handleObjectChange(id, obj);
    }
  }
  /**
   * info.connection of the instance: at least one device is connected
   */
  async updateConnectionState() {
    const connected = [...this.devices.values()].some((device) => device.isApiConnected());
    try {
      await this.setStateChangedAsync("info.connection", { val: connected, ack: true });
    } catch (error) {
      this.log.debug(`[updateConnectionState] Unable to update info.connection: ${error}`);
    }
  }
  /**
   * Searches devices in the network for devices which are not reachable anymore. Several devices
   * share one search (the result is reused for a minute).
   */
  findDevicesInNetwork() {
    if (this.discoveryCache && Date.now() - this.discoveryCache.ts < DISCOVERY_CACHE_MS) {
      return this.discoveryCache.promise;
    }
    const promise = (0, import_discovery.discoverDevices)({ auth: this.getAuth(), log: this.log });
    this.discoveryCache = { promise, ts: Date.now() };
    promise.catch(() => {
      this.discoveryCache = void 0;
    });
    return promise;
  }
  /**
   * Saves the new address of a device in the instance configuration - the instance restarts then
   *
   * @param name - name of the device
   * @param host - new address
   * @param port - new port
   */
  async saveDeviceAddress(name, host, port) {
    const run = this.configLock.then(async () => {
      var _a;
      const instanceObj = await this.getForeignObjectAsync(`system.adapter.${this.namespace}`);
      const rows = Array.isArray((_a = instanceObj == null ? void 0 : instanceObj.native) == null ? void 0 : _a.devices) ? instanceObj.native.devices : [];
      const index = rows.findIndex((row) => (row == null ? void 0 : row.name) === name);
      if (!instanceObj || index < 0) {
        this.log.warn(`[saveDeviceAddress] Device "${name}" not found in the instance configuration`);
        return;
      }
      rows[index] = { ...rows[index], host, port };
      instanceObj.native.devices = rows;
      await this.setForeignObjectAsync(`system.adapter.${this.namespace}`, instanceObj);
    });
    this.configLock = run.catch(() => void 0);
    return run;
  }
  /**
   * Credentials of a device (its own ones or the ones of the tab Options); without device: tab Options
   *
   * @param device - device with optional own credentials (decrypted password)
   */
  getAuth(device) {
    return (0, import_device_config.resolveDeviceAuth)(device != null ? device : { userName: "", userPassword: "" }, this.config);
  }
  onMessage(obj) {
    this.log.debug(`[onMessage] received command "${obj.command}" with message: ${JSON.stringify(obj.message)}`);
    this.handleMessage(obj).then((answer) => {
      if (obj.callback) {
        this.sendTo(obj.from, obj.command, answer, obj.callback);
      }
    }).catch((error) => {
      this.log.warn(`[onMessage <${obj.command}>] ${this.errorToString(error)}`);
      if (obj.callback) {
        this.sendTo(obj.from, obj.command, { error: this.errorToString(error) }, obj.callback);
      }
    });
  }
  async handleMessage(obj) {
    const message = obj.message;
    const options = message && typeof message === "object" && !Array.isArray(message) ? message : {};
    switch (obj.command) {
      case "help":
        return { help: import_help.HELP, commands: import_help.COMMANDS };
      case "discover":
        try {
          return await this.discover(options);
        } catch (error) {
          this.log.warn(`[onMessage <discover>] Search failed: ${error}`);
          return options.format === "select" ? [] : { error: this.errorToString(error) };
        }
      case "getDevices":
        return this.getDeviceSelectList(options);
      case "findDevices":
        return this.findDevices(options);
      case "adoptDevices":
        return this.adoptDevices(options);
      case "getBackgroundEffects":
        return this.getBackgroundEffects(options);
      case "getIcons":
        return this.getIcons(options);
      case "notification":
        return this.sendNotificationToDevices(message);
      case "getDisplays":
        return this.getDisplays();
      case "getIconImage":
        return this.getIconImage(options);
      case "getAppValues":
        return this.getAppValues(options);
      case "previewLayout":
        return this.previewLayoutOnDevice(options);
      case "audio":
        return this.playAudio(message);
      case "sendNotification":
        return this.handleNotificationManager(message);
      default:
        this.log.error(`[onMessage] Received unknown command "${obj.command}" via "sendTo"`);
        return { error: `Unknown command "${obj.command}" - send "help" for a list of all commands` };
    }
  }
  /**
   * Sends a message to the selected devices in parallel
   *
   * @param selector - parameter "device" of the message (empty = all enabled devices)
   * @param action - request to the device
   */
  async runOnDevices(selector, action) {
    const { targets, error } = (0, import_device_config.resolveTargetDevices)(
      selector,
      [...this.devices.values()].map((device) => device.definition)
    );
    if (error) {
      return { error, results: {} };
    }
    const results = {};
    await Promise.all(
      targets.map(async (name) => {
        const device = this.devices.get(name);
        const client = device.getConnectedClient();
        if (!client) {
          results[name] = { error: "API is not connected (device offline ?)" };
          return;
        }
        try {
          results[name] = { error: null, data: await action(client, device) };
        } catch (err) {
          results[name] = { error: this.errorToString(err) };
        }
      })
    );
    const failed = targets.filter((name) => results[name].error);
    const answer = {
      error: failed.length > 0 ? failed.map((name) => `${name}: ${results[name].error}`).join("; ") : null,
      // same order as requested
      results: Object.fromEntries(targets.map((name) => [name, results[name]]))
    };
    if (targets.length === 1) {
      answer.data = results[targets[0]].data;
    }
    return answer;
  }
  /**
   * Message "notification": shows a notification on the selected devices
   *
   * @param message - notification (+ optional device)
   */
  async sendNotificationToDevices(message) {
    if (!message || typeof message !== "object" || Array.isArray(message)) {
      return { error: "Invalid message - expected an object" };
    }
    const { device: selector, ...notification } = message;
    const msgFiltered = Object.fromEntries(
      Object.entries(notification).filter(([, v]) => v !== null)
    );
    if (msgFiltered.repeat !== void 0 && msgFiltered.repeat <= 0) {
      delete msgFiltered.repeat;
    }
    if (msgFiltered.durationMs !== void 0) {
      if (msgFiltered.durationMs <= 0) {
        delete msgFiltered.durationMs;
      } else if (msgFiltered.durationMs <= 500) {
        this.log.warn(`[onMessage <notification>] Very short duration detected: ${msgFiltered.durationMs} ms`);
      }
    }
    if (msgFiltered.icon && typeof msgFiltered.icon !== "string") {
      msgFiltered.icon = String(msgFiltered.icon);
    }
    if (msgFiltered.app !== void 0) {
      const appName = String(msgFiltered.app).trim();
      if (!appName) {
        return { error: 'Parameter "app" is empty' };
      }
      const options = Object.fromEntries(
        Object.entries(msgFiltered).filter(([key]) => APP_NOTIFICATION_OPTIONS.includes(key))
      );
      const ignored = Object.keys(msgFiltered).filter(
        (key) => key !== "app" && !APP_NOTIFICATION_OPTIONS.includes(key)
      );
      if (ignored.length) {
        this.log.warn(
          `[onMessage <notification>] Ignoring ${ignored.join(", ")} - the layout of app "${appName}" defines the content`
        );
      }
      return this.runOnDevices(
        selector,
        async (client, device) => client.notifications.send({
          ...await device.renderAppNotification(appName),
          ...options
        })
      );
    }
    return this.runOnDevices(selector, (client) => client.notifications.send(msgFiltered));
  }
  /**
   * Message "getDisplays" (layout editor): devices with the size of the display, fonts and layout support
   */
  async getDisplays() {
    var _a, _b, _c, _d, _e, _f;
    const displays = [];
    const sizes = new Set(import_model.STANDARD_SIZES.map((size) => (0, import_model.sizeKey)(size.width, size.height)));
    for (const device of this.devices.values()) {
      const info = device.getDisplayInfo();
      const model = device.hasObjects() ? (_a = await device.getStateAsync("meta.model")) == null ? void 0 : _a.val : void 0;
      displays.push({
        name: device.name,
        enabled: device.definition.enabled,
        connected: device.isApiConnected(),
        model: typeof model === "string" ? model : "",
        width: (_b = info == null ? void 0 : info.width) != null ? _b : null,
        height: (_c = info == null ? void 0 : info.height) != null ? _c : null,
        layouts: (_d = info == null ? void 0 : info.layouts) != null ? _d : null,
        fonts: (_e = info == null ? void 0 : info.fonts) != null ? _e : [],
        uppercase: (_f = info == null ? void 0 : info.uppercase) != null ? _f : null
      });
      if (info) {
        sizes.add((0, import_model.sizeKey)(info.width, info.height));
      }
    }
    return { displays, sizes: [...sizes] };
  }
  /**
   * Message "getAppValues" (layout editor): current values of the source "app" of an app, from the first device
   * that shows it
   *
   * @param options - app (name of the app)
   */
  getAppValues(options) {
    var _a, _b;
    const name = String((_a = options.app) != null ? _a : "").trim();
    for (const device of this.devices.values()) {
      const values = (_b = device.findUserApp(name)) == null ? void 0 : _b.currentAppValues();
      if (values) {
        return { device: device.name, values };
      }
    }
    return { error: `App "${name}" is not shown on a device` };
  }
  /**
   * Message "getIconImage" (layout editor): image of an icon stored on a device as data URL
   *
   * @param options - icon (name without extension), device (optional, default: all connected devices)
   */
  async getIconImage(options) {
    var _a;
    const icon = String((_a = options.icon) != null ? _a : "").trim();
    if (!/^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,63}$/.test(icon)) {
      return { error: "Invalid icon name" };
    }
    const cached = this.iconImages.get(icon);
    if (cached) {
      return { data: cached };
    }
    const devices = [...this.devices.values()].filter((device) => !options.device || device.name === options.device);
    for (const device of devices) {
      const client = device.getConnectedClient();
      if (!client) {
        continue;
      }
      for (const [extension, type] of [
        ["gif", "image/gif"],
        ["jpg", "image/jpeg"]
      ]) {
        try {
          const bytes = await client.files.download(`/ICONS/${icon}.${extension}`);
          const data = `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
          if (this.iconImages.size >= 500) {
            this.iconImages.delete(this.iconImages.keys().next().value);
          }
          this.iconImages.set(icon, data);
          return { data };
        } catch {
        }
      }
    }
    return { error: `Icon "${icon}" not found on a connected device` };
  }
  /**
   * Message "previewLayout" (layout editor): shows the layout on a device and returns the pixels of the display
   *
   * @param options - device, layout, app (values of the source "app"), variant (optional)
   */
  async previewLayoutOnDevice(options) {
    const device = options.device ? this.devices.get(String(options.device)) : [...this.devices.values()].find((d) => d.isApiConnected());
    if (!device) {
      return { error: options.device ? `Unknown device "${options.device}"` : "No device is connected" };
    }
    try {
      return await (0, import_preview.previewLayout)(device, options.layout, {
        app: typeof options.app === "string" && options.app ? options.app : void 0,
        variant: typeof options.variant === "string" && options.variant ? options.variant : void 0
      });
    } catch (error) {
      return { error: this.errorToString(error) };
    }
  }
  /**
   * Message "audio": stored name, sound object or list of alternatives - for the selected devices
   * as { device, sound: <name, object or list> } or { device, file: ... }
   *
   * @param message - audio request (+ optional device)
   */
  async playAudio(message) {
    let selector = void 0;
    let request;
    if (typeof message === "string" || Array.isArray(message)) {
      request = message;
    } else if (message && typeof message === "object") {
      const { device, sound, ...rest } = message;
      selector = device;
      if (sound !== void 0 && sound !== null) {
        request = sound;
      } else {
        const msgFiltered = Object.fromEntries(
          Object.entries(rest).filter(([, v]) => v !== null)
        );
        const sources = Object.keys(msgFiltered).filter(
          (k) => ["file", "rtttl", "song", "speech", "track", "station"].includes(k)
        );
        if (sources.length > 1) {
          this.log.warn(
            `[onMessage <audio>] Received multiple sources for audio - just use one: ${JSON.stringify(sources)}`
          );
        }
        request = msgFiltered;
      }
    } else {
      return { error: "Invalid message - expected a name, an object or a list" };
    }
    return this.runOnDevices(selector, (client) => client.audio.play(request));
  }
  /**
   * Message "sendNotification" of the notification manager: text on all enabled devices
   *
   * @param message - localized notification
   */
  async handleNotificationManager(message) {
    if (!message || typeof message !== "object") {
      return { error: "Invalid message", sent: false };
    }
    const notification = message;
    const { instances } = notification.category;
    const messages = Object.entries(instances).map(([, entry]) => entry.messages.map((m) => m.message)).join(", ");
    const notificationApp = {
      text: messages
    };
    const answer = await this.runOnDevices(void 0, (client) => client.notifications.send(notificationApp));
    return {
      error: answer.error,
      sent: Object.values(answer.results).some((result) => !result.error)
    };
  }
  /**
   * Message "getDevices": device names for a selection in the instance configuration
   *
   * @param options - devices (current table of the admin, optional)
   */
  getDeviceSelectList(options) {
    const { devices } = (0, import_device_config.validateDevices)(Array.isArray(options.devices) ? options.devices : this.config.devices);
    return devices.map((device) => ({ value: device.name, label: device.name, noTranslation: true }));
  }
  /**
   * Message "findDevices" (button in the instance configuration): searches devices in the network.
   * Devices of the table get a changed address, uid, model and firmware; the others are returned as list of
   * found devices (attribute _found of the admin, not saved). The admin takes the answer (native) into the form.
   *
   * @param options - devices (current table of the admin), timeoutMs
   */
  async findDevices(options) {
    const timeoutMs = Math.min(Math.max(Number(options.timeoutMs) || import_discovery.DEFAULT_DISCOVERY_TIMEOUT_MS, 1e3), 1e4);
    const found = await (0, import_discovery.discoverDevices)({ timeoutMs, auth: this.getAuth(), log: this.log });
    this.log.debug(`[findDevices] found ${found.length} device(s): ${JSON.stringify(found)}`);
    if (found.length === 0) {
      return { native: { _found: [] }, result: "noDevicesFound" };
    }
    const rows = Array.isArray(options.devices) ? options.devices : this.config.devices;
    const { devices, found: newDevices, matches } = (0, import_device_config.mergeDiscoveredDevices)(rows, found);
    const labels = (status) => matches.filter((m) => m.status === status).map((m) => (0, import_device_config.labelDiscoveredDevice)(m.name, m.device)).join(", ") || "-";
    if (!matches.some((m) => m.status !== "known")) {
      return { native: { devices, _found: [] }, result: "noNewDevices", args: [labels("known")] };
    }
    return {
      native: { devices, _found: newDevices },
      result: "devicesFound",
      args: [labels("new"), labels("updated")]
    };
  }
  /**
   * Message "adoptDevices" (button in the instance configuration): moves the checked found devices
   * to the device table. The admin takes the answer (native) into the form - the user saves it.
   *
   * @param options - devices (current table of the admin), found (list of found devices of the admin)
   */
  adoptDevices(options) {
    const rows = Array.isArray(options.devices) ? options.devices : this.config.devices;
    const { devices, found, adopted, errors } = (0, import_device_config.adoptFoundDevices)(rows, options.found);
    if (errors.length) {
      return { error: "invalidDeviceNames", args: [errors.join("; ")] };
    }
    if (!adopted.length) {
      return { result: "noDevicesSelected" };
    }
    return { native: { devices, _found: found }, result: "devicesAdopted", args: [adopted.join(", ")] };
  }
  /**
   * Message "getBackgroundEffects": effects of all devices (admin selection)
   *
   * @param options - device (optional)
   */
  getBackgroundEffects(options) {
    const effects = /* @__PURE__ */ new Set();
    for (const device of this.getSelectedDevices(options.device)) {
      device.getEffects().forEach((effect) => effects.add(effect));
    }
    return [...effects].sort((a, b) => a.localeCompare(b)).map((v) => ({ value: v, label: v }));
  }
  /**
   * Message "getIcons": icons stored on the connected devices (admin selection) - value without extension
   * (the device looks for .gif, then .jpg)
   *
   * @param options - device (optional)
   */
  async getIcons(options) {
    const lists = await Promise.allSettled(this.getSelectedDevices(options.device).map((d) => d.getIconList()));
    const icons = /* @__PURE__ */ new Set();
    for (const list of lists) {
      if (list.status === "fulfilled") {
        list.value.forEach((icon) => icons.add(icon.value));
      } else {
        this.log.debug(`[onMessage <getIcons>] Unable to get icons: ${list.reason}`);
      }
    }
    return [...icons].sort((a, b) => a.localeCompare(b, void 0, { numeric: true })).map((name) => ({ value: name, label: name }));
  }
  /**
   * Devices of the optional parameter "device" (all devices if empty or unknown)
   *
   * @param selector - name, comma separated names or a list of names
   */
  getSelectedDevices(selector) {
    const { targets, error } = (0, import_device_config.resolveTargetDevices)(
      selector,
      [...this.devices.values()].map((device) => device.definition)
    );
    return (error ? [] : targets).map((name) => this.devices.get(name)).filter(Boolean);
  }
  /**
   * Message "discover": searches Awtrix NG devices in the network.
   * Answers {error: null, devices} - or with format "select" a list for selectSendTo, value "<uid>|<host>|<port>".
   *
   * @param options - timeoutMs (1000 - 10000), format
   */
  async discover(options) {
    var _a, _b, _c, _d;
    const timeoutMs = Math.min(Math.max(Number(options.timeoutMs) || import_discovery.DEFAULT_DISCOVERY_TIMEOUT_MS, 1e3), 1e4);
    const devices = await (0, import_discovery.discoverDevices)({ timeoutMs, auth: this.getAuth(), log: this.log });
    this.log.debug(`[discover] found ${devices.length} device(s): ${JSON.stringify(devices)}`);
    if (options.format !== "select") {
      return { error: null, devices };
    }
    const german = ((_b = (_a = await this.getForeignObjectAsync("system.config")) == null ? void 0 : _a.common) == null ? void 0 : _b.language) === "de";
    const t = (en, de) => german ? de : en;
    if (devices.length === 0) {
      return [{ value: "", label: t("No device found", "Keine Uhr gefunden"), noTranslation: true }];
    }
    const usedBy = /* @__PURE__ */ new Map();
    const instances = await this.getObjectViewAsync("system", "instance", {
      startkey: `system.adapter.${this.name}.`,
      endkey: `system.adapter.${this.name}.\u9999`
    });
    for (const row of instances.rows) {
      const instance = row.id.replace("system.adapter.", "");
      const rows = Array.isArray((_d = (_c = row.value) == null ? void 0 : _c.native) == null ? void 0 : _d.devices) ? row.value.native.devices : [];
      for (const entry of rows) {
        const device = entry;
        if (!(device == null ? void 0 : device.name)) {
          continue;
        }
        const label = `${instance}.${device.name}`;
        if (device.deviceId) {
          usedBy.set((0, import_discovery.normalizeDeviceId)(device.deviceId), label);
        }
        if (device.host) {
          usedBy.set(`${device.host}:${device.port || 80}`, label);
        }
      }
    }
    const boardNames = { tc002: "TC002", awtrixng: "ESP32", linux: "Linux" };
    return devices.map((device) => {
      const used = device.id && usedBy.get(device.id) || usedBy.get(`${device.host}:${device.port}`);
      const details = [
        device.boardType ? boardNames[device.boardType] || device.boardType : void 0,
        device.version ? `Firmware ${device.version}` : void 0,
        device.id || void 0,
        !device.reachable ? t("not reachable", "nicht erreichbar") : void 0,
        device.authRequired ? t("username / password required", "Benutzername / Passwort n\xF6tig") : void 0,
        used ? t(`configured as ${used}`, `eingerichtet als ${used}`) : void 0
      ].filter(Boolean);
      return {
        value: `${device.id}|${device.host}|${device.port}`,
        label: `${device.name} (${device.host}${device.port !== 80 ? `:${device.port}` : ""})`,
        description: details.join(" \xB7 "),
        noTranslation: true
      };
    });
  }
  errorToString(error) {
    return error instanceof Error ? error.message : String(error);
  }
  async onUnload(callback) {
    try {
      await Promise.allSettled([...this.devices.values()].map((device) => device.unload()));
      this.devices.clear();
      await this.setState("info.connection", { val: false, ack: true });
    } catch {
    } finally {
      callback();
    }
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AwtrixNg
});
//# sourceMappingURL=awtrix-ng.js.map
