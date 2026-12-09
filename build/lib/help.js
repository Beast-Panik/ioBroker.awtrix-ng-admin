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
var help_exports = {};
__export(help_exports, {
  COMMANDS: () => COMMANDS,
  HELP: () => HELP
});
module.exports = __toCommonJS(help_exports);
const COMMANDS = [
  { command: "help", write: false },
  { command: "notification", write: true },
  { command: "audio", write: true },
  { command: "getDevices", write: false },
  { command: "getBackgroundEffects", write: false },
  { command: "getIcons", write: false },
  { command: "getDisplays", write: false },
  { command: "getIconImage", write: false },
  { command: "getAppValues", write: false },
  { command: "previewLayout", write: true },
  { command: "discover", write: false },
  { command: "findDevices", write: false },
  { command: "adoptDevices", write: false }
];
const HELP = `ioBroker.awtrix-ng-admin: controls Awtrix NG pixel clocks (e.g. Ulanzi TC001 with 32 x 8 pixels, TC002 with 52 x 16) over HTTP.
One instance controls all devices of the instance configuration; each device has a name and its own folder of states
(awtrix-ng-admin.0.<device>.*), created when the device was reached for the first time. A clock shows apps in turn. An agent can show a one-time notification with text, icon
and sound, play sounds (stored files, melodies, radio), and switch the display, its brightness, the mood light and
the three indicator LEDs by states.

Commands (sendTo awtrix-ng-admin.0). notification and audio take an optional parameter device: a name, comma
separated names or a list of names (getDevices). Without device the message goes to all enabled devices. Answer
{error, data, results}: error is null if all devices succeeded, else "<device>: <error>; ..." (e.g. "API is not
connected (device offline ?)" while a device is not reachable, or "Unknown device: x" - then nothing is sent);
results is {<device>: {error, data}} (data = the answer of the device); data is set if exactly one device was
addressed.
- notification {device, text, ...options}: shows the text once, then the apps go on. Every option is passed to the
  firmware (POST /api/v1/notifications, see https://blueforcer.github.io/awtrix-ng/reference/payload/), the main
  ones: text, icon (icon ID or name of an icon file on the device, see getIcons), textColor ("#RRGGBB"), durationMs
  (ms), repeat (how often the text scrolls), hold (true: stays until dismissed with the middle button or the state
  <device>.notification.dismiss), stack (false: replaces the current notification at once; default true: queued),
  wakeup (true: shown even while the display is off), sound (like the message of audio, without station), effect (a
  name of getBackgroundEffects), progress (0-100), name (identifier). Options with null are left out, repeat and
  durationMs <= 0 too.
  With app (name of a custom, history or expert app with a layout of the layout editor) the notification shows the
  layout of that app with its current values instead of text: then just name, hold, stack, wakeup, sound, durationMs
  and repeat are used. A device on which the app is not shown answers an error.
- audio: plays a sound in the group alert on all enabled devices: a stored name (string, without extension: an MP3
  file, else a melody), an object with exactly one source: {file}, {rtttl: "beep:d=4,o=5,b=120:c,e,g"}, {song},
  {speech}, {track} or {station} (internet radio: station name, index or stream URL), optionally loop (true), or a
  list of 1-4 alternatives (the device plays the first one it can). For a selection of devices: {device, file: ...}
  or {device, sound: <name, object or list>}. Which sources work depends on the device.
- getDevices {}: the names of the configured devices [{value, label}].
- getBackgroundEffects {device}: the names of the effects [{value, label}], made for the settings.
- getIcons {device}: the icons stored on the connected devices [{value, label}].
- getDisplays {}: used by the layout editor - {displays: [{name, enabled, connected, model, width, height, layouts
  (true: region layouts, e.g. TC002), fonts, uppercase (global setting of the device)}], sizes: ["32x8", "52x16", ...]}
  (width / height / layouts / uppercase null until the device was reached).
- getIconImage {icon, device}: used by the layout editor - {data: data URL of the icon file} or {error}.
- getAppValues {app}: used by the layout editor - current values of the layout source "app" of a custom, history or
  expert app: {device, values: {text, color, icon, value, unit, chart}} of the first device that shows it, or {error}.
- previewLayout {device, layout, app, variant}: used by the layout editor - shows the layout (app: values of the
  source "app" and inputs of that app; variant: e.g. "32x8", default the one the device would choose) about one
  second as held notification on the device and answers {width, height, pixels (0xRRGGBB row by row), variant,
  offset, warnings, payload} or {error}.
- discover {timeoutMs}: searches Awtrix NG devices in the local network (mDNS service _awtrixng._tcp and UDP
  broadcast FIND_AWTRIXNG) and checks each one over HTTP. Answers {error: null, devices: [{id (uid / MAC), name,
  host, port, version, boardType, reachable, authRequired, sources}]}. Takes timeoutMs (default 3000, 1000-10000)
  plus up to 2 s and works without a configured or reachable device. With format "select": a list [{value, label,
  description}].
- findDevices {devices}: used by the instance settings - searches the network and answers {native: {devices, _found},
  result, args}: the given device table with model / firmware and a changed address or uid of the known devices filled
  in, and the devices which are not in the table as list _found (rows {adopt, name, host, port, deviceId, model,
  firmware}, suggested name); args name the devices with model and firmware, e.g. "kitchen (TC002, 1.3.0)".
- adoptDevices {devices, found}: used by the instance settings - moves the rows of found with adopt true to the device
  table and answers {native: {devices, _found}, result, args}, or {error: "invalidDeviceNames", args} if a name is
  invalid or used twice. Both commands do not change the configuration (the admin takes the answer into the form).
An unknown command answers {error: "Unknown command ..."}, a message of the wrong type {error: "Invalid message ..."}.

States below awtrix-ng-admin.0.<device>, written with ack false:
- notification.dismiss (true): removes a notification that is held.
- notification.app (name of an app with layout): shows the layout of that app once as notification.
- display.power (true / false), display.overlay (none, drizzle, frost, rain, snow, storm, thunder).
- settings.brightness.brightness (0-255), settings.brightness.autoBrightness (true / false),
  settings.audio.volume / radioVolume / appVolume / alertVolume (0-100). Other settings.* map device settings.
- display.moodlight.active, brightness, color ("#RRGGBB"): the whole matrix as a light.
- indicator.1.* to indicator.3.*: active, color ("#RRGGBB"), blink or fade (interval in ms): the indicator LEDs.
- apps.next, apps.prev (true); apps.<name>.activate (true): shows that app now; apps.<name>.enabled (false hides
  it), apps.<name>.slot (position in the loop, 0 = first).
- audio.radio.<station>.playing, audio.mp3.<file>.playing (true / false), audio.melody.<melody>.play (true),
  audio.radio.stop, audio.mp3.stop, audio.melody.stop (true): only if the device supports it.
- device.reboot (true), device.firmware.checkUpdate / install (true), device.sleep (seconds): only on the user's
  request.
- read-only: info.connection, meta.model (e.g. TC002), meta.version (firmware), sensor.temp, sensor.humidity, sensor.lux, display.brightness, device.battery,
  device.firmware.available, device.firmware.latestVersion, display.content (screen as SVG, if enabled).
Below the instance: info.connection (true if at least one device is connected) and apps.<expert app>.* (text, icon,
textColor, backgroundColor, durationMs, overlay, scrollSpeed, progress.*, baseObject): the inputs of an expert app,
shown on all devices the app is assigned to; apps.<expert app>.layout.<element> are the inputs of the layout elements
with the source "input" (text: text, icon: icon name, progress: number, chart: JSON list of numbers).
Below the instance, folder all (write with ack false, goes to all enabled devices with a folder): all.<id> for every writable state
of a device except device.firmware.* (e.g. all.display.power, all.settings.brightness.brightness, all.indicator.1.*,
all.notification.dismiss) - the value is written to <device>.<id> of each enabled device; all.notification.text (text:
notification on all enabled devices with the options all.notification.icon / textColor / durationMs / hold / wakeup /
sound); all.notification.json (notification as JSON object, optional "device" like the message notification);
all.notification.app (name of an app with layout: its layout as notification with the options durationMs / hold /
wakeup / sound).

How to talk to the user:
- Each device has a name (getDevices). If there are several and the user names none, ask which one or whether all
  of them are meant; do not guess.
- Show notifications and play sounds only on the user's request; sounds at night (about 22:00 to 07:00) and a high
  volume only when the user asks for it explicitly. Use hold only when the text has to stay.
- Keep texts short: longer texts scroll.
- device.reboot, device.firmware.install, device.sleep and the settings change the device: only on the user's
  request.`;
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  COMMANDS,
  HELP
});
//# sourceMappingURL=help.js.map
