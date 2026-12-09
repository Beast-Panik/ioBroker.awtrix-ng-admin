![Logo](admin/awtrix-ng-admin.png)

# ioBroker.awtrix-ng-admin

![GitHub](https://img.shields.io/github/license/Beast-Panik/ioBroker.awtrix-ng-admin?style=flat-square)
![GitHub repo size](https://img.shields.io/github/repo-size/Beast-Panik/ioBroker.awtrix-ng-admin?logo=github&style=flat-square)
![GitHub commit activity](https://img.shields.io/github/commit-activity/m/Beast-Panik/ioBroker.awtrix-ng-admin?logo=github&style=flat-square)
![GitHub last commit](https://img.shields.io/github/last-commit/Beast-Panik/ioBroker.awtrix-ng-admin?logo=github&style=flat-square)
![GitHub issues](https://img.shields.io/github/issues/Beast-Panik/ioBroker.awtrix-ng-admin?logo=github&style=flat-square)

Control several [Awtrix NG](https://github.com/Blueforcer/awtrix-ng) devices (e.g. Ulanzi TC001, TC002) with one instance via HTTP.

Independent further development of [ioBroker.awtrix-ng](https://github.com/klein0r/ioBroker.awtrix-ng) by Matthias Kleine - not compatible with its objects and configuration.

## Documentation

[🇺🇸 Documentation](./docs/en/README.md)

[🇩🇪 Dokumentation](./docs/de/README.md)

## Changelog
<!--
    Placeholder for the next version (at the beginning of the line):
    ### **WORK IN PROGRESS**
-->
### **WORK IN PROGRESS**

* (@Beast-Panik) **Breaking change:** renamed from awtrix-ng-base to awtrix-ng-admin (package `iobroker.awtrix-ng-admin`, states `awtrix-ng-admin.<instance>.*`, repository `Beast-Panik/ioBroker.awtrix-ng-admin`) - an installation of awtrix-ng-base is not taken over: install awtrix-ng-admin, set up the devices again and change scripts from `awtrix-ng-base.0` to `awtrix-ng-admin.0`
* (@Beast-Panik) Own logo (a clock of LED dots) instead of the logo of the original adapter
* (@Beast-Panik) Fixed: status, model and firmware of a newly adopted device stayed empty in the table "Saved devices" after saving until the page was reloaded (the columns are now the web component `awtrix-device-state`)
* (@Beast-Panik) Layout editor: custom, history and expert apps can get their own layout with several texts, icons, progress bars, charts, rectangles and lines - drawn in a WYSIWYG editor in the instance configuration (pixel fonts of the clocks, current values, "Show on clock" with the real pixels of the display); one layout per display size (TC001 32x8, TC002 52x16), a missing size shows the next smaller layout centered. On the TC002 the elements become regions of the clock, on the TC001 the adapter draws them. Values come from fixed values, states, history adapters, the app itself or (expert apps) input states `apps.<app>.layout.<element>`. Needs Admin 8.3.10 or later
* (@Beast-Panik) Notifications can show the layout of an app: parameter `app` of the message `notification`, field "App layout" of the Blockly block, states `all.notification.app` and `<device>.notification.app`
* (@Beast-Panik) New messages `getDisplays`, `getIconImage`, `getAppValues` and `previewLayout` (used by the layout editor)
* (@Beast-Panik) Documentation of the history apps (requirements, settings, modes, refresh)
* (@Beast-Panik) New folder `all`: writes there go to all enabled devices - a mirror of the writable states of a device (except the firmware) and `all.notification.text` / `all.notification.json` for a notification on all devices; `all` is reserved as device name
* (@Beast-Panik) Each device can have its own username and password (columns of the device table, the password is stored encrypted); empty = credentials of the tab Options
* (@Beast-Panik) The table "Saved devices" shows status (online / offline), model and firmware of each device live from the device (new state `<device>.meta.model`, e.g. TC002); the search shows model and firmware of found devices and names them in its message, e.g. "kitchen (TC002, 1.3.0)"
* (@Beast-Panik) Tab "Devices": the search ("Search devices in the network") lists new devices separately under "Found devices" (not saved) - checked ones are moved to the table "Saved devices" with "Adopt selected devices"; saved devices just get their current address, model and firmware. Messages `findDevices` and `adoptDevices` replace `addDiscoveredDevices`
* (@Beast-Panik) Each device has a button to open its web interface
* (@Beast-Panik) The tables of the tab "Devices" and the app lists of the tabs "Apps" and "Expert options" fit into the design of the admin (no grey background, separator lines instead of boxes)
* (@Beast-Panik) The folder of a device is created when the device was reached for the first time - devices which have never answered do not appear in the object tree anymore (such folders of older versions are deleted on start); `all.*` goes to enabled devices with a folder

### 0.1.0 (2026-12-09)

* (@Beast-Panik) First version of awtrix-ng-base, based on ioBroker.awtrix-ng 0.7.0 by @klein0r
* (@Beast-Panik) **Breaking change:** one instance controls several devices: table "Devices" in the instance configuration, states below `<device>.*`, `info.connection` of the instance is true if at least one device is connected
* (@Beast-Panik) Custom, history and expert apps are configured once and assigned to devices (column "Devices", empty = all); the inputs of expert apps are shared (`apps.<name>.*` below the instance)
* (@Beast-Panik) `notification` and `audio` take an optional parameter `device` (name or list) and answer `{error, data, results}`; Blockly blocks got a field "Device"
* (@Beast-Panik) Devices are found in the network (mDNS `_awtrixng._tcp` and UDP broadcast): button "Add devices found in the network", new messages `discover`, `addDiscoveredDevices` and `getDevices`
* (@Beast-Panik) The instance checks the device ID of each device and finds it again after its IP address has changed
* (@Beast-Panik) New apps take the enabled state of the device (apps switched off on the device were switched on at the first start)
* (@Beast-Panik) Removed the option to use the app settings of another instance (replaced by the device selection of each app)
* (@Beast-Panik) Removed shop, affiliate and advertising links from the instance configuration and the documentation

[Older changelogs can be found there](CHANGELOG_OLD.md)

## License

MIT License

Copyright (c) 2026 Matthias Kleine <info@haus-automatisierung.com>
Copyright (c) 2026 Beast-Panik

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
