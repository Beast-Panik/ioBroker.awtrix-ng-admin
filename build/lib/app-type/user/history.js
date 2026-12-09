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
var history_exports = {};
__export(history_exports, {
  AppType: () => AppType
});
module.exports = __toCommonJS(history_exports);
var import_bindings = require("../../layout/bindings");
var import_user = require("../user");
var AppType;
((AppType2) => {
  class History extends import_user.AppType.UserApp {
    appDefinition;
    isValidSourceInstance;
    isValidObjId;
    refreshTimeout;
    /** history data for elements of the layout with the source "app" */
    chartValues;
    constructor(apiClient, device, definition) {
      super(apiClient, device, definition);
      this.appDefinition = definition;
      this.isValidSourceInstance = false;
      this.isValidObjId = false;
      this.refreshTimeout = void 0;
    }
    getDescription() {
      return "history";
    }
    getIconForObjectTree() {
      return "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0NDggNTEyIj48IS0tIUZvbnQgQXdlc29tZSBGcmVlIDYuNy4yIGJ5IEBmb250YXdlc29tZSAtIGh0dHBzOi8vZm9udGF3ZXNvbWUuY29tIExpY2Vuc2UgLSBodHRwczovL2ZvbnRhd2Vzb21lLmNvbS9saWNlbnNlL2ZyZWUgQ29weXJpZ2h0IDIwMjUgRm9udGljb25zLCBJbmMuLS0+PHBhdGggZD0iTTE2MCA4MGMwLTI2LjUgMjEuNS00OCA0OC00OGwzMiAwYzI2LjUgMCA0OCAyMS41IDQ4IDQ4bDAgMzUyYzAgMjYuNS0yMS41IDQ4LTQ4IDQ4bC0zMiAwYy0yNi41IDAtNDgtMjEuNS00OC00OGwwLTM1MnpNMCAyNzJjMC0yNi41IDIxLjUtNDggNDgtNDhsMzIgMGMyNi41IDAgNDggMjEuNSA0OCA0OGwwIDE2MGMwIDI2LjUtMjEuNSA0OC00OCA0OGwtMzIgMGMtMjYuNSAwLTQ4LTIxLjUtNDgtNDhMMCAyNzJ6TTM2OCA5NmwzMiAwYzI2LjUgMCA0OCAyMS41IDQ4IDQ4bDAgMjg4YzAgMjYuNS0yMS41IDQ4LTQ4IDQ4bC0zMiAwYy0yNi41IDAtNDgtMjEuNS00OC00OGwwLTI4OGMwLTI2LjUgMjEuNS00OCA0OC00OHoiLz48L3N2Zz4=";
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async init(appInfo) {
      await this.validateSource(true);
      await super.init();
    }
    /**
     * Checks if the source instance is running and if logging is configured for objId.
     * Warnings are just logged on init - later checks (on every refresh while invalid) log as debug.
     */
    async validateSource(isInit) {
      var _a, _b, _c;
      const logWarn = (msg) => isInit ? this.device.log.warn(msg) : this.device.log.debug(msg);
      const logInfo = (msg) => isInit ? this.device.log.info(msg) : this.device.log.debug(msg);
      this.isValidSourceInstance = false;
      this.isValidObjId = false;
      try {
        if (this.appDefinition.sourceInstance) {
          const sourceInstanceObj = await this.device.getForeignObjectAsync(
            `system.adapter.${this.appDefinition.sourceInstance}`
          );
          if (sourceInstanceObj && ((_a = sourceInstanceObj.common) == null ? void 0 : _a.getHistory)) {
            const sourceInstanceAliveState = await this.device.getForeignStateAsync(
              `system.adapter.${this.appDefinition.sourceInstance}.alive`
            );
            if (sourceInstanceAliveState && sourceInstanceAliveState.val) {
              this.device.log.debug(
                `[initHistoryApp] Found valid source instance for history data: ${this.appDefinition.sourceInstance}`
              );
              this.isValidSourceInstance = true;
            } else {
              logWarn(
                `[initHistoryApp] Unable to get history data of "${this.appDefinition.sourceInstance}": instance not running (stopped)`
              );
            }
          } else {
            logWarn(
              `[initHistoryApp] Unable to get history data of "${this.appDefinition.sourceInstance}": no valid source for getHistory()`
            );
          }
        }
        if (this.appDefinition.objId) {
          this.device.log.debug(
            `[initHistoryApp] getting history data for app "${this.appDefinition.name}" of "${this.appDefinition.objId}" from ${this.appDefinition.sourceInstance}`
          );
          if (this.isValidSourceInstance) {
            const sourceObj = await this.device.getForeignObjectAsync(this.appDefinition.objId);
            if (sourceObj && Object.prototype.hasOwnProperty.call(
              (_c = (_b = sourceObj == null ? void 0 : sourceObj.common) == null ? void 0 : _b.custom) != null ? _c : {},
              this.appDefinition.sourceInstance
            )) {
              this.isValidObjId = true;
            } else {
              logInfo(
                `[initHistoryApp] Unable to get data for app "${this.appDefinition.name}" of "${this.appDefinition.objId}": logging is not configured for this object`
              );
            }
          } else {
            logInfo(
              `[initHistoryApp] Unable to get data for app "${this.appDefinition.name}" of "${this.appDefinition.objId}": source invalid or unavailable`
            );
          }
        }
      } catch (error) {
        this.device.log.error(
          `[initHistoryApp] Unable to get data for app "${this.appDefinition.name}" of "${this.appDefinition.objId}": ${error}`
        );
      }
    }
    async refresh() {
      var _a;
      let refreshed = false;
      try {
        if (await super.refresh()) {
          if (!this.isValidSourceInstance || !this.isValidObjId) {
            await this.validateSource(false);
          }
          if (this.hasLayout()) {
            this.chartValues = this.isValidSourceInstance && this.isValidObjId ? await this.readHistoryData(128) : void 0;
            refreshed = await this.refreshLayout();
          } else if (this.isValidSourceInstance && this.isValidObjId) {
            refreshed = await this.refreshHistoryData();
          }
        }
      } catch (error) {
        this.device.log.warn(
          `[refreshHistoryApp] Unable to refresh app "${this.appDefinition.name}": ${error}`
        );
      }
      this.device.log.debug(
        `re-creating history apps timeout (${(_a = this.device.config.historyAppsRefreshInterval) != null ? _a : 300} seconds)`
      );
      this.refreshTimeout = this.refreshTimeout || this.device.setTimeout(
        async () => {
          this.refreshTimeout = void 0;
          await this.refresh();
        },
        this.device.config.historyAppsRefreshInterval * 1e3 || 5 * 60 * 1e3
      );
      return refreshed;
    }
    /**
     * Newest values of the configured state (rounded)
     *
     * @param limit - number of values
     */
    async readHistoryData(limit) {
      const values = await (0, import_bindings.readHistory)(this.device, {
        instance: this.appDefinition.sourceInstance,
        oid: this.appDefinition.objId,
        mode: this.appDefinition.mode === "aggregate" ? "aggregate" : "last",
        aggregation: this.appDefinition.aggregation,
        step: this.appDefinition.step,
        limit
      });
      const graphData = values.map((val) => Math.round(val));
      this.device.log.debug(
        `[refreshHistoryApp] Data for app "${this.appDefinition.name}" of "${this.appDefinition.objId}": ${JSON.stringify(graphData)}`
      );
      return graphData;
    }
    getAppValues() {
      var _a;
      return {
        chart: this.chartValues,
        icon: this.appDefinition.icon || void 0,
        value: ((_a = this.chartValues) == null ? void 0 : _a.length) ? this.chartValues[this.chartValues.length - 1] : void 0
      };
    }
    getLayoutTiming() {
      const timing = {
        // Remove app if there is no update in configured interval (+ buffer)
        lifetimeMs: (this.device.config.historyAppsRefreshInterval + 60) * 1e3
      };
      if (this.appDefinition.duration > 0) {
        timing.durationMs = this.appDefinition.duration * 1e3;
      }
      return timing;
    }
    refreshesHistoryItself() {
      return true;
    }
    async refreshHistoryData() {
      const itemCount = this.appDefinition.icon ? 11 : 16;
      const graphData = await this.readHistoryData(itemCount);
      if (graphData.length > 0) {
        const moreOptions = {};
        if (this.appDefinition.duration > 0) {
          moreOptions.durationMs = this.appDefinition.duration * 1e3;
        }
        if (this.appDefinition.repeat > 0) {
          moreOptions.repeat = this.appDefinition.repeat;
        }
        if (this.appDefinition.display == "bar") {
          moreOptions.barChart = graphData;
        } else {
          moreOptions.lineChart = graphData;
        }
        await this.pushApp(
          {
            chartColor: this.appDefinition.lineColor || "#FF0000",
            backgroundColor: this.appDefinition.backgroundColor || "#000000",
            chartAutoscale: true,
            icon: this.appDefinition.icon,
            lifetimeMs: (this.device.config.historyAppsRefreshInterval + 60) * 1e3,
            // Remove app if there is no update in configured interval (+ buffer)
            ...moreOptions
          },
          "history data"
        );
        return true;
      }
      await this.removeApp("no history data");
      return false;
    }
    async unloadAsync(removeFromDevice) {
      if (this.refreshTimeout) {
        this.device.log.debug(`clearing history app timeout for "${this.getName()}"`);
        this.device.clearTimeout(this.refreshTimeout);
        this.refreshTimeout = void 0;
      }
      await super.unloadAsync(removeFromDevice);
    }
  }
  AppType2.History = History;
})(AppType || (AppType = {}));
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AppType
});
//# sourceMappingURL=history.js.map
