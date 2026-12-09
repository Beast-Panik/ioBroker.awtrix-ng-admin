# Older changes

Changelog of [ioBroker.awtrix-ng](https://github.com/klein0r/ioBroker.awtrix-ng) by @klein0r (the base of awtrix-ng-base 0.1.0).

## 0.7.0 (2026-12-02)

* (@klein0r) Added the message "help": a description of all messages and states for AI agents (e.g. pi-agent) and script authors, and common.supportedMessages.help
* (@klein0r) Updated recommended Awtrix NG firmware version to 1.3.0

## 0.6.0 (2026-11-26)

* (@Voodoo2man) Added states to check for and install Awtrix NG firmware updates.
* (@klein0r) Added state `display.overlay` to set a global weather overlay for all apps
* (@klein0r) Updated recommended Awtrix NG firmware version to 1.2.3

## 0.5.0 (2026-10-12)

* (@klein0r) Icons of custom and history apps can be selected from the icons of the device in the instance configuration
* (@klein0r) Added volume settings (`settings.audio.volume`, `.alertVolume`, `.appVolume`, `.radioVolume`)
* (@klein0r) Custom apps: thresholds "less than" and "greater than" may now have the same value

## 0.4.0 (2026-10-08)

* (@klein0r) `apps.<name>.enabled` switches just this app on or off (firmware 1.1.3)
* (@klein0r) Updated recommended Awtrix NG firmware version to 1.2.2
* (@klein0r) Added state `device.usbPower` (device is connected to USB power, e.g. TC002)
* (@klein0r) **Breaking change:** `sendTo` uses the sound format of firmware 1.2.0: `audio` takes `file` (instead of `sound`, `mp3`, `melody`, ...), notifications take `sound` as name or sound object (`soundRtttl` / `soundLoop` were removed), `textCenter` was replaced by `textAlign`
* (@klein0r) **Breaking change:** Renamed settings states to the names of the device settings (e.g. `settings.brightness.value` -> `settings.brightness.brightness`, `settings.apps.transitionSpeed` -> `settings.apps.transitionDurationMs`) - old objects are deleted automatically
* (@klein0r) Sleep mode (`device.sleep`) is blocked on devices without timed sleep (e.g. TC002 would not wake up again)
* (@klein0r) Scroll speed setting (`settings.text.scroll.speed`) allows up to 500 % now

## 0.3.0 (2026-09-30)

* (@klein0r) Added playback of MP3 files (`audio.mp3.*`) for devices which support it (e.g. TC002)
* (@klein0r) Added playback of melodies (`audio.melody.*`)
* (@klein0r) Screen content (`display.content`) is a much smaller SVG now (about 95 % less data) and just written when it has changed

## 0.2.0 (2026-09-30)

* (@klein0r) Port of the device is configurable now (default: 80)
* (@klein0r) Apps are transferred again when a reboot of the device has been detected
* (@klein0r) App order (enabled / slot) is transferred to the device on connect
* (@klein0r) Custom apps are transferred even if disabled (visibility is controlled by the device)
* (@klein0r) Fixed custom apps with invalid object ID being transferred as background-only apps
* (@klein0r) History apps keep refreshing after errors and retry if the history instance was unavailable
* (@klein0r) Custom and expert apps get a lifetime if "Delete apps when instance is stopped" is enabled (removed from device if the adapter is not running anymore)
* (@klein0r) App names may contain digits, `_` and `-` now
* (@klein0r) Added states `apps.<name>.present` and `apps.<name>.lastError`
* (@klein0r) Failed steps when transferring data to the device (settings, apps, indicators, ...) are retried with the next refresh
* (@klein0r) Apps which have been removed from the device (e.g. scripts) are cleaned up properly
* (@klein0r) Apps are removed in parallel when the instance is stopped (and not at all if the device is not reachable)
* (@klein0r) Changing `apps.<name>.slot` moves the app to the new position (other apps are shifted) - order and enabled state are managed by ioBroker
* (@klein0r) Added internet radio (`audio.radio.*`) for devices which support it (e.g. TC002)
* (@klein0r) Fixed display duration of custom and history apps (setting was ignored)
* (@klein0r) Scroll speed of custom apps is a percentage of the default speed now (up to 500 %) and does not force scrolling of short texts anymore
* (@klein0r) Improved instance configuration (dependencies between fields, validation, labels and help texts)
* (@klein0r) Migrated all HTTP requests to the new library [awtrix-ng-api](https://www.npmjs.com/package/awtrix-ng-api)
* (@klein0r) Fixed screen content download (`display.content`)
* (@klein0r) Added additional meta information (soc and board type)
* (@klein0r) Recommended Awtrix NG version is now 1.1.2
* (ioBroker-Bot) Adapter requires admin >= 7.8.23 now.

## 0.1.0 (2026-08-11)

* (@klein0r) Used new audio API endpoint for all types of sounds (file, mp3, rtttl)
* (@klein0r) Recommended Awtrix NG version is now 1.1.0

## 0.0.10 (2026-08-07)

* (@klein0r) Updated documentation
* (@klein0r) Recommended Awtrix NG version is now 1.0.15
* (@klein0r) Automatically cast icon value to string in notifications

## 0.0.9 (2026-08-06)

* (@klein0r) Removed option to automatically delete other apps
* (@klein0r) Updated logo

## 0.0.8 (2026-08-06)

* (@klein0r) Added more settings
* (@klein0r) Fixed Blockly code generation

## 0.0.7 (2026-08-05)

* (@klein0r) Removed device update state and notification
* (@klein0r) Fixed rtttl endpoint
* (@klein0r) Improved error handling

## 0.0.6 (2026-08-04)

* (@klein0r) Renamed visible to enabled
* (@klein0r) Added slot positions

## 0.0.4 (2026-07-30)

* (@klein0r) Added weather overlays to expert apps
* (@klein0r) Fixed state object role definitions

## 0.0.3 (2026-07-29)

* (@klein0r) Updated settings workflow and keys for Awtrix NG

## 0.0.2 (2026-07-29)

* (@klein0r) Updated API and settings for new Awtrix NG firmware
