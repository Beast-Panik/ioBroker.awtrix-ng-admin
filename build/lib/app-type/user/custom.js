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
var custom_exports = {};
__export(custom_exports, {
  AppType: () => AppType
});
module.exports = __toCommonJS(custom_exports);
var import_user = require("../user");
var AppType;
((AppType2) => {
  class Custom extends import_user.AppType.UserApp {
    appDefinition;
    objCache;
    isStaticText;
    isBackgroundOnly;
    cooldownTimeout;
    constructor(apiClient, device, definition) {
      super(apiClient, device, definition);
      this.appDefinition = definition;
      this.objCache = void 0;
      this.isStaticText = false;
      this.isBackgroundOnly = false;
      this.cooldownTimeout = void 0;
    }
    getDescription() {
      return "custom";
    }
    getIconForObjectTree() {
      return "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA0NDggNTEyIj48IS0tIUZvbnQgQXdlc29tZSBGcmVlIDYuNy4yIGJ5IEBmb250YXdlc29tZSAtIGh0dHBzOi8vZm9udGF3ZXNvbWUuY29tIExpY2Vuc2UgLSBodHRwczovL2ZvbnRhd2Vzb21lLmNvbS9saWNlbnNlL2ZyZWUgQ29weXJpZ2h0IDIwMjUgRm9udGljb25zLCBJbmMuLS0+PHBhdGggZD0iTTIyNCAyNTZBMTI4IDEyOCAwIDEgMCAyMjQgMGExMjggMTI4IDAgMSAwIDAgMjU2em0tNDUuNyA0OEM3OS44IDMwNCAwIDM4My44IDAgNDgyLjNDMCA0OTguNyAxMy4zIDUxMiAyOS43IDUxMmwzODguNiAwYzE2LjQgMCAyOS43LTEzLjMgMjkuNy0yOS43QzQ0OCAzODMuOCAzNjguMiAzMDQgMjY5LjcgMzA0bC05MS40IDB6Ii8+PC9zdmc+";
    }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    async init(appInfo) {
      var _a, _b;
      const text = String(this.appDefinition.text).trim();
      if (text.length > 0) {
        if (this.appDefinition.objId && text.includes("%s")) {
          try {
            const objId = this.appDefinition.objId;
            const obj = await this.device.getForeignObjectAsync(objId);
            if (obj && obj.type === "state") {
              const state = await this.device.getForeignStateAsync(objId);
              this.isStaticText = false;
              this.objCache = {
                val: state && state.ack ? state.val : void 0,
                type: obj == null ? void 0 : obj.common.type,
                unit: (_a = obj == null ? void 0 : obj.common) == null ? void 0 : _a.unit,
                ts: state ? state.ts : Date.now()
              };
              const supportedTypes = ["string", "number", "mixed"];
              if ((obj == null ? void 0 : obj.common.type) && !supportedTypes.includes(obj.common.type)) {
                this.device.log.warn(
                  `[initCustomApp] Object of app "${this.appDefinition.name}" with objId "${objId}" has invalid type: ${obj.common.type} instead of ${supportedTypes.join(", ")}`
                );
              }
              if (text.includes("%u") && !((_b = obj == null ? void 0 : obj.common) == null ? void 0 : _b.unit)) {
                this.device.log.warn(
                  `[initCustomApp] Object of app "${this.appDefinition.name}" (${objId}) has no unit - remove "%u" from text or define unit in object (common.unit)`
                );
              }
              if (state && !state.ack) {
                this.device.log.info(
                  `[initCustomApp] State value of app "${this.appDefinition.name}" (${objId}) is not acknowledged (ack: false) - waiting for new value`
                );
              }
              await this.device.subscribeForeignStatesAsync(objId);
              await this.device.subscribeForeignObjectsAsync(objId);
              this.device.log.debug(
                `[initCustomApp] Init app "${this.appDefinition.name}" (${obj.common.type}) with objId "${objId}" - subscribed to changes`
              );
            } else {
              this.device.log.warn(
                `[initCustomApp] App "${this.appDefinition.name}" was configured with invalid objId "${objId}": Invalid type ${obj == null ? void 0 : obj.type}`
              );
            }
          } catch (error) {
            this.device.log.error(
              `[initCustomApp] Unable to get object information for app "${this.appDefinition.name}": ${error}`
            );
          }
        } else {
          this.device.log.debug(`[initCustomApp] Init app "${this.appDefinition.name}" with static text`);
          this.isStaticText = true;
        }
      } else if (this.appDefinition.useBackgroundEffect && this.appDefinition.backgroundEffect || !this.appDefinition.useBackgroundEffect && this.appDefinition.backgroundColor) {
        this.device.log.debug(`[initCustomApp] Init app "${this.appDefinition.name}" with background only`);
        this.isBackgroundOnly = true;
      } else if (!this.hasLayout()) {
        this.device.log.warn(
          `[initCustomApp] App "${this.appDefinition.name}" has no text and no background - nothing to display`
        );
      }
      await super.init();
    }
    createAppRequestObj(text, val) {
      const app = { ...this.getLifetimeOptions() };
      if (text !== "") {
        app.text = text;
        app.textCase = "asTyped";
      }
      if (this.appDefinition.useBackgroundEffect) {
        app.effect = this.appDefinition.backgroundEffect;
      } else if (this.appDefinition.backgroundColor) {
        app.backgroundColor = this.appDefinition.backgroundColor;
      }
      if (this.appDefinition.textColor) {
        app.textColor = this.appDefinition.textColor;
      }
      if (this.appDefinition.noScroll) {
        app.scroll = { mode: "static" };
      } else {
        if (this.appDefinition.scrollSpeed > 0) {
          app.scroll = { speed: this.appDefinition.scrollSpeed };
        }
        if (this.appDefinition.repeat > 0) {
          app.repeat = this.appDefinition.repeat;
        }
      }
      if (this.appDefinition.icon) {
        app.icon = this.appDefinition.icon;
      }
      if (this.appDefinition.duration > 0) {
        app.durationMs = this.appDefinition.duration * 1e3;
      }
      if (typeof val === "number") {
        if (this.appDefinition.thresholdLtActive && val < this.appDefinition.thresholdLtValue) {
          this.device.log.debug(
            `[createAppRequestObj] LT < custom app "${this.appDefinition.name}" has a value (${val}) less than ${this.appDefinition.thresholdLtValue} - overriding values`
          );
          if (this.appDefinition.thresholdLtIcon) {
            app.icon = this.appDefinition.thresholdLtIcon;
          }
          if (this.appDefinition.thresholdLtTextColor) {
            app.textColor = this.appDefinition.thresholdLtTextColor;
          }
          if (this.appDefinition.thresholdLtBackgroundColor) {
            app.backgroundColor = this.appDefinition.thresholdLtBackgroundColor;
            if (this.appDefinition.useBackgroundEffect) {
              delete app.effect;
            }
          }
        } else if (this.appDefinition.thresholdGtActive && val > this.appDefinition.thresholdGtValue) {
          this.device.log.debug(
            `[createAppRequestObj] GT > custom app "${this.appDefinition.name}" has a value (${val}) greater than ${this.appDefinition.thresholdGtValue} - overriding values`
          );
          if (this.appDefinition.thresholdGtIcon) {
            app.icon = this.appDefinition.thresholdGtIcon;
          }
          if (this.appDefinition.thresholdGtTextColor) {
            app.textColor = this.appDefinition.thresholdGtTextColor;
          }
          if (this.appDefinition.thresholdGtBackgroundColor) {
            app.backgroundColor = this.appDefinition.thresholdGtBackgroundColor;
            if (this.appDefinition.useBackgroundEffect) {
              delete app.effect;
            }
          }
        }
      } else if (this.appDefinition.thresholdLtActive || this.appDefinition.thresholdGtActive) {
        this.device.log.warn(
          `[createAppRequestObj] Found enabled thresholds for custom app "${this.appDefinition.name}" - data type is invalid (${typeof val})`
        );
      }
      return app;
    }
    /**
     * Text of the app with the formatted value of the state (%s) and its unit (%u)
     *
     * @param text - configured text
     * @param val - value of the state
     */
    formatDisplayText(text, val) {
      var _a, _b, _c, _d, _e;
      let newVal = val;
      if (((_a = this.objCache) == null ? void 0 : _a.type) === "number") {
        const realVal = typeof val !== "number" ? parseFloat(val) : val;
        const decimals = typeof this.appDefinition.decimals === "string" ? parseInt(this.appDefinition.decimals) : (_b = this.appDefinition.decimals) != null ? _b : 3;
        if (!isNaN(realVal) && realVal % 1 !== 0) {
          const valParts = String(realVal).split(".");
          const countDigits = valParts[0].length;
          let countDecimals = valParts[1].length || 3;
          this.device.log.debug(
            `[refreshCustomApp] value of objId "${this.appDefinition.objId}" has ${countDigits} digits and ${countDecimals} decimals`
          );
          if (countDecimals > decimals) {
            countDecimals = decimals;
          }
          const numFormat = this.device.config.numberFormat;
          if (this.appDefinition.dynamicRound) {
            let maxLength = 7;
            if (this.appDefinition.icon) {
              maxLength = 5;
            }
            maxLength -= countDigits;
            if ([".,", ",."].includes(numFormat) && countDigits > 3) {
              maxLength -= 1;
            }
            maxLength -= ((_c = this.objCache) == null ? void 0 : _c.unit) ? text.trim().replace("%s", "").replace("%u", this.objCache.unit).length : 1;
            if (maxLength < countDecimals) {
              countDecimals = maxLength >= 0 ? maxLength : 0;
            }
          }
          if (numFormat === "system") {
            newVal = this.device.formatValue(realVal, countDecimals);
          } else if ([".,", ",."].includes(numFormat)) {
            newVal = this.device.formatValue(realVal, countDecimals, numFormat);
          } else if (numFormat === ".") {
            newVal = realVal.toFixed(countDecimals);
          } else if (numFormat === ",") {
            newVal = realVal.toFixed(countDecimals).replace(".", ",");
          }
          this.device.log.debug(
            `[refreshCustomApp] value (formatted) of objId "${this.appDefinition.objId}" from ${realVal} to ${newVal} (${countDecimals} decimals) with "${numFormat}"`
          );
        }
      }
      return text.replace("%s", String(newVal)).replace("%u", (_e = (_d = this.objCache) == null ? void 0 : _d.unit) != null ? _e : "").trim();
    }
    getAppValues() {
      var _a, _b, _c;
      const text = String((_a = this.appDefinition.text) != null ? _a : "").trim();
      let displayText = text.replace("%u", "").trim();
      let val;
      if (this.objCache && !this.isStaticText) {
        val = this.objCache.val;
        displayText = typeof val !== "undefined" ? this.formatDisplayText(text, val) : "";
      }
      const classic = this.createAppRequestObj(displayText, val);
      const value = typeof val === "number" ? val : typeof val === "string" ? parseFloat(val) : NaN;
      return {
        text: displayText || void 0,
        color: typeof classic.textColor === "string" ? classic.textColor : void 0,
        icon: classic.icon,
        value: Number.isFinite(value) ? value : void 0,
        unit: (_c = (_b = this.objCache) == null ? void 0 : _b.unit) != null ? _c : void 0
      };
    }
    getLayoutTiming() {
      const timing = { ...this.getLifetimeOptions() };
      if (this.appDefinition.duration > 0) {
        timing.durationMs = this.appDefinition.duration * 1e3;
      }
      return timing;
    }
    async refresh() {
      if (this.hasLayout()) {
        return await super.refresh() ? this.refreshLayout() : false;
      }
      let refreshed = false;
      if (await super.refresh()) {
        const text = String(this.appDefinition.text).trim();
        if (this.objCache && !this.isStaticText) {
          this.device.log.debug(
            `[refreshCustomApp] Refreshing custom app "${this.appDefinition.name}" with icon "${this.appDefinition.icon}" and text "${this.appDefinition.text}"`
          );
          try {
            const val = this.objCache.val;
            if (typeof val !== "undefined") {
              const displayText = this.formatDisplayText(text, val);
              if (displayText.length > 0) {
                await this.pushApp(this.createAppRequestObj(displayText, val), "state value");
                refreshed = true;
              } else {
                await this.removeApp("empty text");
              }
            } else {
              await this.removeApp("no state data");
            }
          } catch (error) {
            this.device.log.error(
              `[refreshCustomApp] Unable to refresh app "${this.appDefinition.name}": ${error}`
            );
          }
        } else if (this.isStaticText) {
          this.device.log.debug(
            `[refreshCustomApp] Creating app "${this.appDefinition.name}" with icon "${this.appDefinition.icon}" and static text "${this.appDefinition.text}"`
          );
          if (this.appDefinition.objId) {
            this.device.log.warn(
              `[refreshCustomApp] App "${this.appDefinition.name}" was defined with objId "${this.appDefinition.objId}" but "%s" is not used in the text - state changes will be ignored`
            );
          }
          const displayText = text.replace("%u", "").trim();
          if (displayText.length > 0) {
            await this.pushApp(this.createAppRequestObj(displayText), "static text");
            refreshed = true;
          } else {
            await this.removeApp("static text is empty");
          }
        } else if (this.isBackgroundOnly) {
          await this.pushApp(this.createAppRequestObj(""), "background only");
          refreshed = true;
        }
      }
      if (refreshed) {
        this.scheduleKeepAlive();
      }
      return refreshed;
    }
    async stateChanged(id, state) {
      await super.stateChanged(id, state);
      if (this.objCache && !this.isStaticText) {
        if (id && state && id === this.appDefinition.objId) {
          if (state.ack) {
            if (state.val !== this.objCache.val) {
              this.device.log.debug(
                `[onStateChange] "${this.appDefinition.name}" received state change of objId "${id}" from ${this.objCache.val} to ${state.val} (ts: ${state.ts})`
              );
              if (this.objCache.ts + this.ignoreNewValueForAppInTimeRange * 1e3 < state.ts) {
                this.objCache.val = this.objCache.type === "mixed" ? String(state.val) : state.val;
                this.objCache.ts = state.ts;
                this.clearCooldownTimeout();
                await this.refresh();
              } else {
                this.device.log.debug(
                  `[onStateChange] "${this.appDefinition.name}" ignoring customApps state change of objId "${id}" to ${state.val} - refreshes too fast (within ${this.ignoreNewValueForAppInTimeRange} seconds) - Last update: ${this.device.formatDate(this.objCache.ts, "YYYY-MM-DD hh:mm:ss.sss")}`
                );
                this.clearCooldownTimeout();
                this.cooldownTimeout = this.device.setTimeout(
                  async () => {
                    this.cooldownTimeout = void 0;
                    if (this.objCache) {
                      this.objCache.val = this.objCache.type === "mixed" ? String(state.val) : state.val;
                      this.objCache.ts = state.ts;
                      await this.refresh();
                    }
                  },
                  (this.ignoreNewValueForAppInTimeRange + 1) * 1e3
                  // +1 seconds
                );
              }
            }
          } else {
            this.device.log.debug(
              `[onStateChange] "${this.appDefinition.name}" ignoring state change of "${id}" to ${state.val} - ack is false`
            );
          }
        }
      }
    }
    async objectChanged(id, obj) {
      var _a;
      await super.objectChanged(id, obj);
      if (this.objCache && !this.isStaticText) {
        if (id && id === this.appDefinition.objId) {
          if (!obj) {
            this.objCache = void 0;
          } else {
            this.objCache.type = obj == null ? void 0 : obj.common.type;
            this.objCache.unit = (_a = obj == null ? void 0 : obj.common) == null ? void 0 : _a.unit;
            await this.refresh();
          }
        }
      }
    }
    clearCooldownTimeout() {
      if (this.cooldownTimeout) {
        this.device.clearTimeout(this.cooldownTimeout);
        this.cooldownTimeout = void 0;
      }
    }
    async unloadAsync(removeFromDevice) {
      if (this.cooldownTimeout) {
        this.device.log.debug(`clearing custom app cooldown timeout for "${this.getName()}"`);
        this.device.clearTimeout(this.cooldownTimeout);
        this.cooldownTimeout = void 0;
      }
      await super.unloadAsync(removeFromDevice);
    }
  }
  AppType2.Custom = Custom;
})(AppType || (AppType = {}));
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AppType
});
//# sourceMappingURL=custom.js.map
