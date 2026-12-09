![Logo](../../admin/awtrix-ng-admin.png)

# ioBroker.awtrix-ng-admin

## Anforderungen

- nodejs 22 (oder neuer)
- js-controller 6.0.11 (oder neuer)
- Admin Adapter 8.3.10 (oder neuer)
- _Awtrix NG_ Gerät mit Firmware-Version _1.3.0_ (oder neuer) - z.B. Ulanzi TC001, Ulanzi TC002

Dieser Adapter ist eine eigenständige Weiterentwicklung von [ioBroker.awtrix-ng](https://github.com/klein0r/ioBroker.awtrix-ng) (Matthias Kleine). **Eine Instanz steuert alle Uhren** - jede Uhr bekommt einen eigenen Ordner mit ihren Datenpunkten.

## Erste Schritte

1. Flashe die Firmware auf das Gerät und füge es zu deinem lokalen Netzwerk per WLAN hinzu - siehe [Dokumentation](https://blueforcer.github.io/awtrix-ng/getting-started/flashing/)
2. Installiere den Adapter awtrix-ng-admin im ioBroker und erstelle eine Instanz (eine Instanz reicht für alle Uhren)
3. Öffne die Instanz-Konfiguration, Tab **Uhren**, und klicke auf **Uhren im Netzwerk suchen**. Die neuen Uhren erscheinen unter **Gefundene Uhren** - hake die gewünschten an, ändere bei Bedarf den Namen (z.B. `kueche`) und klicke auf **Ausgewählte Uhren übernehmen**. Oder trage die Uhren von Hand in die Tabelle **Gespeicherte Uhren** ein (IP-Adresse und Port, Standard ist 80)
4. Speichere die Konfiguration

Beim Adapterstart wird für jede Uhr automatisch nach Firmware-Updates gesucht. Eine manuelle Prüfung lässt sich über `<uhr>.device.firmware.checkUpdate` auslösen. Das Ergebnis wird in `<uhr>.device.firmware.available` und die neueste Version in `<uhr>.device.firmware.latestVersion` angezeigt. `<uhr>.device.firmware.status` zeigt den Prüf- bzw. Installationsstatus und mögliche Fehler. Mit `<uhr>.device.firmware.install` wird ein verfügbares Update heruntergeladen, geprüft und auf dem Gerät installiert. Das Gerät startet anschließend neu.

## Uhren

Die Uhren stehen in der Tabelle **Gespeicherte Uhren** im Tab **Uhren** der Instanz-Konfiguration:

| Spalte | Bedeutung |
|--------|-----------|
| Aktiv | Ausgeschaltete Uhren behalten ihren Ordner, werden aber nicht angesprochen |
| Name | Name des Ordners: Buchstaben, Ziffern, `_` und `-`, max. 32 Zeichen, eindeutig. `info`, `apps` und `all` sind reserviert |
| Status | `online` oder `offline` - die Verbindung der laufenden Instanz zur Uhr (`<uhr>.info.connection`). Leer, solange die Uhr noch nie erreichbar war |
| Modell, Firmware | Live von der Uhr (`<uhr>.meta.model`, `<uhr>.meta.version`), z.B. `TC002` und `1.3.0`. TC001 und andere ESP32-Uhren melden sich nur als `ESP32`. Leer, solange die Uhr noch nie erreichbar war |
| IP / Hostname, Port | Adresse der Uhr im lokalen Netzwerk |
| Geräte-ID (MAC) | uid / WLAN-MAC der Uhr - damit findet die Instanz die Uhr nach einem Wechsel der IP-Adresse wieder |
| Webinterface | Knopf **Öffnen**: öffnet die Weboberfläche der Uhr (`http://<IP>/`) in einem neuen Tab |
| Benutzername, Passwort | Nur wenn die Uhr eine eigene Anmeldung hat - leer bedeutet: Zugangsdaten aus dem Tab Optionen |

Benutzername und Passwort im Tab Optionen gelten für alle Uhren ohne eigene Zugangsdaten in der Tabelle, der HTTP-Timeout gilt für alle Uhren. Das Passwort in der Tabelle wird verschlüsselt gespeichert. Dafür braucht es einen aktuellen Admin (Komponente json-config 10.1.3 oder neuer, ab Mitte Oktober 2026) - ältere Versionen speicherten Passwörter in Tabellen fehlerhaft.

Den Ordner einer Uhr legt die Instanz erst an, wenn sie die Uhr zum ersten Mal erreicht hat - eine falsch eingetragene oder ausgeschaltete Uhr, die nie geantwortet hat, taucht unter den Objekten nicht auf. Ordner von Uhren, die nie erreichbar waren (von älteren Versionen angelegt), löscht die Instanz beim Start. Wird eine Uhr umbenannt oder aus der Tabelle entfernt, löscht die Instanz beim nächsten Start ihren alten Ordner.

### Datenpunkte

```
awtrix-ng-admin.0.info.connection      true, wenn mindestens eine Uhr verbunden ist
awtrix-ng-admin.0.apps.<Experten-App>  Eingaben der Experten-Apps (gemeinsam für alle Uhren), .layout.* für Layouts
awtrix-ng-admin.0.all.*                geht an alle aktiven Uhren (siehe unten)
awtrix-ng-admin.0.<uhr>.info.connection
awtrix-ng-admin.0.<uhr>.settings.*     Einstellungen der Uhr
awtrix-ng-admin.0.<uhr>.display.*      Display, Helligkeit, Moodlight, Bildschirminhalt
awtrix-ng-admin.0.<uhr>.device.*       Gerät, Firmware, Neustart, Schlafmodus
awtrix-ng-admin.0.<uhr>.indicator.*    die drei Indikator-LEDs
awtrix-ng-admin.0.<uhr>.apps.*         Apps der Uhr (Reihenfolge, aktiviert, in den Vordergrund holen)
awtrix-ng-admin.0.<uhr>.audio.*        Radio, MP3-Dateien, Melodien (falls die Uhr es kann)
awtrix-ng-admin.0.<uhr>.meta.*, .sensor.*, .notification.dismiss, .notification.app
```

### Alle Uhren gleichzeitig

Unter `awtrix-ng-admin.0.all` gehen Schreibzugriffe an **alle aktiven Uhren** der Tabelle, die schon einen Ordner haben - auch an Uhren, die gerade erst hinzugekommen sind:

- Alle schreibbaren Datenpunkte einer Uhr gibt es dort ein zweites Mal, z.B. `all.display.power`, `all.settings.brightness.brightness`, `all.display.moodlight.*`, `all.indicator.1.*`, `all.notification.dismiss`, `all.apps.next` oder `all.device.reboot`. Ein Wert dort wird bei jeder aktiven Uhr in den gleichnamigen Datenpunkt geschrieben. Ausnahme: die Firmware (`device.firmware.*`) - ein Update installierst du pro Uhr.
- `all.notification.text`: ein Text zeigt sofort eine Benachrichtigung auf allen aktiven Uhren. Symbol, Textfarbe, Dauer, Halten (`hold`), Aufwecken (`wakeup`) und Ton nimmt sie aus den Datenpunkten daneben (`all.notification.icon`, `.textColor`, `.durationMs`, `.hold`, `.wakeup`, `.sound`) - diese also vorher setzen.
- `all.notification.json`: eine Benachrichtigung mit allen Optionen als JSON, z.B. `{"text": "Hallo", "icon": "37620", "durationMs": 5000}`. Mit `"device": "kueche"` geht sie nur an diese Uhr.
- `all.notification.app`: der Name einer App mit Layout (siehe [Layout-Editor](#layout-editor)) zeigt deren Layout mit den aktuellen Werten als Benachrichtigung auf allen Uhren, die die App zeigen. Dauer, Halten, Aufwecken und Ton kommen aus den Datenpunkten daneben.

### Uhren im Netzwerk finden

Der Knopf **Uhren im Netzwerk suchen** sucht Awtrix-NG-Geräte im lokalen Netzwerk (die Instanz muss laufen). Er nutzt beide Wege, die die Firmware anbietet:

- **mDNS** (Dienst `_awtrixng._tcp`): funktioniert auch über Subnetze hinweg, wenn der Router mDNS weiterleitet
- **UDP-Broadcast** (`FIND_AWTRIXNG` an Port 4210, Antwort an Port 4211): nur im selben Subnetz, für Netzwerke ohne mDNS

Jedes gefundene Gerät wird mit `GET /api/v1/device` geprüft. Die Suche trennt dann:

- **Neue Uhren** (weder Geräte-ID noch Adresse stehen unter **Gespeicherte Uhren**) erscheinen in der Liste **Gefundene Uhren** - mit einem Namen aus ihrem Hostnamen (z.B. `awtrixng-77b961`), Modell, Firmware, Adresse und einem Knopf zum Webinterface. Gibst du der Uhr in ihrer Weboberfläche einen eigenen Hostnamen (z.B. `kueche`), wird dieser vorgeschlagen. Hake die gewünschten Uhren an (alle sind vorausgewählt), ändere bei Bedarf den Namen und klicke auf **Ausgewählte Uhren übernehmen**: Sie wandern in die Tabelle **Gespeicherte Uhren**. Die Liste der gefundenen Uhren selbst wird nicht gespeichert.
- **Gespeicherte Uhren** bleiben in ihrer Tabelle: Die Suche trägt nur eine geänderte Adresse oder eine fehlende Geräte-ID ein. Modell, Firmware und Status zeigt die Tabelle live von der Uhr - auch bei einer gerade übernommenen Uhr: Die Werte erscheinen, sobald die Instanz sie nach dem Speichern erreicht hat, ohne die Seite neu zu laden.

Die Meldung nennt die Uhren mit Modell und Firmware, z.B. `kueche (TC002, 1.3.0)`. Anschließend die Konfiguration speichern.

Mit einer Geräte-ID prüft die Instanz, ob sie mit der richtigen Uhr spricht: Antwortet unter der eingestellten Adresse eine andere Uhr oder gar keine, sucht sie die Uhr im Netzwerk (höchstens alle 5 Minuten). Hat sie eine neue IP-Adresse, wird diese in der Tabelle gespeichert und die Instanz startet neu. Ohne Geräte-ID ist das für diese Uhr abgeschaltet. Steht nur eine Geräte-ID ohne Adresse in der Tabelle, sucht die Instanz die Uhr beim Start.

In Skripten: `sendTo('awtrix-ng-admin.0', 'discover', { timeoutMs: 3000 }, result => ...)` antwortet mit `{ error: null, devices: [...] }`, `sendTo('awtrix-ng-admin.0', 'getDevices', {}, list => ...)` mit den Namen der eingerichteten Uhren.

## FAQ (häufig gestellte Fragen)

**Kann man Logikwerte (true/false) mit anderen Texten ersetzen?**

Erstelle dafür einfach einen Alias in `alias.0` vom Typ `string` (Zeichenkette) und konvertiere den Logikwert mit einer Lesefunktion in einen beliebigen anderen Wert (beispielsweise `val ? 'offen' : 'geschlossen'`). *Das ist ein Standard-Feature vom ioBroker und hat nichts direkt mit diesem Adapter zu tun.*

**Kann ein anderes Zahlenformat hinterlegt werden?**

Alle Zustände vom Typ Zahl (common.type `number`) werden in benutzerdefinierten Apps so formatiert, wie es im ioBroker konfiguriert ist. Das Standard-Format des Systems kann in den Instanz-Einstellungen (Tab Apps) überschrieben werden. Zahlen können in den folgenden Formaten dargestellt werden:

- System-Standard
- `xx.xxx,xx`
- `xx,xxx.xx` (US-Format)
- `xxxxx,xx`
- `xxxxx.xx` (US-Format)

**Kann man den Zugriff auf die Weboberfläche der Awtrix NG beschränken?**

Ja, der Zugriff kann auf dem Gerät mit einem Benutzernamen und Passwort geschützt werden. Diese Zugangsdaten müssen dann ebenfalls in den Instanz-Einstellungen hinterlegt werden. Sie gelten für alle Uhren ohne eigene Zugangsdaten. Hat eine Uhr andere Zugangsdaten, trage sie in der Uhren-Tabelle bei dieser Uhr ein.

**Wie funktioniert die halten-Option bei Benachrichtigungen?**

Wenn eine Benachrichtigung mit der Option `hold: true` gesendet wird, bleibt der Text auf dem Display so lange stehen, bis die Benachrichtigung bestätigt wird. Das kann entweder über den mittleren Taster auf dem Gerät passieren, oder indem der Zustand `<uhr>.notification.dismiss` auf `true` gesetzt wird.

**Einige Zustandsänderungen werden nicht sofort dargestellt.**

Falls ein Zustand sehr oft geändert wird (z.B. jede Sekunde), werden einige Änderungen ignoriert und nicht übertragen, damit die Last auf dem Gerät gering gehalten wird. Dafür hat jede App eine eigene "Block-Zeit", welche global in den Instanz-Einstellungen konfiguriert werden kann. Die Standard-Zeit ist 3 Sekunden. Es ist nicht empfohlen, ein Wert kleiner als 3 zu setzen.

## Apps auf mehreren Uhren

Benutzerdefinierte Apps, historische Apps und Experten-Apps werden **einmal** in der Instanz-Konfiguration angelegt. In der Spalte **Uhren** jeder App wählst du, auf welchen Uhren sie erscheint - leer bedeutet: auf allen Uhren. Die Auswahl braucht eine laufende Instanz.

Jede Uhr hat für jede ihrer Apps eigene Zustände (`<uhr>.apps.<name>.enabled`, `.slot`, `.activate`, ...): Reihenfolge und Sichtbarkeit lassen sich also pro Uhr einstellen.

## Blockly und JavaScript

`sendTo` / messagebox kann genutzt werden um

- eine einmalige Notification / Benachrichtigung darzustellen (mit Text, Ton, Symbol, ...)
- einen Ton abzuspielen

Mit dem Parameter `device` wählst du die Uhren: ein Name (`'kueche'`), mehrere Namen durch Komma getrennt (`'kueche,flur'`) oder eine Liste (`['kueche', 'flur']`). Ohne `device` geht die Nachricht an alle aktiven Uhren.

Die Antwort ist `{ error, data, results }`:

- `error` ist `null`, wenn alle Uhren erfolgreich waren - sonst z.B. `"flur: API is not connected (device offline ?)"`. Bei einem unbekannten Namen wird nichts gesendet.
- `results` enthält die Antwort jeder Uhr: `{ kueche: { error: null, data: {...} }, flur: {...} }`
- `data` ist die Antwort der Uhr, wenn genau eine Uhr angesprochen wurde

### Benachrichtigungen

Sende eine einmalige Benachrichtigung an die Uhr `kueche`:

```javascript
sendTo(
    'awtrix-ng-admin.0',
    'notification',
    {
        device: 'kueche', // optional - ohne device: alle Uhren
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

Das Nachrichten-Objekt unterstützt dabei alle Optionen, welche in der Firmware verfügbar sind. Siehe [Dokumentation](https://blueforcer.github.io/awtrix-ng/reference/payload/) für Details.

*Außerdem kann ein Blockly-Block verwendet werden um die Benachrichtigung zu erstellen (dort werden nicht alle verfügbaren Optionen angeboten). Im Feld „Uhr“ steht der Name der Uhr - leer bedeutet alle Uhren.*

Eine Benachrichtigung kann auch das Layout einer App zeigen (siehe [Layout-Editor](#layout-editor)), mit ihren aktuellen Werten - z.B. eine App „klingel“ mit Symbol und Text, gestaltet im Editor:

```javascript
sendTo('awtrix-ng-admin.0', 'notification', { app: 'klingel', durationMs: 8000, sound: 'gong' });
```

Mit `app` zählen nur `name`, `hold`, `stack`, `wakeup`, `sound`, `durationMs` und `repeat`, Text-Optionen werden ignoriert. Eine Uhr, die die App nicht zeigt, antwortet mit einem Fehler. Der Blockly-Block hat dafür das Feld „App-Layout (statt Text)“, der Datenpunkt `<uhr>.notification.app` macht dasselbe für eine Uhr.

### Töne

Töne sind auf dem Gerät gespeicherte MP3-Dateien oder Melodien (RTTTL), die in der Weboberfläche des Gerätes gepflegt werden. Sie werden über ihren Namen abgespielt - ohne Dateiendung.

Um einen (vorher angelegten) Ton namens `beispiel` auf allen Uhren abzuspielen:

```javascript
sendTo('awtrix-ng-admin.0', 'audio', { file: 'beispiel' }, (res) => {
    if (res && res.error) {
        console.error(res.error);
    }
});
```

Das Nachrichten-Objekt unterstützt dabei alle Optionen, welche in der Firmware verfügbar sind. Siehe [Dokumentation](https://blueforcer.github.io/awtrix-ng/reference/payload/) für Details.

*Es kann ein Blockly-Block verwendet werden, um diesen Aufruf noch einfacher zu verwenden.*

Um einen eigenen Klingelton nur auf der Uhr `flur` abzuspielen:

```javascript
sendTo('awtrix-ng-admin.0', 'audio', { device: 'flur', rtttl: 'beep:d=4,o=5,b=120:c,e,g' }, (res) => {
    if (res && res.error) {
        console.error(res.error);
    }
});
```

Ein Name oder eine Liste von Alternativen für bestimmte Uhren: `{ device: 'kueche', sound: ['gong', { rtttl: '...' }] }`.

### Hilfe für Skripte und KI-Agenten

`sendTo('awtrix-ng-admin.0', 'help', {})` antwortet mit `{ help, commands }`: eine Beschreibung aller Nachrichten und Zustände für KI-Agenten (z.B. pi-agent) und Skript-Autoren, sowie die Liste aller Befehle mit `write` (`true`, wenn der Befehl etwas am Gerät verändert). Das funktioniert auch, wenn alle Uhren offline sind.

## Radio

Uhren mit Internetradio (z.B. Ulanzi TC002) erhalten den Kanal `<uhr>.audio.radio`. Die Funktion wird automatisch erkannt (Capabilities des Gerätes) - auf Geräten ohne Radio (z.B. TC001) werden diese Objekte nicht angelegt.

- `<uhr>.audio.radio.<Sender>.playing` - `true` spielt den Sender ab, `false` stoppt ihn (falls dieser Sender gerade läuft). Der Zustand zeigt außerdem an, ob der Sender gerade abgespielt wird.
- `<uhr>.audio.radio.<Sender>.url` - Stream-URL des Senders (nur lesend)
- `<uhr>.audio.radio.playing` / `<uhr>.audio.radio.station` / `<uhr>.audio.radio.title` - aktueller Wiedergabestatus (nur lesend)
- `<uhr>.audio.radio.stop` - stoppt das Radio

Die Sender werden in der Weboberfläche des Gerätes gepflegt. Werden dort Sender hinzugefügt oder entfernt, werden die Objekte automatisch angelegt bzw. gelöscht (Prüfung alle 60 Sekunden). In ioBroker können keine Sender hinzugefügt oder entfernt werden.

## MP3-Dateien

Geräte, die MP3-Dateien abspielen können (z.B. Ulanzi TC002), erhalten den Kanal `<uhr>.audio.mp3`. Die Funktion wird automatisch erkannt (Capabilities des Gerätes).

- `<uhr>.audio.mp3.<Datei>.playing` - `true` spielt die Datei ab, `false` stoppt sie (falls diese Datei gerade läuft). Der Zustand zeigt außerdem an, ob die Datei gerade abgespielt wird.
- `<uhr>.audio.mp3.<Datei>.size` - Dateigröße in Bytes (nur lesend)
- `<uhr>.audio.mp3.playing` / `<uhr>.audio.mp3.file` - aktueller Wiedergabestatus (nur lesend)
- `<uhr>.audio.mp3.stop` - stoppt die Wiedergabe

Die Dateien werden in der Weboberfläche des Gerätes hochgeladen und gelöscht. Die Objekte werden automatisch angelegt bzw. gelöscht (Prüfung alle 60 Sekunden). Töne von Skripten werden nicht aufgelistet.

## Melodien

Geräte mit Summer erhalten den Kanal `<uhr>.audio.melody` mit allen auf dem Gerät gespeicherten Melodien (RTTTL).

- `<uhr>.audio.melody.<Melodie>.play` - spielt die Melodie ab
- `<uhr>.audio.melody.<Melodie>.rtttl` / `<uhr>.audio.melody.<Melodie>.duration` - RTTTL und Dauer in ms (nur lesend)
- `<uhr>.audio.melody.stop` - stoppt die Wiedergabe

Das Gerät meldet nicht, ob eine Melodie gerade abgespielt wird - daher gibt es einen Button `play` statt eines Schalters `playing`. Die Melodien werden in der Weboberfläche des Gerätes gepflegt (ungültige Melodien werden nicht aufgelistet). Die Objekte werden automatisch angelegt bzw. gelöscht (Prüfung alle 60 Sekunden).

**Hinweis:** Das Stoppen einer Melodie oder einer MP3-Datei stoppt alle Töne (Melodien und MP3-Dateien).

## Apps

**App-Namen müssen eindeutig sein und dürfen Buchstaben (A-Z, a-z), Ziffern (0-9), `_` und `-` enthalten (max. 32 Zeichen). Keine Leerzeichen oder andere Sonderzeichen.**

Die folgenden Namen sind von internen Apps oder dem Gerät reserviert und können nicht verwendet werden: `Time`, `Date`, `Temperature`, `Humidity`, `Battery`, `Status`, `active`, `next`, `prev`, `previous`, `order`.

Jede App hat auf jeder Uhr, auf der sie läuft, die folgenden Zustände:

- `<uhr>.apps.<name>.enabled` - wenn dieser Zustand auf `false` (falsch) gesetzt wird, wird die App auf dem Gerät deaktiviert und nicht mehr dargestellt. Dies ist nützlich, um bestimmte Apps z.B. nur tagsüber oder in bestimmten Zeiträumen darzustellen.
- `<uhr>.apps.<name>.slot` - Position der App in der Schleife (0 = erste App). Um die Reihenfolge zu ändern, einfach die neue Position einer App setzen - alle anderen Apps werden automatisch verschoben (wie bei Drag & Drop). Die Positionen aller Apps sind immer fortlaufend nummeriert.
- `<uhr>.apps.<name>.activate` - holt die App in den Vordergrund. Dieser Zustand hat die Rolle `button` und erlaubt nur den boolschen Wert `true` (andere Werte führen zu einer Warnung im Log)
- `<uhr>.apps.<name>.present` - `true`, wenn die App auf dem Gerät vorhanden ist (nur lesend)
- `<uhr>.apps.<name>.lastError` - letzte Fehlermeldung des Gerätes beim Übertragen oder Entfernen der App (nur lesend)

Die Reihenfolge und der Aktiviert-Zustand der Apps werden von ioBroker verwaltet. Änderungen am Gerät (z.B. über die Weboberfläche) werden bei der nächsten Synchronisation überschrieben. Die Reihenfolge des Gerätes wird nur für neue Apps verwendet.

Ist die Option "Apps löschen, wenn die Instanz gestoppt wird" aktiviert, werden benutzerdefinierte Apps und Experten-Apps mit einer Lebensdauer übertragen und alle 5 Minuten erneut gesendet. So verschwinden diese Apps auch dann vom Gerät, wenn die Instanz nicht mehr läuft (z.B. nach einem Absturz).

### Benutzerdefinierte Apps

- `%s` ist ein Platzhalter für den Zustands-Wert
- `%u` ist ein Platzhalter für die Einheit des Zustandes (z.B. `°C`)

Diese Platzhalter können in den Texten benutzerdefinierter Apps verwendet werden (z.B. `Außentemperatur: %s %u`).

**Benutzerdefinierte Apps stelle nur bestätigte Werte dar! Steuere-Werte mit `ack: false` werden ignoriert (um doppelte Anfragen an das Gerät zu vermeiden und um sicherzustellen, dass die dargestellten Werte gültig sind)!**

Der ausgewählte Zustand sollte vom Datentyp Zeichenkette `string` oder Zahl `number` sein. Andere Typen (wie `boolean`) werden auch unterstützt, aber generieren Warnungen. Es wird empfohlen, einen Alias mit einer Konvertierungsfunktion zu verwenden um Logikwerte mit Text zu ersetzen (z.B. `val ? 'an' : 'aus'` oder `val ? 'offen' : 'geschlossen'`). Siehe ioBroker-Dokumentation für Details. *Dieses Standard-Feature hat nichts mit dem Adapter zu tun.*

Die folgenden Kombinationen führen zu einer Warnung im Log:

- Eine benutzerdefinierte App mit einer gewählten Objekt-ID enthält nicht den Platzhalter `%s` im Text (Zustandsänderungen werden dann ignoriert)
- Eine benutzerdefinierte App wird mit einer gewählten Objekt-ID ohne Einheit in `common.unit` angelegt, aber `%u` ist im Text enthalten

### Verlaufs-Apps / Diagramme

Eine Verlaufs-App zeigt die letzten Werte eines Datenpunkts als kleines Linien- oder Balkendiagramm, z. B. den Temperaturverlauf der letzten Stunden. Die Werte kommen nicht direkt vom Datenpunkt, sondern aus der Aufzeichnung eines Verlaufsadapters, z. B. [History](https://github.com/ioBroker/ioBroker.history), [InfluxDB](https://github.com/ioBroker/ioBroker.influxdb) oder [SQL](https://github.com/ioBroker/ioBroker.sql).

**Voraussetzungen:**

- Eine Instanz eines Verlaufsadapters läuft.
- Für den Datenpunkt ist die Aufzeichnung in genau dieser Instanz eingeschaltet (im Reiter Objekte über das Zahnrad des Datenpunkts).
- Der Datenpunkt liefert Zahlen. Andere Werte werden übersprungen.

Fehlt eine Voraussetzung, steht beim Start eine Meldung im Log. Der Adapter prüft bei jeder Aktualisierung erneut. Sobald alles passt, erscheint die App ohne Neustart der Instanz.

**Einstellungen** (Reiter Apps, Bereich Verlaufs-Apps):

| Feld | Bedeutung |
|------|-----------|
| Name | Name der App (siehe Regeln oben) |
| Uhren | Uhren, die die App zeigen (leer = alle) |
| Symbol | Optionales Symbol links. Mit Symbol passen 11 Werte ins Diagramm, ohne Symbol 16 |
| Dauer (in Sekunden) | Anzeigedauer in der App-Schleife (0 = Vorgabe der Uhr) |
| Wiederholungen | Wie oft die App wiederholt wird (0 = Vorgabe der Uhr) |
| Datenquelle (Instanz) | Instanz des Verlaufsadapters, z. B. `history.0` |
| Objekt | Datenpunkt, dessen Verlauf gezeigt wird |
| Diagrammfarbe | Farbe der Linie bzw. Balken (Vorgabe Rot `#FF0000`) |
| Hintergrundfarbe | Hintergrund der App (Vorgabe Schwarz `#000000`) |
| Darstellen als | Linie oder Balken |
| Modus | Letzte Werte oder Aggregierte Werte (siehe unten) |
| Aggregieren nach | Nur bei „Aggregierte Werte“: Durchschnitt, Minimal, Maximal oder Anzahl |
| Schrittweite | Nur bei „Aggregierte Werte“: Länge eines Schritts in Sekunden (Vorgabe 3600 = 1 Stunde) |

**Modus:**

- **Letzte Werte:** die zuletzt gespeicherten Einzelwerte, so wie der Verlaufsadapter sie aufgezeichnet hat. Welche Zeit das Diagramm abdeckt, hängt davon ab, wie oft gespeichert wird.
- **Aggregierte Werte:** Die Zeit wird in Schritte der eingestellten Schrittweite geteilt, und jeder Schritt ergibt einen Wert (Durchschnitt, kleinster oder größter Wert oder Anzahl der Werte). Das Diagramm hat so feste Abstände. Beispiel: Schrittweite 3600 und Durchschnitt ergeben ohne Symbol die Stundenmittel der letzten 16 Stunden.

**Anzeige und Aktualisierung:**

- Die Werte werden auf ganze Zahlen gerundet. Das Diagramm skaliert automatisch: Der kleinste und der größte Wert nutzen die volle Höhe.
- Alle Verlaufs-Apps werden im Abstand „Aktualisierungsintervall (in Sekunden)“ neu gelesen und an die Uhren gesendet (Vorgabe 300). Ein neuer Wert erscheint also erst mit der nächsten Aktualisierung.
- Verlaufs-Apps werden immer mit einer Lebensdauer übertragen (Intervall plus 60 Sekunden). Läuft die Instanz nicht mehr, verschwinden sie von selbst von der Uhr, auch ohne die Option „Apps löschen, wenn die Instanz gestoppt wird“.
- Liefert der Verlaufsadapter keine Werte, wird die App von der Uhr entfernt, bis wieder Werte da sind.

**In den Diagrammen werden nur bestätigte Werte dargestellt. Steuer-Werte mit `ack: false` werden gefiltert und ignoriert!**

### Experten Apps

Experten-Apps erlauben es, alle Werte manuell über Zustände zu setzen und diese mit eigenen Logiken zu steuern. Um eine neue Experten-App zu erstellen:

- Öffne das Tab Expertenoptionen in den Instanz-Einstellungen
- Erstelle eine neue Experten-App mit einem frei wählbaren Namen (z.B. `test`) und wähle optional die Uhren (leer = alle)
- Speichere die Instanz-Einstellungen

Danach werden alle steuerbaren Zustände der App `test` unter `awtrix-ng-admin.0.apps.test` erstellt - **einmal für alle Uhren**. Um die jeweiligen Werte einer App zu verändern, kann einfach der Wert der Zustände `icon`, `text`, usw. mit eigenen Scripts (z.B. JavaScript oder Blockly) gesetzt werden. Jede Uhr, der die App zugeordnet ist, zeigt die neuen Werte. Sichtbarkeit und Position stellst du pro Uhr unter `<uhr>.apps.test.*` ein.

Beispiel: [Wetter-App](weather-app.md) (aktuelles Wetter aus ioBroker.openweathermap)

#### Basisobjekte

Das Basisobjekt ist eine grundlegende Definition für eine Awtrix-App, um alle existierenden Optionen setzen zu können. *Das Basisobjekt wird mit allen anderen Attributen der Experten-App erweitert.*

Siehe [Dokumentation](https://blueforcer.github.io/awtrix-ng/reference/payload/) für alle verfügbaren Attribute.

## Layout-Editor

Benutzerdefinierte Apps, Verlaufs-Apps und Experten-Apps können ein eigenes Layout bekommen: mehrere Texte, Symbole, Fortschrittsbalken, Diagramme, Rechtecke und Linien an beliebiger Stelle - z.B. Temperatur und Luftfeuchte in einer App. Der Editor steht in jeder App-Zeile der Instanzeinstellungen (Feld „Layout“); er braucht Admin 8.3.10 oder neuer.

**Ohne Layout** sieht die App aus wie bisher (Felder der Zeile). Sobald ein Layout angelegt ist, werden die Felder, die es ersetzt, ausgegraut (z.B. Hintergrund, Wiederholungen). „Layout entfernen (klassische Anzeige)“ führt zurück.

### Ein Layout je Displaygröße

Die Uhren haben verschiedene Displays: Ulanzi TC001 und andere ESP32-Uhren 32x8 Pixel, Ulanzi TC002 52x16 Pixel. Der Editor hat für jede Größe einen Reiter (und für jede weitere Größe, die eine Uhr meldet):

- Eine Uhr zeigt das Layout ihrer Größe.
- Gibt es keines, zeigt sie das nächstkleinere Layout zentriert - z.B. die TC002 das 32x8-Layout in der Mitte ihres Displays.
- Gibt es auch kein kleineres, zeigt die Uhr die App nicht und schreibt den Grund in `<uhr>.apps.<name>.lastError` (z.B. eine TC001 ohne 32x8-Layout).

„Von 32x8 übernehmen“ nimmt das Layout einer anderen Größe als Vorlage (zentriert; Elemente, die nicht passen, werden ins Display geschoben und wenn nötig verkleinert).

### Bedienung

- **Hinzufügen** mit den Knöpfen über dem Display: Text, Symbol, Fortschrittsbalken, Diagramm, Rechteck, Linie (höchstens 16).
- **Verschieben** mit der Maus, **Größe ändern** an den Ecken. Alles rastet auf Pixel ein und bleibt im Display. Die Pfeiltasten verschieben das gewählte Element um ein Pixel, Umschalt + Pfeiltasten ändern seine Größe, Entf löscht es, Esc hebt die Auswahl auf.
- Die **Eigenschaften** des gewählten Elements stehen rechts. Ohne Auswahl stehen dort die Einstellungen der Seite (Hintergrundfarbe, Effekt, Wetter-Overlay, Schrift) und die Liste der Elemente. ▲ / ▼ ändern die Reihenfolge der Ebenen.
- **Hinweise** unter dem Display zeigen, was nicht passt, z.B. einen Text, der breiter als sein Kasten ist, oder Größen ohne Layout.
- **Auf Uhr ansehen** schickt das Layout mit den aktuellen Werten für etwa eine Sekunde an die gewählte Uhr und zeigt die echten Pixel des Displays neben der Zeichnung. Dafür muss die Instanz laufen (auch für die Uhrenliste und die Symbole).

Die Zeichnung im Editor nutzt die Pixelschriften der Uhren und die aktuellen Werte der Datenpunkte und kommt der Uhr damit sehr nahe. Das genaue Bild liefert „Auf Uhr ansehen“.

### Woher die Werte kommen

Jeder Text, jedes Symbol, jeder Fortschrittsbalken und jedes Diagramm hat eine **Quelle**:

| Quelle | Wert |
|--------|------|
| Fest | der im Editor eingetragene Wert |
| Datenpunkt | der Wert eines Datenpunkts (Auswahl über den Objekt-Browser) |
| Verlauf | die Aufzeichnung eines History-Adapters (nur Diagramme, wie bei den Verlaufs-Apps: Instanz, Datenpunkt, letzte oder aggregierte Werte) |
| Wert der App | was die App ohnehin zeigt: benutzerdefinierte App - der formatierte Wert mit Farbe / Symbol der Schwellwerte, Verlaufs-App - die Diagrammwerte, Experten-App - die Eingaben `text`, `icon`, `progress` ... |
| Eingabe-Datenpunkt | nur Experten-Apps: ein eigener Datenpunkt `awtrix-ng-admin.0.apps.<app>.layout.<element>` für Skripte (Text: Text, Symbol: Name des Symbols, Fortschritt: Zahl, Diagramm: JSON-Liste von Zahlen, z.B. `[1,3,2]`) |

**Platzhalter in Texten:** `%s` = Wert, `%u` = Einheit des ersten Datenpunkts; bei mehreren Datenpunkten `{1}`, `{2}` ... = ihre Werte und `{u1}`, `{u2}` ... = ihre Einheiten. Beispiel: `{1}°  {2}%`. Zahlen werden im Zahlenformat der Instanz geschrieben; „Nachkommastellen“ rundet sie.

**Schwellwerte:** unter oder über einem Wert bekommt ein Text, Symbol oder Fortschrittsbalken eine andere Farbe (und ein Symbol ein anderes Symbol).

Datenpunkte der Quellen „Datenpunkt“ und „Eingabe-Datenpunkt“ zählen bei jeder Änderung, bestätigt oder nicht (wie in einer Visualisierung). Der Wert einer benutzerdefinierten App (Quelle „Wert der App“) nimmt weiterhin nur bestätigte Werte. Eine Änderung geht sofort an die Uhren - höchstens einmal innerhalb der Zeit der Option „Neue Werte nach Änderung ignorieren“.

### Unterschiede zwischen TC002 und TC001

- **TC002 (52x16 und andere Uhren mit Layout-Unterstützung):** Jedes Element wird ein Bereich der Uhr. Jeder Text hat eine eigene Schrift, Ausrichtung und Lauftext.
- **TC001 und andere ESP32-Uhren (32x8):** Die Uhr kennt nur einen Text und ein Symbol je App. Der Adapter zeichnet das Layout mit Zeichenbefehlen: Der erste Lauftext wird der Haupttext, weitere Texte stehen still, höchstens 4 weitere Symbole, Fortschrittsbalken und Diagramme zeichnet der Adapter selbst. Eine Schrift je Seite (Einstellung der Seite). Was nicht passt, steht als Hinweis im Editor und in `lastError`.
- **Schreibweise:** „wie die Uhr“ folgt der Einstellung der Uhr (Großbuchstaben), „GROSS“ und „wie eingegeben“ sind fest.

