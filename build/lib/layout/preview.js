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
var preview_exports = {};
__export(preview_exports, {
  PREVIEW_NOTIFICATION: () => PREVIEW_NOTIFICATION,
  previewApp: () => previewApp
});
module.exports = __toCommonJS(preview_exports);
var import_abstract = require("../app-type/abstract");
var import_areas = require("./areas");
var import_page = require("./page");
const PREVIEW_NOTIFICATION = "app-preview";
const PREVIEW_DURATION_MS = 1e4;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function previewApp(device, app) {
  var _a, _b;
  const client = device.getConnectedClient();
  if (!client) {
    throw new Error("API is not connected (device offline ?)");
  }
  const page = new import_page.AreaPage(device, (0, import_areas.normalizeAreas)(app.areas), app.background, app.timer);
  await page.binding.init(false);
  const appNameC = import_abstract.AppType.cleanAppName((_a = app.name) != null ? _a : "", device.FORBIDDEN_CHARS);
  if (appNameC) {
    for (const id of page.inputIds()) {
      const state = await device.getForeignStateAsync(`${device.adapter.namespace}.apps.${appNameC}.${id}`);
      page.binding.inputs.set(id, (_b = state == null ? void 0 : state.val) != null ? _b : void 0);
    }
  }
  if (page.timer) {
    await device.adapter.alexaTimers.read();
  }
  const { payload, error, warnings } = await page.render(Date.now(), true);
  if (!payload) {
    throw new Error(error != null ? error : "unable to render the app");
  }
  await client.notifications.send({
    ...payload,
    name: PREVIEW_NOTIFICATION,
    durationMs: PREVIEW_DURATION_MS,
    stack: false,
    wakeup: true
  });
  await sleep(900);
  const screen = await client.display.getScreen();
  return { width: screen.width, height: screen.height, pixels: Array.from(screen.pixels), warnings };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  PREVIEW_NOTIFICATION,
  previewApp
});
//# sourceMappingURL=preview.js.map
