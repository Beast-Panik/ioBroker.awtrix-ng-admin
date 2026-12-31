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
var alexa_timers_exports = {};
__export(alexa_timers_exports, {
  AlexaTimers: () => AlexaTimers
});
module.exports = __toCommonJS(alexa_timers_exports);
var import_timer = require("./layout/timer");
const PATTERN = "alexa2.*.Echo-Devices.*.Timer.activeTimerList";
const STATE_ID = /^(alexa2\.\d+\.Echo-Devices\.[^.]+)\.Timer\.activeTimerList$/;
const HIDDEN_FAMILIES = ["VOX", "WHA"];
class AlexaTimers {
  adapter;
  lists = /* @__PURE__ */ new Map();
  names = /* @__PURE__ */ new Map();
  /** apps, groups and leftovers without a device: their timers count, but they are not offered for selection */
  hidden = /* @__PURE__ */ new Set();
  constructor(adapter) {
    this.adapter = adapter;
  }
  /** Subscribes and reads the timers of all Echos - also of those which are added later */
  async start() {
    await this.adapter.subscribeForeignStatesAsync(PATTERN);
    await this.read();
  }
  /** Reads the lists and names of all Echos */
  async read() {
    const states = await this.adapter.getForeignStatesAsync(PATTERN);
    const ids = Object.keys(states != null ? states : {}).filter((id) => STATE_ID.test(id));
    this.lists.clear();
    await Promise.all(
      ids.map(async (id) => {
        var _a;
        const device = STATE_ID.exec(id)[1];
        await this.readDevice(device);
        this.lists.set(device, (0, import_timer.parseTimers)((_a = states[id]) == null ? void 0 : _a.val, device, this.names.get(device)));
      })
    );
  }
  async readDevice(device) {
    var _a, _b, _c;
    const [obj, family] = await Promise.all([
      this.adapter.getForeignObjectAsync(device),
      this.adapter.getForeignStateAsync(`${device}.Info.deviceFamily`)
    ]);
    if (!obj || HIDDEN_FAMILIES.includes(String(family == null ? void 0 : family.val))) {
      this.hidden.add(device);
    } else {
      this.hidden.delete(device);
    }
    const name = (_a = obj == null ? void 0 : obj.common) == null ? void 0 : _a.name;
    const text = name && typeof name === "object" ? (_c = (_b = name[this.adapter.language]) != null ? _b : name.en) != null ? _c : Object.values(name)[0] : name;
    this.names.set(device, text || device.split(".").pop());
  }
  /** The state is a list of timers */
  isSource(id) {
    return STATE_ID.test(id);
  }
  /**
   * New list of an Echo
   *
   * @param id - id of the state
   * @param state - new state
   */
  async stateChanged(id, state) {
    var _a, _b;
    const device = (_a = STATE_ID.exec(id)) == null ? void 0 : _a[1];
    if (!device) {
      return;
    }
    this.lists.set(device, (0, import_timer.parseTimers)(state == null ? void 0 : state.val, device, this.names.get(device)));
    if (!this.names.has(device)) {
      await this.readDevice(device);
      (_b = this.lists.get(device)) == null ? void 0 : _b.forEach((timer) => timer.deviceName = this.names.get(device));
    }
  }
  /** All known timers, also those which have just ended */
  list() {
    return [...this.lists.values()].flat();
  }
  /** Echos to choose from, sorted by name */
  devices() {
    return [...this.lists.keys()].filter((id) => !this.hidden.has(id)).map((id) => {
      var _a;
      return { id, name: (_a = this.names.get(id)) != null ? _a : id };
    }).sort((a, b) => a.name.localeCompare(b.name));
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  AlexaTimers
});
//# sourceMappingURL=alexa-timers.js.map
