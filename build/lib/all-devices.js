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
var all_devices_exports = {};
__export(all_devices_exports, {
  ALL_FOLDER: () => ALL_FOLDER,
  ALL_NOTIFICATION_OBJECTS: () => ALL_NOTIFICATION_OBJECTS,
  ALL_NOTIFICATION_OPTIONS: () => ALL_NOTIFICATION_OPTIONS,
  allDeviceObjects: () => allDeviceObjects,
  buildAllNotification: () => buildAllNotification,
  mirroredObjects: () => mirroredObjects
});
module.exports = __toCommonJS(all_devices_exports);
var import_device_objects = require("./device-objects");
const ALL_FOLDER = "all";
const NOT_MIRRORED = [/^info(\.|$)/, /^device\.firmware(\.|$)/];
const ALL_NOTIFICATION_OPTIONS = ["icon", "textColor", "durationMs", "hold", "wakeup", "sound"];
function names(en, de, ru, pt, nl, fr, it, es, pl, uk, zh) {
  return { en, de, ru, pt, nl, fr, it, es, pl, uk, "zh-cn": zh };
}
function notificationState(id, common) {
  return {
    _id: `notification.${id}`,
    type: "state",
    common: { read: true, write: true, ...common },
    native: {}
  };
}
const ALL_NOTIFICATION_OBJECTS = [
  notificationState("text", {
    name: names(
      "Text - shows a notification on all devices",
      "Text - zeigt eine Benachrichtigung auf allen Uhren",
      "\u0422\u0435\u043A\u0441\u0442 - \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0435\u0442 \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u0435 \u043D\u0430 \u0432\u0441\u0435\u0445 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430\u0445",
      "Texto - mostra uma notifica\xE7\xE3o em todos os dispositivos",
      "Tekst - toont een melding op alle apparaten",
      "Texte - affiche une notification sur tous les appareils",
      "Testo - mostra una notifica su tutti i dispositivi",
      "Texto - muestra una notificaci\xF3n en todos los dispositivos",
      "Tekst - pokazuje powiadomienie na wszystkich urz\u0105dzeniach",
      "\u0422\u0435\u043A\u0441\u0442 - \u043F\u043E\u043A\u0430\u0437\u0443\u0454 \u0441\u043F\u043E\u0432\u0456\u0449\u0435\u043D\u043D\u044F \u043D\u0430 \u0432\u0441\u0456\u0445 \u043F\u0440\u0438\u0441\u0442\u0440\u043E\u044F\u0445",
      "\u6587\u672C - \u5728\u6240\u6709\u8BBE\u5907\u4E0A\u663E\u793A\u901A\u77E5"
    ),
    type: "string",
    role: "text",
    def: ""
  }),
  notificationState("icon", {
    name: names(
      "Icon",
      "Symbol",
      "\u0417\u043D\u0430\u0447\u043E\u043A",
      "\xCDcone",
      "Pictogram",
      "Ic\xF4ne",
      "Icona",
      "Icono",
      "Ikona",
      "\u0417\u043D\u0430\u0447\u043E\u043A",
      "\u56FE\u6807"
    ),
    type: "string",
    role: "text",
    def: ""
  }),
  notificationState("textColor", {
    name: names(
      "Text color",
      "Textfarbe",
      "\u0426\u0432\u0435\u0442 \u0442\u0435\u043A\u0441\u0442\u0430",
      "Cor do texto",
      "Tekstkleur",
      "Couleur du texte",
      "Colore del testo",
      "Color del texto",
      "Kolor tekstu",
      "\u041A\u043E\u043B\u0456\u0440 \u0442\u0435\u043A\u0441\u0442\u0443",
      "\u6587\u5B57\u989C\u8272"
    ),
    type: "string",
    role: "level.color.rgb",
    def: ""
  }),
  notificationState("durationMs", {
    name: names(
      "Duration (0 = default)",
      "Dauer (0 = Standard)",
      "\u0414\u043B\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C (0 = \u043F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E)",
      "Dura\xE7\xE3o (0 = padr\xE3o)",
      "Duur (0 = standaard)",
      "Dur\xE9e (0 = par d\xE9faut)",
      "Durata (0 = predefinita)",
      "Duraci\xF3n (0 = predeterminada)",
      "Czas trwania (0 = domy\u015Blny)",
      "\u0422\u0440\u0438\u0432\u0430\u043B\u0456\u0441\u0442\u044C (0 = \u0437\u0430 \u0437\u0430\u043C\u043E\u0432\u0447\u0443\u0432\u0430\u043D\u043D\u044F\u043C)",
      "\u6301\u7EED\u65F6\u95F4\uFF080 = \u9ED8\u8BA4\uFF09"
    ),
    type: "number",
    role: "level.timer",
    unit: "ms",
    min: 0,
    def: 0
  }),
  notificationState("hold", {
    name: names(
      "Keep on screen until dismissed",
      "Anzeigen, bis sie gel\xF6scht wird",
      "\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u0434\u043E \u0443\u0434\u0430\u043B\u0435\u043D\u0438\u044F",
      "Manter no ecr\xE3 at\xE9 ser descartada",
      "Weergeven tot ze wordt verwijderd",
      "Afficher jusqu'\xE0 suppression",
      "Mostrare fino alla rimozione",
      "Mostrar hasta que se descarte",
      "Wy\u015Bwietlaj do usuni\u0119cia",
      "\u041F\u043E\u043A\u0430\u0437\u0443\u0432\u0430\u0442\u0438 \u0434\u043E \u0432\u0438\u0434\u0430\u043B\u0435\u043D\u043D\u044F",
      "\u4FDD\u6301\u663E\u793A\u76F4\u5230\u5173\u95ED"
    ),
    type: "boolean",
    role: "switch",
    def: false
  }),
  notificationState("wakeup", {
    name: names(
      "Show also when the display is off",
      "Auch bei ausgeschalteter Anzeige zeigen",
      "\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u0438 \u043F\u0440\u0438 \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u043D\u043E\u043C \u0434\u0438\u0441\u043F\u043B\u0435\u0435",
      "Mostrar tamb\xE9m com o ecr\xE3 desligado",
      "Ook tonen als het scherm uit is",
      "Afficher aussi quand l'\xE9cran est \xE9teint",
      "Mostrare anche a display spento",
      "Mostrar tambi\xE9n con la pantalla apagada",
      "Pokazuj tak\u017Ce przy wy\u0142\u0105czonym ekranie",
      "\u041F\u043E\u043A\u0430\u0437\u0443\u0432\u0430\u0442\u0438 \u0439 \u0437\u0430 \u0432\u0438\u043C\u043A\u043D\u0435\u043D\u043E\u0433\u043E \u0434\u0438\u0441\u043F\u043B\u0435\u044F",
      "\u663E\u793A\u5C4F\u5173\u95ED\u65F6\u4E5F\u663E\u793A"
    ),
    type: "boolean",
    role: "switch",
    def: false
  }),
  notificationState("sound", {
    name: names(
      "Sound (name of a stored sound)",
      "Ton (Name eines gespeicherten Tons)",
      "\u0417\u0432\u0443\u043A (\u0438\u043C\u044F \u0441\u043E\u0445\u0440\u0430\u043D\u0451\u043D\u043D\u043E\u0433\u043E \u0437\u0432\u0443\u043A\u0430)",
      "Som (nome de um som guardado)",
      "Geluid (naam van een opgeslagen geluid)",
      "Son (nom d'un son enregistr\xE9)",
      "Suono (nome di un suono salvato)",
      "Sonido (nombre de un sonido guardado)",
      "D\u017Awi\u0119k (nazwa zapisanego d\u017Awi\u0119ku)",
      "\u0417\u0432\u0443\u043A (\u043D\u0430\u0437\u0432\u0430 \u0437\u0431\u0435\u0440\u0435\u0436\u0435\u043D\u043E\u0433\u043E \u0437\u0432\u0443\u043A\u0443)",
      "\u58F0\u97F3\uFF08\u5DF2\u5B58\u50A8\u58F0\u97F3\u7684\u540D\u79F0\uFF09"
    ),
    type: "string",
    role: "text",
    def: ""
  }),
  notificationState("json", {
    name: names(
      "Notification as JSON (all options) - shows it on all devices",
      "Benachrichtigung als JSON (alle Optionen) - zeigt sie auf allen Uhren",
      "\u0423\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u0435 \u0432 \u0444\u043E\u0440\u043C\u0430\u0442\u0435 JSON (\u0432\u0441\u0435 \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B) - \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0435\u0442 \u0435\u0433\u043E \u043D\u0430 \u0432\u0441\u0435\u0445 \u0443\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430\u0445",
      "Notifica\xE7\xE3o em JSON (todas as op\xE7\xF5es) - mostra-a em todos os dispositivos",
      "Melding als JSON (alle opties) - toont deze op alle apparaten",
      "Notification en JSON (toutes les options) - affich\xE9e sur tous les appareils",
      "Notifica come JSON (tutte le opzioni) - mostrata su tutti i dispositivi",
      "Notificaci\xF3n como JSON (todas las opciones) - se muestra en todos los dispositivos",
      "Powiadomienie jako JSON (wszystkie opcje) - pokazuje je na wszystkich urz\u0105dzeniach",
      "\u0421\u043F\u043E\u0432\u0456\u0449\u0435\u043D\u043D\u044F \u044F\u043A JSON (\u0443\u0441\u0456 \u043F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u0438) - \u043F\u043E\u043A\u0430\u0437\u0443\u0454 \u0439\u043E\u0433\u043E \u043D\u0430 \u0432\u0441\u0456\u0445 \u043F\u0440\u0438\u0441\u0442\u0440\u043E\u044F\u0445",
      "JSON \u683C\u5F0F\u7684\u901A\u77E5\uFF08\u6240\u6709\u9009\u9879\uFF09- \u5728\u6240\u6709\u8BBE\u5907\u4E0A\u663E\u793A"
    ),
    type: "string",
    role: "json",
    def: ""
  })
];
function mirroredObjects(template = import_device_objects.DEVICE_OBJECTS) {
  const states = template.filter(
    (o) => o.type === "state" && o.common.write === true && !NOT_MIRRORED.some((re) => re.test(o._id))
  );
  const parents = /* @__PURE__ */ new Set();
  for (const state of states) {
    const parts = state._id.split(".");
    for (let i = 1; i < parts.length; i++) {
      parents.add(parts.slice(0, i).join("."));
    }
  }
  return template.filter((o) => o.type === "state" ? states.includes(o) : parents.has(o._id));
}
function allDeviceObjects() {
  const objects = mirroredObjects();
  if (!objects.some((o) => o._id === "notification")) {
    objects.push({ _id: "notification", type: "channel", common: { name: "Notification" }, native: {} });
  }
  return [...objects, ...ALL_NOTIFICATION_OBJECTS];
}
function buildAllNotification(text, options) {
  const notification = { text };
  if (typeof options.icon === "string" && options.icon.trim()) {
    notification.icon = options.icon.trim();
  }
  if (typeof options.textColor === "string" && options.textColor.trim()) {
    notification.textColor = options.textColor.trim();
  }
  const durationMs = Number(options.durationMs);
  if (Number.isFinite(durationMs) && durationMs > 0) {
    notification.durationMs = Math.round(durationMs);
  }
  if (options.hold === true) {
    notification.hold = true;
  }
  if (options.wakeup === true) {
    notification.wakeup = true;
  }
  if (typeof options.sound === "string" && options.sound.trim()) {
    notification.sound = options.sound.trim();
  }
  return notification;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  ALL_FOLDER,
  ALL_NOTIFICATION_OBJECTS,
  ALL_NOTIFICATION_OPTIONS,
  allDeviceObjects,
  buildAllNotification,
  mirroredObjects
});
//# sourceMappingURL=all-devices.js.map
