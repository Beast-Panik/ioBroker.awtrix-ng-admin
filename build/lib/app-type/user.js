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
var user_exports = {};
__export(user_exports, {
  AppType: () => AppType
});
module.exports = __toCommonJS(user_exports);
var import_areas = require("../layout/areas");
var import_page = require("../layout/page");
var import_abstract = require("./abstract");
var AppType;
((AppType2) => {
  class UserApp extends import_abstract.AppType.AbstractApp {
    definition;
    page;
    showsClock;
    minPushInterval;
    pageTimeout;
    valueTimeout;
    lastPush = 0;
    unloaded = false;
    /** refreshes run one after another */
    refreshLock = Promise.resolve();
    /** Interval to transfer the app again (if a lifetime is used) */
    static KEEP_ALIVE_INTERVAL_MS = 5 * 60 * 1e3;
    /** A clock is transferred every minute - it disappears soon if the adapter does not run anymore */
    static CLOCK_LIFETIME_MS = 150 * 1e3;
    /** Transfers start a little earlier: time until the device shows the new page */
    static LEAD_MS = 100;
    constructor(apiClient, device, definition) {
      super(apiClient, device, definition.name);
      this.definition = definition;
      this.page = new import_page.AreaPage(device, (0, import_areas.normalizeAreas)(definition.areas), definition.background);
      this.showsClock = (0, import_areas.usesClock)(this.page.areas);
      this.minPushInterval = Math.min(Math.max(device.config.ignoreNewValueForAppInTimeRange || 0, 0), 10) * 1e3;
    }
    getDescription() {
      return "user";
    }
    getIconForObjectTree() {
      return "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0NDggNTEyIj48IS0tIUZvbnQgQXdlc29tZSBGcmVlIDYuNy4yIGJ5IEBmb250YXdlc29tZSAtIGh0dHBzOi8vZm9udGF3ZXNvbWUuY29tIExpY2Vuc2UgLSBodHRwczovL2ZvbnRhd2Vzb21lLmNvbS9saWNlbnNlL2ZyZWUgQ29weXJpZ2h0IDIwMjUgRm9udGljb25zLCBJbmMuLS0+PHBhdGggZD0iTTIyNCAyNTZBMTI4IDEyOCAwIDEgMCAyMjQgMGExMjggMTI4IDAgMSAwIDAgMjU2em0tNDUuNyA0OEM3OS44IDMwNCAwIDM4My44IDAgNDgyLjNDMCA0OTguNyAxMy4zIDUxMiAyOS43IDUxMmwzODguNiAwYzE2LjQgMCAyOS43LTEzLjMgMjkuNy0yOS43QzQ0OCAzODMuOCAzNjguMiAzMDQgMjY5LjcgMzA0bC05MS40IDB6Ii8+PC9zdmc+";
    }
    /** The app shows the time or date */
    isClock() {
      return this.showsClock;
    }
    /** Prefix of the states written by scripts (shared by all devices, below the instance) */
    getInputPrefix() {
      return `${this.device.adapter.namespace}.apps.${this.getNameClean()}.`;
    }
    async init(appInfo) {
      var _a;
      await this.page.binding.init();
      for (const id of this.page.inputIds()) {
        const state = await this.device.getForeignStateAsync(`${this.getInputPrefix()}${id}`);
        this.page.binding.inputs.set(id, (_a = state == null ? void 0 : state.val) != null ? _a : void 0);
      }
      await super.init(appInfo);
    }
    getTiming() {
      const timing = {};
      if (this.definition.duration > 0) {
        timing.durationMs = this.definition.duration * 1e3;
      }
      if (this.showsClock) {
        timing.lifetimeMs = UserApp.CLOCK_LIFETIME_MS;
      } else if (this.device.config.removeAppsOnStop) {
        timing.lifetimeMs = UserApp.KEEP_ALIVE_INTERVAL_MS + 60 * 1e3;
      }
      return timing;
    }
    /** Page with the current values for this device (e.g. as notification) */
    async renderPage() {
      const page = new import_page.AreaPage(this.device, this.page.areas, this.definition.background);
      await page.binding.init(false);
      this.page.binding.inputs.forEach((value, id) => page.binding.inputs.set(id, value));
      const result = await page.render();
      if (result.payload && this.definition.duration > 0) {
        result.payload = { ...result.payload, durationMs: this.definition.duration * 1e3 };
      }
      return result;
    }
    refresh() {
      const result = this.refreshLock.then(() => this.transfer());
      this.refreshLock = result.catch(() => void 0);
      return result;
    }
    async transfer() {
      var _a, _b;
      if (this.unloaded || !await super.refresh()) {
        return false;
      }
      this.clearTimeouts();
      this.lastPush = Date.now();
      let refreshed = false;
      const result = await this.page.render(Date.now() + UserApp.LEAD_MS);
      if (this.unloaded) {
        return false;
      }
      if (result.payload) {
        refreshed = await this.pushApp(
          { ...result.payload, ...this.getTiming() },
          "page",
          result.warnings.join("; ") || null
        );
      } else {
        this.device.log.debug(`App "${this.getName()}" is not shown: ${result.error}`);
        if (this.isPresent) {
          await this.removeApp((_a = result.error) != null ? _a : "page");
        }
        await this.setAppStatus(false, (_b = result.error) != null ? _b : null);
      }
      this.schedule(result);
      return refreshed;
    }
    /**
     * Next transfer: change of a content, next minute of a clock, new history data or before the lifetime ends
     *
     * @param page - page which has been transferred
     */
    schedule(page) {
      if (this.unloaded || !page.payload) {
        return;
      }
      const now = Date.now();
      const times = [];
      if (page.next !== void 0 && (this.isEnabled || this.showsClock)) {
        const next = page.next - UserApp.LEAD_MS + 5;
        times.push(this.isEnabled ? next : Math.max(next, now + 6e4));
      }
      if (page.usesHistory) {
        times.push(now + (this.device.config.historyAppsRefreshInterval || 300) * 1e3);
      }
      if (this.device.config.removeAppsOnStop) {
        times.push(now + UserApp.KEEP_ALIVE_INTERVAL_MS);
      }
      if (times.length) {
        this.pageTimeout = this.device.setTimeout(
          async () => {
            this.pageTimeout = void 0;
            if (this.device.isApiConnected()) {
              await this.refresh();
            }
          },
          Math.max(Math.min(...times) - now, 50)
        );
      }
    }
    /** Transfers the app after a value has changed - at most once within ignoreNewValueForAppInTimeRange */
    scheduleValueChange() {
      if (!this.valueTimeout && !this.unloaded) {
        this.valueTimeout = this.device.setTimeout(
          async () => {
            this.valueTimeout = void 0;
            if (this.device.isApiConnected()) {
              await this.refresh();
            }
          },
          Math.max(100, this.lastPush + this.minPushInterval - Date.now())
        );
      }
    }
    clearTimeouts() {
      this.device.clearTimeout(this.pageTimeout);
      this.device.clearTimeout(this.valueTimeout);
      this.pageTimeout = void 0;
      this.valueTimeout = void 0;
    }
    async stateChanged(id, state) {
      const wasEnabled = this.isEnabled;
      await super.stateChanged(id, state);
      if (this.isEnabled && !wasEnabled) {
        await this.refresh();
      }
      const { binding } = this.page;
      if (binding.stateChanged(id, state)) {
        this.scheduleValueChange();
      }
      const prefix = this.getInputPrefix();
      if (state && id.startsWith(prefix)) {
        const input = id.substring(prefix.length);
        if (this.page.inputIds().includes(input) && binding.inputs.get(input) !== state.val) {
          binding.inputs.set(input, state.val);
          this.scheduleValueChange();
        }
      }
    }
    async objectChanged(id, obj) {
      await super.objectChanged(id, obj);
      if (this.page.binding.objectChanged(id, obj)) {
        this.scheduleValueChange();
      }
    }
    async unloadAsync(removeFromDevice) {
      this.unloaded = true;
      this.clearTimeouts();
      if (removeFromDevice && this.device.config.removeAppsOnStop) {
        this.device.log.info(`Deleting app "${this.getName()}" on the device`);
        await this.removeApp("instance stopped");
      }
      await super.unloadAsync(removeFromDevice);
    }
  }
  AppType2.UserApp = UserApp;
})(AppType || (AppType = {}));
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AppType
});
//# sourceMappingURL=user.js.map
