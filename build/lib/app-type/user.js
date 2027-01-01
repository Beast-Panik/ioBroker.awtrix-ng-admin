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
var import_timer = require("../layout/timer");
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
    /** next end of a timer */
    timerEnd;
    /** running timers when the app was transferred the last time */
    timers = [];
    /** the app has been brought to the display for these timers */
    held = /* @__PURE__ */ new Set();
    lastPush = 0;
    unloaded = false;
    /** refreshes run one after another */
    refreshLock = Promise.resolve();
    /** Interval to transfer the app again (if a lifetime is used) */
    static KEEP_ALIVE_INTERVAL_MS = 5 * 60 * 1e3;
    /** A clock is transferred every minute - it disappears soon if the adapter does not run anymore */
    static CLOCK_LIFETIME_MS = 150 * 1e3;
    /**
     * Duration of an app that stays on the display. The device counts from the moment the app appeared, so the time
     * left would be over too early.
     */
    static HOLD_MS = 24 * 60 * 60 * 1e3;
    /** Transfers start a little earlier: time until the device shows the new page */
    static LEAD_MS = 100;
    constructor(apiClient, device, definition) {
      super(apiClient, device, definition.name);
      this.definition = definition;
      this.page = new import_page.AreaPage(device, (0, import_areas.normalizeAreas)(definition.areas), definition.background, definition.timer);
      this.showsClock = (0, import_areas.usesClock)(this.page.areas);
      this.minPushInterval = Math.min(Math.max(device.config.ignoreNewValueForAppInTimeRange || 0, 0), 10) * 1e3;
    }
    getDescription() {
      return "user";
    }
    getIconForObjectTree() {
      return "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0NDggNTEyIj48IS0tIUZvbnQgQXdlc29tZSBGcmVlIDYuNy4yIGJ5IEBmb250YXdlc29tZSAtIGh0dHBzOi8vZm9udGF3ZXNvbWUuY29tIExpY2Vuc2UgLSBodHRwczovL2ZvbnRhd2Vzb21lLmNvbS9saWNlbnNlL2ZyZWUgQ29weXJpZ2h0IDIwMjUgRm9udGljb25zLCBJbmMuLS0+PHBhdGggZD0iTTIyNCAyNTZBMTI4IDEyOCAwIDEgMCAyMjQgMGExMjggMTI4IDAgMSAwIDAgMjU2em0tNDUuNyA0OEM3OS44IDMwNCAwIDM4My44IDAgNDgyLjNDMCA0OTguNyAxMy4zIDUxMiAyOS43IDUxMmwzODguNiAwYzE2LjQgMCAyOS43LTEzLjMgMjkuNy0yOS43QzQ0OCAzODMuOCAzNjguMiAzMDQgMjY5LjcgMzA0bC05MS40IDB6Ii8+PC9zdmc+";
    }
    /** The app shows the time or date all the time */
    isClock() {
      return this.showsClock && (!this.page.timer || !!this.page.timer.always);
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
      var _a;
      const timing = {};
      if (this.definition.duration > 0) {
        timing.durationMs = this.definition.duration * 1e3;
      }
      if (this.timers.length && ((_a = this.page.timer) == null ? void 0 : _a.hold)) {
        timing.durationMs = UserApp.HOLD_MS;
      }
      if (this.showsClock || this.timers.length) {
        timing.lifetimeMs = UserApp.CLOCK_LIFETIME_MS;
      } else if (this.device.config.removeAppsOnStop) {
        timing.lifetimeMs = UserApp.KEEP_ALIVE_INTERVAL_MS + 60 * 1e3;
      }
      return timing;
    }
    /** Page with the current values for this device (e.g. as notification) */
    async renderPage() {
      const page = new import_page.AreaPage(this.device, this.page.areas, this.definition.background, this.definition.timer);
      await page.binding.init(false);
      this.page.binding.inputs.forEach((value, id) => page.binding.inputs.set(id, value));
      const result = await page.render(Date.now(), false, true);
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
      var _a, _b, _c, _d, _e;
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
      this.timers = (_a = result.timers) != null ? _a : [];
      if (!this.timers.length) {
        this.held.clear();
      }
      this.scheduleTimerEnd();
      const comesAndGoes = !!this.page.timer && !this.page.timer.always;
      if (result.payload && !(comesAndGoes && !this.isEnabled)) {
        const isNew = !this.isPresent;
        refreshed = await this.pushApp(
          { ...result.payload, ...this.getTiming() },
          "page",
          result.warnings.join("; ") || null
        );
        if (!refreshed && ((_b = this.page.timer) == null ? void 0 : _b.style) === "rainbow") {
          this.device.forgetRainbow();
        }
        if (refreshed && this.page.timer) {
          await this.showTimer(comesAndGoes && isNew);
        }
      } else if (result.payload || result.idle) {
        if (this.isPresent) {
          await this.removeApp((_c = result.error) != null ? _c : "switched off");
        }
        await this.setAppStatus(this.isPresent, null);
      } else {
        this.device.log.debug(`App "${this.getName()}" is not shown: ${result.error}`);
        if (this.isPresent) {
          await this.removeApp((_d = result.error) != null ? _d : "page");
        }
        await this.setAppStatus(false, (_e = result.error) != null ? _e : null);
      }
      this.schedule(result);
      return refreshed;
    }
    /**
     * Puts an app that has just appeared at its place and brings it to the display (setting "hold") - once for each
     * timer, so the buttons of the clock still work
     *
     * @param isNew - the app was not on the device before
     */
    async showTimer(isNew) {
      var _a;
      if (isNew) {
        await this.device.refreshAppOrder();
      }
      const added = this.timers.filter((t) => !this.held.has(t.id));
      if (added.length && ((_a = this.page.timer) == null ? void 0 : _a.hold) && this.isEnabled) {
        added.forEach((t) => this.held.add(t.id));
        try {
          await this.apiClient.apps.switchTo(this.getName());
        } catch (error) {
          this.device.log.warn(`Unable to show app "${this.getName()}": ${error}`);
        }
      }
    }
    /** Tells the end of the next timer on the clock - a cancelled timer is not in the list anymore */
    scheduleTimerEnd() {
      var _a, _b;
      const { timer } = this.page;
      const now = Date.now();
      if (this.timerEnd && this.timerEnd.end <= now) {
        return;
      }
      this.device.clearTimeout((_a = this.timerEnd) == null ? void 0 : _a.timeout);
      this.timerEnd = void 0;
      const mode = (_b = timer == null ? void 0 : timer.end) != null ? _b : "message";
      if (!timer || mode === "none" || !this.isEnabled || this.unloaded) {
        return;
      }
      const { alexaTimers } = this.device.adapter;
      const [next] = (0, import_timer.selectTimers)(alexaTimers.list(), timer, now);
      if (!next) {
        return;
      }
      const timeout = this.device.setTimeout(async () => {
        this.timerEnd = void 0;
        const known = alexaTimers.list().some((t) => t.id === next.id && t.end === next.end);
        if (known && this.isEnabled && !this.unloaded) {
          await this.device.notifyTimerEnd(next, mode === "sound");
        }
        this.scheduleTimerEnd();
      }, next.end - now);
      this.timerEnd = { end: next.end, timeout };
    }
    /** The running timers of the app are not those of the last transfer */
    timersChanged() {
      const { timer } = this.page;
      const key = (timers) => timers.map((t) => `${t.id}@${t.end}`).join();
      return !!timer && key((0, import_timer.selectTimers)(this.device.adapter.alexaTimers.list(), timer, Date.now())) !== key(this.timers);
    }
    /**
     * An app without a running timer is not on the device
     *
     * @param enabled - new state
     */
    async setEnabledOnDevice(enabled) {
      if (this.page.timer && !this.page.timer.always && !this.isPresent) {
        return void 0;
      }
      return super.setEnabledOnDevice(enabled);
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
      if (this.isEnabled !== wasEnabled && (this.isEnabled || this.page.timer)) {
        await this.refresh();
      }
      if (this.device.adapter.alexaTimers.isSource(id) && this.timersChanged()) {
        this.scheduleValueChange();
      }
      const { binding } = this.page;
      if (this.page.stateChanged(id, state)) {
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
      var _a;
      this.unloaded = true;
      this.clearTimeouts();
      this.device.clearTimeout((_a = this.timerEnd) == null ? void 0 : _a.timeout);
      const comesAndGoes = !!this.page.timer && !this.page.timer.always;
      if (removeFromDevice && (comesAndGoes ? this.isPresent : this.device.config.removeAppsOnStop)) {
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
