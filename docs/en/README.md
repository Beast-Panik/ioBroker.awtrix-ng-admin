![Logo](../../admin/awtrix-ng-admin.png)

# ioBroker.awtrix-ng-admin

## Requirements

- nodejs 22 (or later)
- js-controller 6.0.11 (or later)
- Admin Adapter 8.3.10 (or later)
- _Awtrix NG_ device with firmware _1.3.0_ (or later) - e.g. Ulanzi TC001, Ulanzi TC002

This adapter is an independent further development of [ioBroker.awtrix-ng](https://github.com/klein0r/ioBroker.awtrix-ng) (Matthias Kleine). **One instance controls all devices** - each device gets its own folder with its states.

## Getting started

1. Flash the firmware on your device and add it to your WiFi network - see [documentation](https://blueforcer.github.io/awtrix-ng/getting-started/flashing/)
2. Install the adapter awtrix-ng-admin in ioBroker and add an instance (one instance is enough for all devices)
3. Open the instance configuration, tab **Devices**, and click **Search devices in the network**. The new devices are listed under **Found devices** - check the ones you want, change the name if you like (e.g. `kitchen`) and click **Adopt selected devices**. Or enter your devices in the table **Saved devices** (IP address and port, default is 80)
4. Save the configuration

The adapter automatically checks for firmware updates of each device at startup. A manual check can be triggered with `<device>.device.firmware.checkUpdate`. The result is shown in `<device>.device.firmware.available`, and the latest version in `<device>.device.firmware.latestVersion`. `<device>.device.firmware.status` reports check/install progress and errors. Use `<device>.device.firmware.install` to download, verify, and install an available update. The device will reboot afterwards.

## Devices

The devices are listed in the table **Saved devices** of the tab **Devices** of the instance configuration:

| Column | Meaning |
|--------|---------|
| Active | Disabled devices keep their folder, but are not contacted |
| Name | Name of the folder: letters, digits, `_` and `-`, max. 32 characters, unique. `info`, `apps` and `all` are reserved |
| Status | `online` or `offline` - connection of the running instance to the device (`<device>.info.connection`). Empty as long as the device has never been reached |
| Model, Firmware | Live from the device (`<device>.meta.model`, `<device>.meta.version`), e.g. `TC002` and `1.3.0`. TC001 and other ESP32 devices just report `ESP32`. Empty as long as the device has never been reached |
| IP / Hostname, Port | Address of the device in the local network |
| Device ID (MAC) | uid / Wi-Fi MAC of the device - used to find the device again after its IP address has changed |
| Web interface | Button **Open**: opens the web interface of the device (`http://<IP>/`) in a new tab |
| Username, Password | Just if the device has its own login - empty means: credentials of the tab Options |

Username and password of the tab Options apply to all devices without own credentials in the table, the HTTP timeout applies to all devices. The password of the table is stored encrypted. This needs a current admin (component json-config 10.1.3 or later, from mid October 2026) - older versions stored passwords of tables incorrectly.

The instance creates the folder of a device when it reached the device for the first time - a mistyped or disabled device which has never answered does not appear in the object tree. Folders of devices which have never been reached (created by older versions) are deleted on start. If a device is renamed or removed from the table, the instance deletes its old folder on the next start.

### States

```
awtrix-ng-admin.0.info.connection         true if at least one device is connected
awtrix-ng-admin.0.apps.<expert app>       inputs of expert apps (shared by all devices), .layout.* for layouts
awtrix-ng-admin.0.all.*                   goes to all enabled devices (see below)
awtrix-ng-admin.0.<device>.info.connection
awtrix-ng-admin.0.<device>.settings.*     settings of the device
awtrix-ng-admin.0.<device>.display.*      display, brightness, mood light, screen content
awtrix-ng-admin.0.<device>.device.*       device, firmware, reboot, sleep
awtrix-ng-admin.0.<device>.indicator.*    the three indicator LEDs
awtrix-ng-admin.0.<device>.apps.*         apps of the device (order, enabled, bring to front)
awtrix-ng-admin.0.<device>.audio.*        radio, MP3 files, melodies (if supported by the device)
awtrix-ng-admin.0.<device>.meta.*, .sensor.*, .notification.dismiss, .notification.app
```

### All devices at once

Writes below `awtrix-ng-admin.0.all` go to **all enabled devices** of the table which already have a folder - also to devices which have just been added:

- All writable states of a device exist there a second time, e.g. `all.display.power`, `all.settings.brightness.brightness`, `all.display.moodlight.*`, `all.indicator.1.*`, `all.notification.dismiss`, `all.apps.next` or `all.device.reboot`. A value there is written to the state of the same name of each enabled device. Exception: the firmware (`device.firmware.*`) - install an update per device.
- `all.notification.text`: a text shows a notification on all enabled devices at once. Icon, text color, duration, hold, wakeup and sound are taken from the states next to it (`all.notification.icon`, `.textColor`, `.durationMs`, `.hold`, `.wakeup`, `.sound`) - so set them first.
- `all.notification.json`: a notification with all options as JSON, e.g. `{"text": "Hello", "icon": "37620", "durationMs": 5000}`. With `"device": "kitchen"` it goes to this device only.
- `all.notification.app`: the name of an app with a layout (see [Layout editor](#layout-editor)) shows its layout with the current values as a notification on all devices which show the app. Duration, hold, wakeup and sound come from the states next to it.

### Find devices in the network

The button **Search devices in the network** searches Awtrix NG devices in the local network (the instance has to run). It uses both ways the firmware offers:

- **mDNS** (service `_awtrixng._tcp`): also works across subnets if the router forwards mDNS
- **UDP broadcast** (`FIND_AWTRIXNG` to port 4210, answer to port 4211): only within the same subnet, for networks without mDNS

Each device found is checked with `GET /api/v1/device`. Then the search separates:

- **New devices** (neither device ID nor address are under **Saved devices**) are listed under **Found devices** - with a name from their hostname (e.g. `awtrixng-77b961`), model, firmware, address and a button to the web interface. If you give the device its own hostname in its web interface (e.g. `kitchen`), this one is suggested. Check the devices you want (all are preselected), change the name if you like and click **Adopt selected devices**: they move to the table **Saved devices**. The list of found devices itself is not saved.
- **Saved devices** stay in their table: the search just fills in a changed address or a missing device ID. The table shows model, firmware and status live from the device - for a device just adopted too: the values appear as soon as the instance has reached it after saving, without reloading the page.

The message names the devices with model and firmware, e.g. `kitchen (TC002, 1.3.0)`. Save the configuration afterwards.

With a device ID, the instance checks that it talks to the right device: if another device answers at the configured address, or no device answers at all, it searches the device in the network (at most every 5 minutes). If the device has a new IP address, it is saved in the table and the instance restarts. Leave the device ID empty to switch this off for the device. If the table contains just a device ID without address, the instance searches the device on startup.

In scripts: `sendTo('awtrix-ng-admin.0', 'discover', { timeoutMs: 3000 }, result => ...)` answers `{ error: null, devices: [...] }`, `sendTo('awtrix-ng-admin.0', 'getDevices', {}, list => ...)` the names of the configured devices.

## FAQ

**Is it possible to replace boolean values with other text (not true/false)?**

Just create an alias in `alias.0` of type `string` and convert your `boolean` value into any other text with a read function (like `val ? 'open' : 'closed'`). *This is an ioBroker feature and not related to this adapter.*

**Can I define a custom number format?**

All states (of common.type `number`) are formatted in custom apps as configured in the system settings of ioBroker. It is possible to override the system format in the instance configuration (tab Apps). Numbers can be formatted in the following styles:

- System default
- `xx.xxx,xx`
- `xx,xxx.xx` (US-Format)
- `xxxxx,xx`
- `xxxxx.xx` (US-Format)

**Is it possible to protect web ui of the device?**

Yes, access can be protected with a user name and a password on the device. These credentials must then also be entered in the instance configuration. They apply to all devices without own credentials. If a device has other credentials, enter them in the device table for this device.

**How does the hold option in notifications work?**

When sending a notification with `hold: true`, the text will stay on the display until the notification will be confirmed. This can either happen with a press on the middle button of the device, or by setting the state `<device>.notification.dismiss` to `true`.

**Some state changes are not displayed immediately.**

If your states changes very often (like every second), some changes will be ignored to prevent frequent requests to the device. Each app has a global "block time" which is configurable in the instance configuration. The default block time is 3 seconds. It is not recommended to set a lower value than 3.

## Apps on several devices

Custom apps, history apps and expert apps are created **once** in the instance configuration. In the column **Devices** of each app you choose the devices which show it - empty means: all devices. The selection needs a running instance.

Each device has its own states for each of its apps (`<device>.apps.<name>.enabled`, `.slot`, `.activate`, ...): order and visibility can be set per device.

## Blockly and JavaScript

`sendTo` / message box can be used to

- send one time notifications (with text, sound, icon, ...)
- play a custom sound

The parameter `device` selects the devices: a name (`'kitchen'`), several names separated by commas (`'kitchen,hall'`) or a list (`['kitchen', 'hall']`). Without `device` the message goes to all enabled devices.

The answer is `{ error, data, results }`:

- `error` is `null` if all devices succeeded - otherwise e.g. `"hall: API is not connected (device offline ?)"`. Nothing is sent if a name is unknown.
- `results` contains the answer of each device: `{ kitchen: { error: null, data: {...} }, hall: {...} }`
- `data` is the answer of the device if exactly one device was addressed

### Notifications

Send a "one time" notification to the device `kitchen`:

```javascript
sendTo(
    'awtrix-ng-admin.0',
    'notification',
    {
        device: 'kitchen', // optional - without device: all devices
        text: 'haus:automation',
        textColor: '#E2671F', // optional
        icon: '37620', // optional
        durationMs: 5000, // optional
        repeat: 1, // optional
        stack: true, // optional
        wakeup: true, // optional
        hold: false // optional
    },
    (res) => {
        if (res && res.error) {
            console.error(res.error);
        }
    }
);
```

The message object supports all available options of the firmware. See [documentation](https://blueforcer.github.io/awtrix-ng/reference/payload/) for details.

*You can also use a Blockly block to send a notification (doesn't provide all available options). The field "Device" takes the name of the device - empty means all devices.*

A notification can also show the layout of an app (see [Layout editor](#layout-editor)) with its current values - e.g. a "doorbell" app with icon and text designed in the editor:

```javascript
sendTo('awtrix-ng-admin.0', 'notification', { app: 'doorbell', durationMs: 8000, sound: 'gong' });
```

With `app` just `name`, `hold`, `stack`, `wakeup`, `sound`, `durationMs` and `repeat` are used, text options are ignored. A device on which the app is not shown answers an error. The Blockly block has the field "App layout" for it, the state `<device>.notification.app` does the same for one device.

### Sounds

Sounds are MP3 files or melodies (RTTTL) stored on the device (maintained in the web interface of the device). They are played by their name - without file extension.

To play a (previously created) sound with the name `example` on all devices:

```javascript
sendTo('awtrix-ng-admin.0', 'audio', { file: 'example' }, (res) => {
    if (res && res.error) {
        console.error(res.error);
    }
});
```

The message object supports all available options of the firmware. See [documentation](https://blueforcer.github.io/awtrix-ng/reference/payload/) for details.

*You can also use a Blockly block to play a sound.*

To play a custom ringtone on the device `hall` only:

```javascript
sendTo('awtrix-ng-admin.0', 'audio', { device: 'hall', rtttl: 'beep:d=4,o=5,b=120:c,e,g' }, (res) => {
    if (res && res.error) {
        console.error(res.error);
    }
});
```

A name or a list of alternatives for selected devices: `{ device: 'kitchen', sound: ['gong', { rtttl: '...' }] }`.

### Help for scripts and AI agents

`sendTo('awtrix-ng-admin.0', 'help', {})` answers `{ help, commands }`: a description of all messages and states for AI agents (e.g. pi-agent) and script authors, and the list of all commands with `write` (`true` if the command has an effect on the device). This also works while all devices are offline.

## Radio

Devices with internet radio (e.g. Ulanzi TC002) get the channel `<device>.audio.radio`. The feature is detected automatically (capabilities of the device) - on devices without radio (e.g. TC001), these objects are not created.

- `<device>.audio.radio.<station>.playing` - `true` plays the station, `false` stops it (if this station is playing). The state also shows if the station is currently playing.
- `<device>.audio.radio.<station>.url` - stream URL of the station (read only)
- `<device>.audio.radio.playing` / `<device>.audio.radio.station` / `<device>.audio.radio.title` - current playback state (read only)
- `<device>.audio.radio.stop` - stops the radio

The stations are maintained in the web interface of the device. The objects are created and deleted automatically when stations are added or removed there (checked every 60 seconds). Stations cannot be added or removed in ioBroker.

## MP3 files

Devices which can play MP3 files (e.g. Ulanzi TC002) get the channel `<device>.audio.mp3`. The feature is detected automatically (capabilities of the device).

- `<device>.audio.mp3.<file>.playing` - `true` plays the file, `false` stops it (if this file is playing). The state also shows if the file is currently playing.
- `<device>.audio.mp3.<file>.size` - file size in bytes (read only)
- `<device>.audio.mp3.playing` / `<device>.audio.mp3.file` - current playback state (read only)
- `<device>.audio.mp3.stop` - stops the playback

The files are uploaded and deleted in the web interface of the device. The objects are created and deleted automatically (checked every 60 seconds). Sounds of scripts are not listed.

## Melodies

Devices with a buzzer get the channel `<device>.audio.melody` with all melodies (RTTTL) stored on the device.

- `<device>.audio.melody.<melody>.play` - plays the melody
- `<device>.audio.melody.<melody>.rtttl` / `<device>.audio.melody.<melody>.duration` - RTTTL and duration in ms (read only)
- `<device>.audio.melody.stop` - stops the playback

The device does not report if a melody is playing - that's why there is a button `play` instead of a switch `playing`. The melodies are maintained in the web interface of the device (invalid melodies are not listed). The objects are created and deleted automatically (checked every 60 seconds).

**Note:** Stopping a melody or an MP3 file stops all sounds (melodies and MP3 files).

## Apps

**App names must be unique and may contain letters (A-Z, a-z), digits (0-9), `_` and `-` (max. 32 characters). No whitespaces or other special characters.**

The following names are used by internal apps or the device and cannot be used: `Time`, `Date`, `Temperature`, `Humidity`, `Battery`, `Status`, `active`, `next`, `prev`, `previous`, `order`.

Each app has the following states on each device which shows it:

- `<device>.apps.<name>.enabled` - if set to `false`, the app is disabled on the device and will not be displayed anymore. This is useful, if a certain app should only be displayed during day time or in a given time range.
- `<device>.apps.<name>.slot` - position of the app in the loop (0 = first app). To change the order, just set the new position of an app - all other apps are shifted automatically (like drag and drop). The positions of all apps are always numbered consecutively.
- `<device>.apps.<name>.activate` - bring that app to front. This state has the role `button` and allows just the value `true` (other values will raise a warning)
- `<device>.apps.<name>.present` - `true` if the app exists on the device (read only)
- `<device>.apps.<name>.lastError` - last error message of the device when transferring or removing the app (read only)

The order and the enabled state of the apps are managed by ioBroker. Changes made on the device (e.g. via web interface) are overwritten with the next synchronization. The order of the device is just used for new apps.

If the option "Delete apps when instance is stopped" is enabled, custom and expert apps are transferred with a lifetime and are transferred again every 5 minutes. So these apps will also disappear from the device if the instance is not running anymore (e.g. after a crash).

### Custom apps

- `%s` is a placeholder for the state value
- `%u` is a placeholder for the unit of the state object (e.g. `°C`)

It is possible to define a custom text with those placeholders (e.g. `Outside: %s %u`).

**Custom apps just display acknowledged values! Control states with `ack: false` are ignored (to prevent duplicate requests and to ensure that values are valid / confirmed)!**

The selected state should have the data type `string` or `number`. Other tyes (like `boolean`) are also supported but raise a warning. It is recommended to use an alias state with a convert function to replace a boolean value with text (e.g. `val ? 'on' : 'off'` or `val ? 'open' : 'closed'`). See ioBroker documentation for details. *This standard feature is not related to this adapter.*

The following combinations will lead to a warning in the log:

- A custom app with a selected object id of a state, but `%s` is missing in the text (state changes are ignored then)
- A custom app with a selected object id of a state without a unit `common.unit`, but `%u` is used in the text

### History apps / graphs

A history app shows the latest values of a state as a small line or bar chart, e.g. the temperature of the last hours. The values do not come from the state directly but from the recording of a history adapter, e.g. [History](https://github.com/ioBroker/ioBroker.history), [InfluxDB](https://github.com/ioBroker/ioBroker.influxdb) or [SQL](https://github.com/ioBroker/ioBroker.sql).

**Requirements:**

- An instance of a history adapter is running.
- Logging of the state is enabled in exactly this instance (tab Objects, gear icon of the state).
- The state contains numbers. Other values are skipped.

If a requirement is missing, a message is logged on start. The adapter checks again on every refresh. As soon as everything is in place, the app appears without restarting the instance.

**Settings** (tab Apps, section History Apps):

| Field | Meaning |
|-------|---------|
| Name | Name of the app (see the rules above) |
| Devices | Devices which show the app (empty = all) |
| Icon | Optional icon on the left. With an icon the chart has room for 11 values, without one for 16 |
| Duration (in seconds) | Display time in the app loop (0 = default of the device) |
| Repetitions | How often the app is repeated (0 = default of the device) |
| Source instance | Instance of the history adapter, e.g. `history.0` |
| Object | State whose history is shown |
| Chart color | Color of the line or bars (default red `#FF0000`) |
| Background color | Background of the app (default black `#000000`) |
| Display as | Line or bar |
| Mode | Last values or aggregated values (see below) |
| Aggregation | Only with "Aggregated values": average, min, max or count |
| Step size | Only with "Aggregated values": length of one step in seconds (default 3600 = 1 hour) |

**Mode:**

- **Last values:** the latest single values as recorded by the history adapter. The time span of the chart depends on how often values are recorded.
- **Aggregated values:** the time is split into steps of the configured step size, and each step gives one value (average, lowest or highest value, or number of values). This gives the chart fixed intervals. Example: step size 3600 and average show the hourly averages of the last 16 hours (without an icon).

**Display and refresh:**

- Values are rounded to whole numbers. The chart scales automatically: the lowest and the highest value use the full height.
- All history apps are read again and sent to the devices every "Refresh interval (in seconds)" (default 300). A new value appears with the next refresh.
- History apps are always sent with a lifetime (interval plus 60 seconds). If the instance is not running anymore, they disappear from the device by themselves, even without the option "Delete apps when instance is stopped".
- If the history adapter returns no values, the app is removed from the device until values are available again.

**History apps just display acknowledged history values! Control states with `ack: false` are filtered and ignored!**

### Expert apps

Expert apps allow to set all values manually and to implement your own logic by controlling all data via states. To create a new expert app

- Go to expert options in instance settings
- Create a new expert app by choosing a name (e.g. `test`) and optionally the devices (empty = all)
- Save and close the instance settings

After that, all controllable states for the app name `test` will be created in `awtrix-ng-admin.0.apps.test` - **once for all devices**. Just set values of `icon`, `text` and other states by using your own scripts and logic (e.g. JavaScript or Blockly). Each device the app is assigned to shows the new values. Visibility and position are set per device in `<device>.apps.test.*`.

Example: [Weather app](weather-app.md) (current weather of ioBroker.openweathermap)

#### Base Object

The base object is a basic defition of an awtrix app to allow all possible attributes. *The base object will be extended with other attributes of the expert app.*

See [documentation](https://blueforcer.github.io/awtrix-ng/reference/payload/) for available attributes.

## Layout editor

Custom apps, history apps and expert apps can get their own layout: several texts, icons, progress bars, charts, rectangles and lines at any position - e.g. temperature and humidity in one app. The editor is in each app row of the instance configuration (field "Layout"); it needs Admin 8.3.10 or later.

**Without a layout** the app looks as before (fields of the row). As soon as a layout is created, the fields it replaces are greyed out (e.g. background, repeat). "Remove layout (classic display)" goes back.

### One layout per display size

The clocks have different displays: Ulanzi TC001 and other ESP32 clocks 32x8 pixels, Ulanzi TC002 52x16 pixels. The editor has a tab for each size (and for each other size a device reports):

- A clock shows the layout of its size.
- If there is none, it shows the next smaller layout centered - e.g. the TC002 shows the 32x8 layout in the middle of its display.
- If there is no smaller one either, the clock does not show the app and writes the reason to `<device>.apps.<name>.lastError` (e.g. a TC001 without a 32x8 layout).

"Copy from 32x8" takes the layout of another size as a start (centered; elements which do not fit are moved into the display and made smaller if needed).

### Using the editor

- **Add** elements with the buttons above the display: text, icon, progress bar, chart, rectangle, line (at most 16).
- **Move** with the mouse, **resize** at the corners. Everything snaps to pixels and stays inside the display. Arrow keys move the selected element by one pixel, Shift + arrow keys change its size, Delete removes it, Esc ends the selection.
- The **properties** of the selected element are on the right. Without a selection there are the settings of the page (background color, effect, weather overlay, font) and the list of elements. ▲ / ▼ change the order of the layers.
- **Notes** below the display show what does not fit, e.g. a text which is wider than its box, or sizes without a layout.
- **Show on clock** sends the layout with the current values for about a second to the selected clock and shows the real pixels of the display next to the drawing. The instance has to run for it (also for the clock list and the icons).

The drawing in the editor uses the pixel fonts of the clocks and the current values of the states, so it is very close to the clock. The exact picture comes from "Show on clock".

### Where values come from

Each text, icon, progress bar and chart has a **source**:

| Source | Value |
|--------|-------|
| Fixed | the value entered in the editor |
| State | the value of a state (selected with the object browser) |
| History | the recording of a history adapter (charts only, like the history apps: instance, state, last or aggregated values) |
| Value of the app | what the app shows anyway: custom app - the formatted value with the threshold color / icon, history app - the chart values, expert app - the inputs `text`, `icon`, `progress` ... |
| Input state | expert apps only: an own state `awtrix-ng-admin.0.apps.<app>.layout.<element>` for scripts (text: text, icon: icon name, progress: number, chart: JSON list of numbers, e.g. `[1,3,2]`) |

**Placeholders in texts:** `%s` = value, `%u` = unit of the first state; with several states `{1}`, `{2}` ... = their values and `{u1}`, `{u2}` ... = their units. Example: `{1}°  {2}%`. Numbers are formatted with the number format of the instance; "Decimals" rounds them.

**Thresholds:** below or above a value, a text, icon or progress bar gets another color (and an icon another icon).

States of the sources "State" and "Input state" count with every change, acknowledged or not (like a visualization). The value of a custom app (source "Value of the app") still takes acknowledged values only. A change is sent to the clocks right away - at most once within the time of the option "Ignore new values after state change".

### Differences between TC002 and TC001

- **TC002 (52x16 and other clocks with layout support):** each element becomes a region of the clock. Every text has its own font, alignment and scrolling.
- **TC001 and other ESP32 clocks (32x8):** the clock knows just one text and icon of an app. The adapter draws the layout with drawing commands: the first scrolling text becomes the main text, other texts are drawn still, at most 4 more icons, progress bars and charts are drawn by the adapter. One font per page (setting of the page). Whatever does not fit appears as a note in the editor and in `lastError`.
- **Case:** "as the clock" follows the setting of the clock (uppercase letters), "UPPERCASE" and "as typed" are fixed.

