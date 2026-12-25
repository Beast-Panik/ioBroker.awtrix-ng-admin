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
var app_inputs_exports = {};
__export(app_inputs_exports, {
  createAppInputObjects: () => createAppInputObjects
});
module.exports = __toCommonJS(app_inputs_exports);
var import_abstract = require("./app-type/abstract");
var import_areas = require("./layout/areas");
function inputCommon(content) {
  switch (content.kind) {
    case "progress":
      return { type: "number", role: "value", def: 0 };
    case "chart":
      return { type: "string", role: "json", def: "[]" };
    default:
      return { type: "mixed", role: "text" };
  }
}
async function createAppInputObjects(adapter, apps) {
  var _a;
  const keep = /* @__PURE__ */ new Set();
  for (const app of apps) {
    const appNameC = import_abstract.AppType.cleanAppName(String((_a = app == null ? void 0 : app.name) != null ? _a : ""), adapter.FORBIDDEN_CHARS);
    const contents = (0, import_areas.normalizeAreas)(app == null ? void 0 : app.areas).flatMap((a) => a.contents.filter((c) => c.source === "input"));
    if (!appNameC || !contents.length || keep.has(appNameC)) {
      continue;
    }
    if (!keep.size) {
      await adapter.extendObject("apps", {
        type: "channel",
        common: {
          name: {
            en: "Contents written by scripts (all devices)",
            de: "Inhalte aus Skripten (alle Ger\xE4te)",
            ru: "\u0421\u043E\u0434\u0435\u0440\u0436\u0438\u043C\u043E\u0435 \u0438\u0437 \u0441\u043A\u0440\u0438\u043F\u0442\u043E\u0432 (\u0432\u0441\u0435 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430)",
            pt: "Conte\xFAdos de scripts (todos os dispositivos)",
            nl: "Inhoud uit scripts (alle apparaten)",
            fr: "Contenus des scripts (tous les appareils)",
            it: "Contenuti dagli script (tutti i dispositivi)",
            es: "Contenidos de scripts (todos los dispositivos)",
            pl: "Tre\u015Bci ze skrypt\xF3w (wszystkie urz\u0105dzenia)",
            uk: "\u0412\u043C\u0456\u0441\u0442 \u0437\u0456 \u0441\u043A\u0440\u0438\u043F\u0442\u0456\u0432 (\u0443\u0441\u0456 \u043F\u0440\u0438\u0441\u0442\u0440\u043E\u0457)",
            "zh-cn": "\u811A\u672C\u5199\u5165\u7684\u5185\u5BB9\uFF08\u6240\u6709\u8BBE\u5907\uFF09"
          }
        },
        native: {}
      });
    }
    keep.add(appNameC);
    await adapter.extendObject(`apps.${appNameC}`, { type: "channel", common: { name: app.name }, native: {} });
    for (const content of contents) {
      keep.add(`${appNameC}.${content.id}`);
      await adapter.extendObject(`apps.${appNameC}.${content.id}`, {
        type: "state",
        common: {
          name: `${app.name} ${content.id} (${content.kind})`,
          read: true,
          write: true,
          ...inputCommon(content)
        },
        native: { appInput: content.id }
      });
    }
  }
  const prefix = `${adapter.namespace}.apps.`;
  for (const type of ["state", "channel"]) {
    const rows = await adapter.getObjectViewAsync("system", type, { startkey: prefix, endkey: `${prefix}\u9999` });
    for (const row of rows.rows) {
      if (!keep.has(row.id.substring(prefix.length))) {
        adapter.log.debug(`Deleting ${row.id} (not used by an app anymore)`);
        await adapter.delForeignObjectAsync(row.id);
      }
    }
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  createAppInputObjects
});
//# sourceMappingURL=app-inputs.js.map
