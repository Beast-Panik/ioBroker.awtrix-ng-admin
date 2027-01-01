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
var clock_exports = {};
__export(clock_exports, {
  CLOCK_COLORS: () => CLOCK_COLORS,
  CLOCK_KINDS: () => CLOCK_KINDS,
  canDraw: () => canDraw,
  clockCommands: () => clockCommands,
  clockText: () => clockText,
  drawnWidth: () => drawnWidth,
  normalizeClockOptions: () => normalizeClockOptions,
  partCommands: () => partCommands,
  partsWidth: () => partsWidth,
  timeParts: () => timeParts
});
module.exports = __toCommonJS(clock_exports);
var import_fonts = require("./fonts");
var import_glyphs = require("./glyphs");
const CLOCK_KINDS = {
  time: ["seconds", "binary"],
  date: ["sheet", "month"],
  weekday: ["week"]
};
const CLOCK_COLORS = {
  seconds: ["#4DA6FF", "#202830"],
  binary: ["#FF5030", "#45D483", "#4DA6FF"],
  sheet: ["#FF0000", "#000000", "#FFFFFF"],
  month: ["#8090A0", "#FF5030", "#FFFFFF"],
  week: ["#FFFFFF", "#404850", "#704038"]
};
const COLOR = /^#[0-9A-Fa-f]{6}$/;
const SEPARATORS = { dot: ".", slash: "/", dash: "-" };
const two = (n) => String(n).padStart(2, "0");
function normalizeClockOptions(raw) {
  const result = {};
  for (const key of ["seconds", "hour12", "ampm", "blink", "fade", "monthNames", "withWeekday", "shortName"]) {
    if (raw[key] === true) {
      result[key] = true;
    }
  }
  if (!result.blink) {
    delete result.fade;
  }
  if (raw.leadingZero === false) {
    result.leadingZero = false;
  }
  const allowed = {
    secondsSize: ["same", "bottom", "top"],
    dateOrder: ["dmy", "mdy", "ymd"],
    dateSeparator: ["dot", "slash", "dash"],
    dateYear: ["none", "two", "four"],
    weekStart: ["monday", "sunday"],
    sheetHead: ["month", "weekday"]
  };
  for (const [key, values] of Object.entries(allowed)) {
    if (values.includes(raw[key])) {
      result[key] = raw[key];
    }
  }
  for (const key of ["color2", "color3"]) {
    if (typeof raw[key] === "string" && COLOR.test(raw[key])) {
      result[key] = raw[key].toUpperCase();
    }
  }
  return result;
}
function shortName(now, lang, options) {
  return now.toLocaleDateString(lang || "en", options).replace(/\.$/, "");
}
function timeParts(now, options = {}, smallSeconds = false) {
  const hour = options.hour12 ? now.getHours() % 12 || 12 : now.getHours();
  const colon = options.blink && options.fade ? { text: ":", color: options.color2, pulse: true } : { text: ":", color: options.blink && now.getSeconds() % 2 ? null : options.color2 };
  const parts = [
    { text: options.leadingZero === false ? String(hour) : two(hour) },
    colon,
    { text: two(now.getMinutes()) }
  ];
  if (options.seconds) {
    const seconds = { text: two(now.getSeconds()), color: options.color3 };
    if (smallSeconds) {
      parts.push({ ...seconds, small: options.secondsSize === "top" ? "top" : "bottom" });
    } else {
      parts.push(colon, seconds);
    }
  }
  if (options.hour12 && options.ampm) {
    parts.push({ text: now.getHours() < 12 ? " AM" : " PM" });
  }
  return parts;
}
function dateText(now, lang, options) {
  var _a, _b, _c;
  const order = (_a = options.dateOrder) != null ? _a : lang === "en" ? "mdy" : "dmy";
  const separator = SEPARATORS[(_b = options.dateSeparator) != null ? _b : lang === "en" ? "slash" : "dot"];
  const yearMode = (_c = options.dateYear) != null ? _c : "none";
  const year = yearMode === "none" ? "" : yearMode === "two" ? two(now.getFullYear() % 100) : String(now.getFullYear());
  const day = two(now.getDate());
  let text;
  if (options.monthNames) {
    const month2 = shortName(now, lang, { month: "short" });
    const dayText = `${now.getDate()}${order === "dmy" && ["de", "pl"].includes(lang) ? "." : ""}`;
    const parts = { dmy: [dayText, month2, year], mdy: [month2, dayText, year], ymd: [year, month2, dayText] }[order];
    text = parts.filter(Boolean).join(" ");
  } else {
    const month2 = two(now.getMonth() + 1);
    const parts = { dmy: [day, month2, year], mdy: [month2, day, year], ymd: [year, month2, day] }[order];
    text = parts.filter(Boolean).join(separator);
    if (!year && separator === "." && order === "dmy") {
      text += ".";
    }
  }
  return options.withWeekday ? `${shortName(now, lang, { weekday: "short" })} ${text}` : text;
}
function clockText(source, now, lang, options = {}) {
  if (source === "time") {
    return timeParts(now, options).map((part) => part.text).join("");
  }
  if (source === "date") {
    return dateText(now, lang, options);
  }
  return options.shortName ? shortName(now, lang, { weekday: "short" }) : now.toLocaleDateString(lang || "en", { weekday: "long" });
}
function advance(char, font, scale, tight) {
  var _a;
  const metrics = (0, import_fonts.fontMetrics)(font);
  return ((_a = metrics.widths[char]) != null ? _a : metrics.defaultWidth) * scale - (tight ? 1 : 0);
}
function drawnWidth(text, font = "small", scale = 1, tight = false) {
  const sum = [...text].reduce((width, char) => width + advance(char, font, scale, tight), 0);
  return Math.max(sum - (tight ? 1 : scale), 0);
}
function styleOf(part, main) {
  return part.small ? { font: "small", scale: 1, tight: false } : main;
}
function partsWidth(parts, main) {
  let x = 0;
  let end = 0;
  for (const part of parts) {
    const { font, scale, tight } = styleOf(part, main);
    for (const char of part.text) {
      end = x + advance(char, font, scale, false) - scale;
      x += advance(char, font, scale, tight);
    }
  }
  return Math.max(end, 0);
}
function canDraw(text, font) {
  return [...text].every((char) => char === " " || !!(0, import_glyphs.glyphRows)(font, char));
}
function rect(x, y, w, h, color, area) {
  const left = Math.max(x, 0);
  const top = Math.max(y, 0);
  const right = Math.min(x + w, area[2]);
  const bottom = Math.min(y + h, area[3]);
  return right > left && bottom > top ? ["rectFill", left, top, right - left, bottom - top, color] : void 0;
}
function partCommands(box, parts, options) {
  var _a, _b, _c;
  const main = { font: (_a = options.font) != null ? _a : "small", scale: (_b = options.scale) != null ? _b : 1, tight: !!options.tight };
  const height = (0, import_fonts.fontMetrics)(main.font).capHeight * main.scale;
  const commands = [];
  let { x } = options;
  for (const part of parts) {
    const { font, scale, tight } = styleOf(part, main);
    const { above, capHeight } = (0, import_fonts.fontMetrics)(font);
    const top = options.top + (part.small === "bottom" ? height - capHeight : 0);
    for (const char of part.text) {
      const rows = part.color === null ? [] : (_c = (0, import_glyphs.glyphRows)(font, char)) != null ? _c : [];
      rows.forEach((bits, row) => {
        var _a2;
        for (let column = 0; bits >> column; column++) {
          let length = 0;
          while (bits >> column + length & 1) {
            length++;
          }
          if (length) {
            const command = rect(
              x + column * scale,
              top + (row + above - 1) * scale,
              length * scale,
              scale,
              (_a2 = part.color) != null ? _a2 : options.color,
              box
            );
            if (command) {
              commands.push(command);
            }
            column += length;
          }
        }
      });
      x += advance(char, font, scale, tight);
    }
  }
  return commands;
}
function start(align, width, used) {
  return align === "start" ? 0 : align === "end" ? width - used : Math.floor((width - used) / 2);
}
function weekColumn(day, monday) {
  return monday ? (day + 6) % 7 : day;
}
function sheet(box, align, now, lang, o, colors) {
  const [, , w, h] = box;
  const large = h >= 16 && w >= 17;
  const withText = h >= 11 && w >= 13;
  const width = large ? 17 : withText ? 13 : 9;
  const head = withText ? 6 : h >= 8 ? 2 : 0;
  const x = start(align, w, width);
  const commands = [["rectFill", x, 0, width, h, colors[2]]];
  if (head) {
    commands.push(["rectFill", x, 0, width, head, colors[0]]);
  }
  if (withText) {
    const name = shortName(now, lang, o.sheetHead === "weekday" ? { weekday: "short" } : { month: "short" });
    let text = name.toLocaleUpperCase(lang || "en");
    while (text && drawnWidth(text) > width - 2) {
      text = text.slice(0, -1);
    }
    commands.push(
      ...partCommands(box, [{ text }], {
        x: x + Math.floor((width - drawnWidth(text)) / 2),
        top: 0,
        color: colors[2]
      })
    );
  }
  const day = String(now.getDate());
  const scale = large ? 2 : 1;
  commands.push(
    ...partCommands(box, [{ text: day }], {
      x: x + Math.floor((width - drawnWidth(day, "small", scale)) / 2),
      top: head + Math.floor((h - head - 5 * scale) / 2),
      color: colors[1],
      scale
    })
  );
  return commands;
}
function month(box, align, now, monday, colors) {
  const [, , w, h] = box;
  const gap = w >= 13 ? 1 : 0;
  const cell = Math.min(Math.floor((w - 6 * gap) / 7), 3);
  const first = weekColumn(new Date(now.getFullYear(), now.getMonth(), 1).getDay(), monday);
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const rows = Math.ceil((first + days) / 7);
  const rowGap = h >= rows * 2 - 1 ? 1 : 0;
  const rowHeight = Math.min(Math.max(Math.floor((h - (rows - 1) * rowGap) / rows), 1), 2);
  const x = start(align, w, 7 * cell + 6 * gap);
  const y = Math.floor((h - rows * rowHeight - (rows - 1) * rowGap) / 2);
  const commands = [];
  for (let day = 1; day <= days; day++) {
    const index = first + day - 1;
    const column = index % 7;
    const weekend = monday ? column >= 5 : column === 0 || column === 6;
    commands.push([
      "rectFill",
      x + column * (cell + gap),
      y + Math.floor(index / 7) * (rowHeight + rowGap),
      cell,
      rowHeight,
      day === now.getDate() ? colors[2] : weekend ? colors[1] : colors[0]
    ]);
  }
  return commands;
}
function week(box, align, now, monday, colors) {
  const [, , w, h] = box;
  const gap = w >= 13 ? 1 : 0;
  const cell = Math.floor((w - 6 * gap) / 7);
  const x = start(align, w, 7 * cell + 6 * gap);
  const today = weekColumn(now.getDay(), monday);
  return Array.from({ length: 7 }, (_, column) => {
    const weekend = monday ? column >= 5 : column === 0 || column === 6;
    const color = column === today ? colors[0] : weekend ? colors[2] : colors[1];
    return ["rectFill", x + column * (cell + gap), 0, cell, h, color];
  });
}
function binary(box, align, now, withSeconds, colors) {
  const [, , w, h] = box;
  const values = [now.getHours(), now.getMinutes(), ...withSeconds ? [now.getSeconds()] : []];
  const gap = w >= 11 ? 1 : 0;
  const rowGap = h >= values.length * 2 - 1 ? 1 : 0;
  const height = Math.floor((h - (values.length - 1) * rowGap) / values.length);
  const cell = Math.min(Math.floor((w - 5 * gap) / 6), height * 2);
  const x = start(align, w, 6 * cell + 5 * gap);
  const y = Math.floor((h - values.length * height - (values.length - 1) * rowGap) / 2);
  return values.flatMap(
    (value, row) => Array.from(
      { length: 6 },
      (_, bit) => [
        "rectFill",
        x + bit * (cell + gap),
        y + row * (height + rowGap),
        cell,
        height,
        value >> 5 - bit & 1 ? colors[row] : "#202020"
      ]
    )
  );
}
function minimum(kind, withSeconds) {
  switch (kind) {
    case "sheet":
      return [9, 5];
    case "month":
      return [7, 6];
    case "week":
      return [7, 1];
    case "binary":
      return [6, withSeconds ? 3 : 2];
    default:
      return [2, 1];
  }
}
function clockCommands(kind, box, align, clock, options) {
  var _a;
  const [, , w, h] = box;
  const [minWidth, minHeight] = minimum(kind, !!options.seconds);
  if (w < minWidth || h < minHeight) {
    return void 0;
  }
  const defaults = CLOCK_COLORS[kind];
  const colors = [options.color, options.color2, options.color3].map((color, i) => {
    var _a2;
    return (_a2 = color != null ? color : defaults[i]) != null ? _a2 : "#FFFFFF";
  });
  const monday = ((_a = options.weekStart) != null ? _a : clock.lang === "en" ? "sunday" : "monday") === "monday";
  switch (kind) {
    case "sheet":
      return sheet(box, align, clock.now, clock.lang, options, colors);
    case "month":
      return month(box, align, clock.now, monday, colors);
    case "week":
      return week(box, align, clock.now, monday, colors);
    case "binary":
      return binary(box, align, clock.now, !!options.seconds, colors);
    default: {
      const filled = Math.round(w * clock.now.getSeconds() / 59);
      const commands = [["rectFill", 0, 0, w, h, colors[1]]];
      if (filled) {
        commands.push(["rectFill", 0, 0, filled, h, colors[0]]);
      }
      return commands;
    }
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  CLOCK_COLORS,
  CLOCK_KINDS,
  canDraw,
  clockCommands,
  clockText,
  drawnWidth,
  normalizeClockOptions,
  partCommands,
  partsWidth,
  timeParts
});
//# sourceMappingURL=clock.js.map
