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
var import_bindings = require("../layout/bindings");
var import_model = require("../layout/model");
var import_render = require("../layout/render");
var import_resolve = require("../layout/resolve");
var import_abstract = require("./abstract");
var AppType;
((AppType2) => {
  class UserApp extends import_abstract.AppType.AbstractApp {
    definition;
    ignoreNewValueForAppInTimeRange;
    keepAliveTimeout;
    /** data sources of the layout (undefined: classic display) */
    layoutBinding;
    layoutRefreshTimeout;
    historyTimeout;
    lastLayoutPush;
    /** Interval to transfer the app again (if a lifetime is used) */
    static KEEP_ALIVE_INTERVAL_MS = 5 * 60 * 1e3;
    constructor(apiClient, device, definition) {
      super(apiClient, device, definition.name);
      this.definition = definition;
      this.ignoreNewValueForAppInTimeRange = Math.min(device.config.ignoreNewValueForAppInTimeRange, 10);
      this.keepAliveTimeout = void 0;
      const layout = (0, import_model.normalizeLayout)(definition.layout);
      this.layoutBinding = (0, import_model.hasLayout)(layout) ? new import_bindings.LayoutBinding(device, layout) : void 0;
      this.layoutRefreshTimeout = void 0;
      this.historyTimeout = void 0;
      this.lastLayoutPush = 0;
    }
    /** The app is shown with a layout of the layout editor */
    hasLayout() {
      return !!this.layoutBinding;
    }
    async init(appInfo) {
      if (this.layoutBinding) {
        await this.layoutBinding.init();
      }
      await super.init(appInfo);
    }
    /**
     * Apps get a lifetime if they should be removed when the instance is stopped. So they
     * disappear from the device if the adapter is not running anymore (e.g. after a crash).
     */
    useLifetime() {
      return !!this.device.config.removeAppsOnStop;
    }
    /**
     * Lifetime options for the app payload (just if lifetime is used)
     */
    getLifetimeOptions() {
      if (this.useLifetime()) {
        return { lifetimeMs: UserApp.KEEP_ALIVE_INTERVAL_MS + 60 * 1e3 };
      }
      return {};
    }
    /**
     * Transfers the app again before the lifetime ends (even if the value did not change)
     */
    scheduleKeepAlive() {
      if (!this.useLifetime()) {
        return;
      }
      this.clearKeepAlive();
      this.keepAliveTimeout = this.device.setTimeout(async () => {
        this.keepAliveTimeout = void 0;
        if (this.device.isApiConnected()) {
          this.device.log.debug(`[keepAlive] Transferring app "${this.getName()}" again`);
          await this.refresh();
        } else {
          this.scheduleKeepAlive();
        }
      }, UserApp.KEEP_ALIVE_INTERVAL_MS);
    }
    clearKeepAlive() {
      if (this.keepAliveTimeout) {
        this.device.clearTimeout(this.keepAliveTimeout);
        this.keepAliveTimeout = void 0;
      }
    }
    // -------------------------------------------------------------------------------------------------------------
    // Layout
    // -------------------------------------------------------------------------------------------------------------
    /**
     * Values of the app type for elements with the source "app" (e.g. formatted value of a custom app)
     */
    getAppValues() {
      return void 0;
    }
    /**
     * Duration, lifetime and repeat of the layout page
     */
    getLayoutTiming() {
      return { ...this.getLifetimeOptions() };
    }
    /**
     * The app type refreshes history data itself (history apps) - else the app is refreshed in the interval of
     * the history apps if the layout shows history data
     */
    refreshesHistoryItself() {
      return false;
    }
    /**
     * Values of the app type for the preview of the layout editor
     */
    currentAppValues() {
      return this.getAppValues();
    }
    /**
     * Payload of the layout with the current values for this device
     */
    async renderLayout() {
      const binding = this.layoutBinding;
      if (!binding) {
        return { error: "the app has no layout", warnings: [], usesHistory: false };
      }
      const display = this.device.getDisplayInfo();
      if (!display) {
        return { error: "size of the display is unknown", warnings: [], usesHistory: false };
      }
      const picked = (0, import_render.pickVariant)(binding.layout, display);
      if (!picked) {
        return {
          error: `No layout for ${display.width}x${display.height} pixels (or smaller)`,
          warnings: [],
          usesHistory: false
        };
      }
      const charts = (0, import_bindings.historyCharts)(picked.variant.elements);
      await binding.refreshHistory(charts);
      const ctx = binding.context(
        this.getAppValues(),
        (value, decimals) => (0, import_bindings.formatNumber)(this.device, value, decimals)
      );
      const resolved = picked.variant.elements.map((element) => (0, import_resolve.resolveElement)(element, ctx));
      const { payload, warnings } = (0, import_render.renderLayout)(picked, resolved, display);
      return {
        payload: { ...payload, ...this.getLayoutTiming() },
        warnings: [...binding.errors(), ...warnings],
        usesHistory: charts.length > 0
      };
    }
    /**
     * Transfers the layout to the device - or removes the app if the device cannot show the layout
     */
    async refreshLayout() {
      var _a, _b;
      this.clearLayoutRefresh();
      this.lastLayoutPush = Date.now();
      let refreshed = false;
      const result = await this.renderLayout();
      if (result.payload) {
        if (result.warnings.length) {
          this.device.log.debug(`[refreshLayout] App "${this.getName()}": ${result.warnings.join("; ")}`);
        }
        refreshed = await this.pushApp(result.payload, "layout", result.warnings.join("; ") || null);
      } else {
        this.device.log.debug(`[refreshLayout] App "${this.getName()}" is not shown: ${result.error}`);
        if (this.isPresent) {
          await this.removeApp((_a = result.error) != null ? _a : "layout");
        }
        await this.setAppStatus(false, (_b = result.error) != null ? _b : null);
      }
      if (refreshed) {
        this.scheduleKeepAlive();
      }
      if (result.usesHistory && !this.refreshesHistoryItself() && !this.historyTimeout) {
        this.historyTimeout = this.device.setTimeout(
          async () => {
            this.historyTimeout = void 0;
            await this.refresh();
          },
          (this.device.config.historyAppsRefreshInterval || 300) * 1e3
        );
      }
      return refreshed;
    }
    /**
     * Transfers the layout again after a value has changed - at most once within ignoreNewValueForAppInTimeRange
     */
    scheduleLayoutRefresh() {
      if (this.layoutRefreshTimeout) {
        return;
      }
      const wait = Math.max(100, this.lastLayoutPush + this.ignoreNewValueForAppInTimeRange * 1e3 - Date.now());
      this.layoutRefreshTimeout = this.device.setTimeout(async () => {
        this.layoutRefreshTimeout = void 0;
        if (this.device.isApiConnected()) {
          await this.refresh();
        }
      }, wait);
    }
    clearLayoutRefresh() {
      if (this.layoutRefreshTimeout) {
        this.device.clearTimeout(this.layoutRefreshTimeout);
        this.layoutRefreshTimeout = void 0;
      }
    }
    async stateChanged(id, state) {
      var _a;
      await super.stateChanged(id, state);
      if ((_a = this.layoutBinding) == null ? void 0 : _a.stateChanged(id, state)) {
        this.scheduleLayoutRefresh();
      }
    }
    async objectChanged(id, obj) {
      var _a;
      await super.objectChanged(id, obj);
      if ((_a = this.layoutBinding) == null ? void 0 : _a.objectChanged(id, obj)) {
        this.scheduleLayoutRefresh();
      }
    }
    async unloadAsync(removeFromDevice) {
      this.clearKeepAlive();
      this.clearLayoutRefresh();
      if (this.historyTimeout) {
        this.device.clearTimeout(this.historyTimeout);
        this.historyTimeout = void 0;
      }
      if (removeFromDevice && this.device.config.removeAppsOnStop) {
        this.device.log.info(`[onUnload] Deleting app on Awtrix NG with name "${this.definition.name}"`);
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
