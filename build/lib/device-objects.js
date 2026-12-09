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
var device_objects_exports = {};
__export(device_objects_exports, {
  DEVICE_OBJECTS: () => DEVICE_OBJECTS
});
module.exports = __toCommonJS(device_objects_exports);
const DEVICE_OBJECTS = [
  {
    _id: "info",
    type: "channel",
    common: {
      name: {
        en: "Information",
        de: "Information",
        ru: "\u0418\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u044F",
        pt: "Em forma\xE7\xE3o",
        nl: "Informatie",
        fr: "Informations",
        it: "Informazione",
        es: "Informaci\xF3n",
        pl: "Informacja",
        uk: "\u0406\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0456\u044F",
        "zh-cn": "\u4FE1\u606F"
      }
    },
    native: {}
  },
  {
    _id: "info.connection",
    type: "state",
    common: {
      name: {
        en: "Connected to Awtrix",
        de: "Verbindung mit Awtrix",
        ru: "\u041F\u0440\u0438 \u043F\u043E\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0438 \u043A Awtrix",
        pt: "Se conectado ao Awtrix",
        nl: "Indien verbonden met Awtrix",
        fr: "Si connect\xE9 \xE0 Awtrix",
        it: "Se connesso a Awtrix",
        es: "Si est\xE1 conectado a Awtrix",
        pl: "W przypadku po\u0142\u0105czenia z Awtrix",
        uk: "\u041F\u0456\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u043D\u044F \u0434\u043E Awtrix",
        "zh-cn": "\u5982\u679C\u8FDE\u63A5\u5230 Awtrix"
      },
      type: "boolean",
      role: "indicator.reachable",
      read: true,
      write: false,
      def: false
    },
    native: {}
  },
  {
    _id: "settings",
    type: "channel",
    common: {
      name: {
        en: "Settings",
        de: "Einstellungen",
        ru: "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438",
        pt: "Configura\xE7\xF5es",
        nl: "Setting",
        fr: "R\xE9glages",
        it: "Impostazioni impostazioni",
        es: "Ajustes",
        pl: "Setting",
        uk: "\u041D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u043D\u043D\u044F",
        "zh-cn": "\u786E\u5B9A"
      }
    },
    native: {}
  },
  {
    _id: "settings.brightness",
    type: "channel",
    common: {
      name: {
        en: "Brightness settings",
        de: "Helligkeitseinstellungen",
        ru: "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u044F\u0440\u043A\u043E\u0441\u0442\u0438",
        pt: "Defini\xE7\xF5es de brilho",
        nl: "Helderheidsinstellingen",
        fr: "R\xE9glages de luminosit\xE9",
        it: "Impostazioni di luminosit\xE0",
        es: "Ajustes de brillo",
        pl: "Ustawienia jasno\u015Bci",
        uk: "\u041D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u043D\u043D\u044F \u044F\u0441\u043A\u0440\u0430\u0432\u043E\u0441\u0442\u0456",
        "zh-cn": "Brightness settings"
      }
    },
    native: {}
  },
  {
    _id: "settings.brightness.brightness",
    type: "state",
    common: {
      name: {
        en: "Brightness",
        de: "Helligkeit",
        ru: "\u042F\u0440\u043A\u043E\u0441\u0442\u044C",
        pt: "Brilho",
        nl: "Brightness",
        fr: "Luminosit\xE9",
        it: "Luminosit\xE0",
        es: "Brillo",
        pl: "Brightness",
        uk: "\u042F\u0441\u043A\u0440\u0430\u0432\u0456\u0441\u0442\u044C",
        "zh-cn": "B. \u6743\u5229"
      },
      type: "number",
      role: "level",
      read: true,
      write: true,
      min: 0,
      max: 255
    },
    native: {
      settingsKey: "brightness"
    }
  },
  {
    _id: "settings.brightness.autoBrightness",
    type: "state",
    common: {
      name: {
        en: "Automatic brightness",
        de: "Automatische Helligkeit",
        ru: "\u0410\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0430\u044F \u044F\u0440\u043A\u043E\u0441\u0442\u044C",
        pt: "Brilho autom\xE1tico",
        nl: "Automatische helderheid",
        fr: "Eclairage automatique",
        it: "Luminosit\xE0 automatica",
        es: "Luminosidad autom\xE1tica",
        pl: "Jasno\u015B\u0107 automatyczna",
        uk: "\u0410\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u043D\u0430 \u044F\u0441\u043A\u0440\u0430\u0432\u0456\u0441\u0442\u044C",
        "zh-cn": "\u5149\u660E"
      },
      type: "boolean",
      role: "switch",
      read: true,
      write: true
    },
    native: {
      settingsKey: "autoBrightness"
    }
  },
  {
    _id: "settings.apps",
    type: "channel",
    common: {
      name: {
        en: "App settings",
        de: "App-Einstellungen",
        ru: "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F",
        pt: "Defini\xE7\xF5es da aplica\xE7\xE3o",
        nl: "App-instellingen",
        fr: "Param\xE8tres de l'application",
        it: "Impostazioni dell'app",
        es: "Configuraci\xF3n de la aplicaci\xF3n",
        pl: "Ustawienia aplikacji",
        uk: "\u041D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u043D\u043D\u044F \u0434\u043E\u0434\u0430\u0442\u043A\u0430",
        "zh-cn": "App settings"
      }
    },
    native: {}
  },
  {
    _id: "settings.apps.appDurationMs",
    type: "state",
    common: {
      name: {
        en: "App display duration",
        de: "Anzeigedauer der Apps",
        ru: "\u041F\u0440\u043E\u0434\u043E\u043B\u0436\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0434\u0438\u0441\u043F\u043B\u0435\u044F \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F",
        pt: "Dura\xE7\xE3o da exposi\xE7\xE3o do aplicativo",
        nl: "Vertaling:",
        fr: "Dur\xE9e de l'affichage",
        it: "Durata dell'esposizione dell'app",
        es: "Duraci\xF3n de la pantalla",
        pl: "Czas trwania",
        uk: "\u0422\u0440\u0438\u0432\u0430\u043B\u0456\u0441\u0442\u044C \u0432\u0456\u0434\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u043D\u044F \u0434\u043E\u0434\u0430\u0442\u043A\u0430",
        "zh-cn": "\u5EF6\u957F\u671F\u9650"
      },
      type: "number",
      role: "level.timer",
      unit: "ms",
      read: true,
      write: true,
      def: 7e3
    },
    native: {
      settingsKey: "appDurationMs"
    }
  },
  {
    _id: "settings.apps.autoTransition",
    type: "state",
    common: {
      name: {
        en: "Automatic app switching",
        de: "Automatischer App-Wechsel",
        ru: "\u0410\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u0438\u0439 \u043F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0430\u0442\u0435\u043B\u044C \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0439",
        pt: "Comuta\xE7\xE3o autom\xE1tica de aplicativos",
        nl: "Automatische app wisselen",
        fr: "Interrupteur automatique d'application",
        it: "Interruttore automatico dell'app",
        es: "Interruptor autom\xE1tico de aplicaciones",
        pl: "Automatyczne aplikacje prze\u0142\u0105czaj\u0105",
        uk: "\u0410\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u043D\u0435 \u043F\u0435\u0440\u0435\u043C\u0438\u043A\u0430\u043D\u043D\u044F \u0434\u043E\u0434\u0430\u0442\u043A\u0456\u0432",
        "zh-cn": "\u81EA\u52A8\u8F6C\u6362"
      },
      type: "boolean",
      role: "switch",
      read: true,
      write: true
    },
    native: {
      settingsKey: "autoTransition"
    }
  },
  {
    _id: "settings.apps.transitionDurationMs",
    type: "state",
    common: {
      name: {
        en: "Transition duration",
        de: "Dauer des \xDCbergangs",
        ru: "\u0414\u043B\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u043F\u0435\u0440\u0435\u0445\u043E\u0434\u0430",
        pt: "Dura\xE7\xE3o da transi\xE7\xE3o",
        nl: "Duur van de overgang",
        fr: "Dur\xE9e de la transition",
        it: "Durata della transizione",
        es: "Duraci\xF3n de la transici\xF3n",
        pl: "Czas trwania przej\u015Bcia",
        uk: "\u0422\u0440\u0438\u0432\u0430\u043B\u0456\u0441\u0442\u044C \u043F\u0435\u0440\u0435\u0445\u043E\u0434\u0443",
        "zh-cn": "\u8FC7\u6E21\u65F6\u957F"
      },
      type: "number",
      role: "level.timer",
      unit: "ms",
      read: true,
      write: true,
      def: 1e3
    },
    native: {
      settingsKey: "transitionDurationMs"
    }
  },
  {
    _id: "settings.apps.transitionEffect",
    type: "state",
    common: {
      name: {
        en: "App transition effect",
        de: "Effekt bei App-Wechsel",
        ru: "\u042D\u0444\u0444\u0435\u043A\u0442 \u043F\u0435\u0440\u0435\u0445\u043E\u0434\u0430 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F",
        pt: "Aplica\xE7\xE3o efeito de transi\xE7\xE3o",
        nl: "Veranderings effect",
        fr: "Effet de transition",
        it: "Effetto di transizione dell'app",
        es: "Efecto de transici\xF3n de la aplicaci\xF3n",
        pl: "Efekty przej\u015Bciowe",
        uk: "\u0415\u0444\u0435\u043A\u0442 \u043F\u0435\u0440\u0435\u0445\u043E\u0434\u0443 \u0434\u043E\u0434\u0430\u0442\u043A\u0443",
        "zh-cn": "\u8FC7\u6E21\u6548\u679C"
      },
      type: "string",
      role: "state",
      read: true,
      write: true,
      def: "Rain"
    },
    native: {
      settingsKey: "transitionEffect"
    }
  },
  {
    _id: "settings.apps.blockNavigation",
    type: "state",
    common: {
      name: {
        en: "Disable physical buttons",
        de: "Physische Tasten deaktivieren",
        ru: "\u041E\u0442\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0444\u0438\u0437\u0438\u0447\u0435\u0441\u043A\u0438\u0435 \u043A\u043D\u043E\u043F\u043A\u0438",
        pt: "Desativar bot\xF5es f\xEDsicos",
        nl: "Disable fysieke knoppen",
        fr: "D\xE9sactiver les boutons physiques",
        it: "Disattivare i pulsanti fisici",
        es: "Desactivar botones f\xEDsicos",
        pl: "Nieodpowiednie przycisk fizyczny",
        uk: "\u0412\u0456\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u0456 \u0444\u0456\u0437\u0438\u0447\u043D\u0456 \u043A\u043D\u043E\u043F\u043A\u0438",
        "zh-cn": "A. \u6709\u5F62\u4F46\u987F"
      },
      type: "boolean",
      role: "switch",
      read: true,
      write: true,
      def: false
    },
    native: {
      settingsKey: "blockNavigation"
    }
  },
  {
    _id: "settings.datetime",
    type: "channel",
    common: {
      name: {
        en: "Date and time settings",
        de: "Einstellungen f\xFCr Datum und Uhrzeit",
        ru: "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0434\u0430\u0442\u044B \u0438 \u0432\u0440\u0435\u043C\u0435\u043D\u0438",
        pt: "Defini\xE7\xF5es de data e hora",
        nl: "Instellingen voor datum en tijd",
        fr: "R\xE9glages de la date et de l'heure",
        it: "Impostazioni di data e ora",
        es: "Configuraci\xF3n de la fecha y la hora",
        pl: "Ustawienia daty i godziny",
        uk: "\u041D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u043D\u043D\u044F \u0434\u0430\u0442\u0438 \u0442\u0430 \u0447\u0430\u0441\u0443",
        "zh-cn": "Date and time settings"
      }
    },
    native: {}
  },
  {
    _id: "settings.datetime.timeMode",
    type: "state",
    common: {
      name: {
        en: "Style of time app",
        de: "Stil der Zeit App",
        ru: "\u0421\u0442\u0438\u043B\u044C \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F \u0432\u0440\u0435\u043C\u0435\u043D\u0438",
        pt: "Estilo de aplicativo de tempo",
        nl: "Style tijd app",
        fr: "Style de l'application temps",
        it: "Stile di applicazione del tempo",
        es: "Estilo de aplicaci\xF3n de tiempo",
        pl: "Styl czasu",
        uk: "\u0421\u0442\u0438\u043B\u044C \u0434\u043E\u0434\u0430\u0442\u043A\u0430 \u0447\u0430\u0441\u0443",
        "zh-cn": "\u65F6\u95F4\u7684\u9009\u62E9"
      },
      type: "number",
      role: "state",
      read: true,
      write: true,
      def: 1
    },
    native: {
      settingsKey: "timeMode"
    }
  },
  {
    _id: "settings.datetime.time24h",
    type: "state",
    common: {
      name: {
        en: "24h time format",
        de: "24-Stunden-Zeitformat",
        ru: "24-\u0447\u0430\u0441\u043E\u0432\u043E\u0439 \u0444\u043E\u0440\u043C\u0430\u0442 \u0432\u0440\u0435\u043C\u0435\u043D\u0438",
        pt: "Formato de hora de 24 horas",
        nl: "24-uursnotatie",
        fr: "Format d'heure sur 24 heures",
        it: "Formato dell'ora 24 ore",
        es: "Formato de hora de 24 horas",
        pl: "Format czasu 24-godzinny",
        uk: "24-\u0433\u043E\u0434\u0438\u043D\u043D\u0438\u0439 \u0444\u043E\u0440\u043C\u0430\u0442 \u0447\u0430\u0441\u0443",
        "zh-cn": "24h time format"
      },
      type: "boolean",
      role: "switch",
      read: true,
      write: true,
      def: true
    },
    native: {
      settingsKey: "time24h"
    }
  },
  {
    _id: "settings.datetime.timeLeadingZero",
    type: "state",
    common: {
      name: {
        en: "Show leading zero for time",
        de: "F\xFChrende Null bei der Zeit anzeigen",
        ru: "\u041E\u0442\u043E\u0431\u0440\u0430\u0436\u0430\u0442\u044C \u0432\u0435\u0434\u0443\u0449\u0438\u0439 \u043D\u043E\u043B\u044C \u0432 \u043F\u043E\u043A\u0430\u0437\u0430\u043D\u0438\u0438 \u0432\u0440\u0435\u043C\u0435\u043D\u0438",
        pt: "Mostrar o zero \xE0 esquerda na hora",
        nl: "Toon de voorloopnul bij de tijd",
        fr: "Afficher le z\xE9ro initial pour l'heure",
        it: "Mostra lo zero iniziale nell'ora",
        es: "Mostrar el cero inicial en la hora",
        pl: "Wy\u015Bwietlaj zer\u0119 na pocz\u0105tku godziny",
        uk: "\u041F\u043E\u043A\u0430\u0437\u0443\u0432\u0430\u0442\u0438 \u043F\u043E\u0447\u0430\u0442\u043A\u043E\u0432\u0438\u0439 \u043D\u0443\u043B\u044C \u0443 \u043F\u043E\u0437\u043D\u0430\u0447\u0435\u043D\u043D\u0456 \u0447\u0430\u0441\u0443",
        "zh-cn": "Show leading zero for time"
      },
      type: "boolean",
      role: "switch",
      read: true,
      write: true,
      def: true
    },
    native: {
      settingsKey: "timeLeadingZero"
    }
  },
  {
    _id: "settings.datetime.dateShowWeekday",
    type: "state",
    common: {
      name: {
        en: "Display weekday",
        de: "Wochentag anzeigen",
        ru: "\u041E\u0442\u043E\u0431\u0440\u0430\u0436\u0430\u0442\u044C \u0434\u0435\u043D\u044C \u043D\u0435\u0434\u0435\u043B\u0438",
        pt: "Mostrar o dia da semana",
        nl: "Weergave van de weekdag",
        fr: "Afficher le jour de la semaine",
        it: "Visualizza il giorno della settimana",
        es: "Mostrar el d\xEDa de la semana",
        pl: "Wy\u015Bwietl dzie\u0144 tygodnia",
        uk: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u0438 \u0434\u0435\u043D\u044C \u0442\u0438\u0436\u043D\u044F",
        "zh-cn": "Display weekday"
      },
      type: "boolean",
      role: "switch",
      read: true,
      write: true,
      def: true
    },
    native: {
      settingsKey: "dateShowWeekday"
    }
  },
  {
    _id: "settings.datetime.weekdayBar",
    type: "folder",
    common: {
      name: {
        en: "Weekday bar",
        de: "Wochentagsleiste",
        ru: "\u041F\u0430\u043D\u0435\u043B\u044C \u0434\u043D\u0435\u0439 \u043D\u0435\u0434\u0435\u043B\u0438",
        pt: "Barra dos dias da semana",
        nl: "Weekdagbalk",
        fr: "Barre des jours de la semaine",
        it: "Barra dei giorni della settimana",
        es: "Barra de d\xEDas de la semana",
        pl: "Pasek dni tygodnia",
        uk: "\u041F\u0430\u043D\u0435\u043B\u044C \u0434\u043D\u0456\u0432 \u0442\u0438\u0436\u043D\u044F",
        "zh-cn": "\u661F\u671F\u680F"
      }
    },
    native: {}
  },
  {
    _id: "settings.datetime.weekdayBar.activeColor",
    type: "state",
    common: {
      name: {
        en: "Color for active week day",
        de: "Farbe f\xFCr aktiven Wochentag",
        ru: "\u0426\u0432\u0435\u0442 \u0434\u043B\u044F \u0430\u043A\u0442\u0438\u0432\u043D\u043E\u0433\u043E \u0434\u043D\u044F \u043D\u0435\u0434\u0435\u043B\u0438",
        pt: "Cor para o dia da semana ativa",
        nl: "Kleur voor actieve weekdag",
        fr: "Couleur pour une semaine active",
        it: "Colore per il giorno della settimana attiva",
        es: "Color para el d\xEDa de semana activo",
        pl: "Wsp\xF3\u0142za\u0142o\u017Cycielka tygodniowo",
        uk: "\u041A\u043E\u043B\u0456\u0440 \u0434\u043B\u044F \u0430\u043A\u0442\u0438\u0432\u043D\u043E\u0433\u043E \u0442\u0438\u0436\u043D\u044F",
        "zh-cn": "\u79EF\u6781\u5468"
      },
      type: "string",
      role: "level.color.rgb",
      read: true,
      write: true
    },
    native: {
      settingsKey: "weekdayBar.activeColor"
    }
  },
  {
    _id: "settings.datetime.weekdayBar.inactiveColor",
    type: "state",
    common: {
      name: {
        en: "Color for inactive week days",
        de: "Farbe f\xFCr inaktive Wochentage",
        ru: "\u0426\u0432\u0435\u0442 \u0434\u043B\u044F \u043D\u0435\u0430\u043A\u0442\u0438\u0432\u043D\u044B\u0445 \u0434\u043D\u0435\u0439 \u043D\u0435\u0434\u0435\u043B\u0438",
        pt: "Cor para dias semanais inativos",
        nl: "Kleur voor inactieve weken",
        fr: "Couleur pour les jours de semaine inactifs",
        it: "Colore per giorni settimanali inattivi",
        es: "Color para d\xEDas de semana inactivos",
        pl: "Wsp\xF3\u0142za\u0142o\u017Cyciel w nieczynny tydzie\u0144",
        uk: "\u041A\u043E\u043B\u0456\u0440 \u0434\u043B\u044F \u043D\u0435\u0430\u043A\u0442\u0438\u0432\u043D\u0438\u0445 \u0434\u043D\u0456\u0432 \u0442\u0438\u0436\u043D\u044F",
        "zh-cn": "B. \u6D3B\u5468"
      },
      type: "string",
      role: "level.color.rgb",
      read: true,
      write: true
    },
    native: {
      settingsKey: "weekdayBar.inactiveColor"
    }
  },
  {
    _id: "settings.datetime.weekdayBar.weekendActiveColor",
    type: "state",
    common: {
      name: {
        en: "Color for active weekend day",
        de: "Farbe f\xFCr aktiven Tag am Wochenende",
        ru: "\u0426\u0432\u0435\u0442 \u0434\u043B\u044F \u0430\u043A\u0442\u0438\u0432\u043D\u043E\u0433\u043E \u0434\u043D\u044F \u0432\u044B\u0445\u043E\u0434\u043D\u044B\u0445",
        pt: "Cor para um dia de fim de semana ativo",
        nl: "Kleur voor een actieve weekenddag",
        fr: "Couleur pour une journ\xE9e active du week-end",
        it: "Colore per una giornata di weekend all'insegna dell'attivit\xE0",
        es: "Color para un d\xEDa de fin de semana lleno de actividad",
        pl: "Kolor na aktywny dzie\u0144 weekendowy",
        uk: "\u041A\u043E\u043B\u0456\u0440 \u0434\u043B\u044F \u0430\u043A\u0442\u0438\u0432\u043D\u043E\u0433\u043E \u0434\u043D\u044F \u0432\u0438\u0445\u0456\u0434\u043D\u0438\u0445",
        "zh-cn": "Color for active weekend day"
      },
      type: "string",
      role: "level.color.rgb",
      read: true,
      write: true
    },
    native: {
      settingsKey: "weekdayBar.weekendActiveColor"
    }
  },
  {
    _id: "settings.datetime.weekdayBar.weekendInactiveColor",
    type: "state",
    common: {
      name: {
        en: "Color for inactive weekend day",
        de: "Farbe f\xFCr inaktiven Tag am Wochenende",
        ru: "\u0426\u0432\u0435\u0442 \u0434\u043B\u044F \u043D\u0435\u0440\u0430\u0431\u043E\u0447\u0435\u0433\u043E \u0434\u043D\u044F \u0432\u044B\u0445\u043E\u0434\u043D\u044B\u0445",
        pt: "Cor para um dia inativo do fim de semana",
        nl: "Kleur voor een inactieve weekenddag",
        fr: "Couleur pour un jour de week-end non ouvr\xE9",
        it: "Colore per i giorni del fine settimana in cui non si svolge alcuna attivit\xE0",
        es: "Color para los d\xEDas inactivos del fin de semana",
        pl: "Kolor dla dnia weekendowego, w kt\xF3rym nie ma zaj\u0119\u0107",
        uk: "\u041A\u043E\u043B\u0456\u0440 \u0434\u043B\u044F \u0432\u0438\u0445\u0456\u0434\u043D\u043E\u0433\u043E \u0434\u043D\u044F, \u043A\u043E\u043B\u0438 \u0441\u0438\u0441\u0442\u0435\u043C\u0430 \u043D\u0435 \u043F\u0440\u0430\u0446\u044E\u0454",
        "zh-cn": "Color for inactive weekend day"
      },
      type: "string",
      role: "level.color.rgb",
      read: true,
      write: true
    },
    native: {
      settingsKey: "weekdayBar.weekendInactiveColor"
    }
  },
  {
    _id: "settings.datetime.timeColor",
    type: "state",
    common: {
      name: {
        en: "Color of displayed time",
        de: "Farbe der angezeigten Uhrzeit",
        ru: "\u0426\u0432\u0435\u0442 \u043E\u0442\u043E\u0431\u0440\u0430\u0436\u0430\u0435\u043C\u043E\u0433\u043E \u0432\u0440\u0435\u043C\u0435\u043D\u0438",
        pt: "Cor da hora apresentada",
        nl: "Kleur van de weergegeven tijd",
        fr: "Couleur de l'heure affich\xE9e",
        it: "Colore dell'ora visualizzata",
        es: "Color de la hora que se muestra",
        pl: "Kolor wy\u015Bwietlanego czasu",
        uk: "\u041A\u043E\u043B\u0456\u0440 \u0432\u0456\u0434\u043E\u0431\u0440\u0430\u0436\u0443\u0432\u0430\u043D\u043E\u0433\u043E \u0447\u0430\u0441\u0443",
        "zh-cn": "Color of displayed time"
      },
      type: "string",
      role: "level.color.rgb",
      read: true,
      write: true
    },
    native: {
      settingsKey: "timeColor"
    }
  },
  {
    _id: "settings.datetime.dateColor",
    type: "state",
    common: {
      name: {
        en: "Color of displayed date",
        de: "Farbe des angezeigten Datums",
        ru: "\u0426\u0432\u0435\u0442 \u043E\u0442\u043E\u0431\u0440\u0430\u0436\u0430\u0435\u043C\u043E\u0439 \u0434\u0430\u0442\u044B",
        pt: "Cor da data apresentada",
        nl: "Kleur van de weergegeven datum",
        fr: "Couleur de la date affich\xE9e",
        it: "Colore della data visualizzata",
        es: "Color de la fecha que se muestra",
        pl: "Kolor wy\u015Bwietlanej daty",
        uk: "\u041A\u043E\u043B\u0456\u0440 \u0432\u0456\u0434\u043E\u0431\u0440\u0430\u0436\u0443\u0432\u0430\u043D\u043E\u0457 \u0434\u0430\u0442\u0438",
        "zh-cn": "Color of displayed date"
      },
      type: "string",
      role: "level.color.rgb",
      read: true,
      write: true
    },
    native: {
      settingsKey: "dateColor"
    }
  },
  {
    _id: "settings.datetime.calendarHeaderColor",
    type: "state",
    common: {
      name: {
        en: "Calendar header color",
        de: "Kalender Kopffarbe",
        ru: "\u041A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u044C header color",
        pt: "Cor do cabe\xE7alho do calend\xE1rio",
        nl: "Calendar hoofdkleur",
        fr: "Calendrier header color",
        it: "Colore dell'intestazione del calendario",
        es: "Calendario de encabezado color",
        pl: "Kalendarz",
        uk: "\u041A\u043E\u043B\u0456\u0440 \u0433\u043E\u043B\u043E\u0432\u043A\u0438 \u043A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u044F",
        "zh-cn": "\u52A0\u5FB7\xB7\u66FC"
      },
      type: "string",
      role: "level.color.rgb",
      read: true,
      write: true,
      def: "#FF0000"
    },
    native: {
      settingsKey: "calendarHeaderColor"
    }
  },
  {
    _id: "settings.datetime.calendarTextColor",
    type: "state",
    common: {
      name: {
        en: "Calendar text color",
        de: "Kalender Textfarbe",
        ru: "\u041A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u044C \u0442\u0435\u043A\u0441\u0442 \u0446\u0432\u0435\u0442",
        pt: "Cor do texto do calend\xE1rio",
        nl: "Calendar sms kleur",
        fr: "Calendrier texte couleur",
        it: "Colore del testo del calendario",
        es: "Color de texto del calendario",
        pl: "Kalendarz",
        uk: "\u041A\u0430\u043B\u0435\u043D\u0434\u0430\u0440 \u0442\u0435\u043A\u0441\u0442\u043E\u0432\u043E\u0433\u043E \u043A\u043E\u043B\u044C\u043E\u0440\u0443",
        "zh-cn": "\u8BA2\u6B63\u6848\u6587"
      },
      type: "string",
      role: "level.color.rgb",
      read: true,
      write: true,
      def: "#000000"
    },
    native: {
      settingsKey: "calendarTextColor"
    }
  },
  {
    _id: "settings.datetime.calendarBodyColor",
    type: "state",
    common: {
      name: {
        en: "Calendar body color",
        de: "Kalender K\xF6rperfarbe",
        ru: "\u041A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u044C \u0426\u0432\u0435\u0442 \u0442\u0435\u043B\u0430",
        pt: "Cor do corpo do calend\xE1rio",
        nl: "Calendar kleur",
        fr: "Calendrier couleur du corps",
        it: "Colore del corpo del calendario",
        es: "Color del cuerpo del calendario",
        pl: "Koloru cia\u0142a",
        uk: "\u041A\u043E\u043B\u0456\u0440 \u0442\u0456\u043B\u0430 \u043A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u044F",
        "zh-cn": "\u7EDF\u8BA1\u9662"
      },
      type: "string",
      role: "level.color.rgb",
      read: true,
      write: true,
      def: "#FFFFFF"
    },
    native: {
      settingsKey: "calendarBodyColor"
    }
  },
  {
    _id: "settings.text",
    type: "channel",
    common: {
      name: {
        en: "Text settings",
        de: "Texteinstellungen",
        ru: "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0442\u0435\u043A\u0441\u0442\u0430",
        pt: "Defini\xE7\xF5es de texto",
        nl: "Tekstinstellingen",
        fr: "Param\xE8tres de texte",
        it: "Impostazioni del testo",
        es: "Configuraci\xF3n del texto",
        pl: "Ustawienia tekstu",
        uk: "\u041D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u043D\u043D\u044F \u0442\u0435\u043A\u0441\u0442\u0443",
        "zh-cn": "Text settings"
      }
    },
    native: {}
  },
  {
    _id: "settings.text.textColor",
    type: "state",
    common: {
      name: {
        en: "Text color",
        de: "Textfarbe",
        ru: "\u0426\u0432\u0435\u0442 \u0442\u0435\u043A\u0441\u0442\u0430",
        pt: "Cor do texto",
        nl: "Vertaling:",
        fr: "Couleur du texte",
        it: "Colore del testo",
        es: "Color de texto",
        pl: "Kolor tekstowy",
        uk: "\u041A\u043E\u043B\u0456\u0440 \u0442\u0435\u043A\u0441\u0442\u0443",
        "zh-cn": "\u6848\u6587"
      },
      type: "string",
      role: "level.color.rgb",
      read: true,
      write: true
    },
    native: {
      settingsKey: "textColor"
    }
  },
  {
    _id: "settings.text.uppercase",
    type: "state",
    common: {
      name: {
        en: "Show texts in uppercase",
        de: "Texte in Gro\xDFbuchstaben anzeigen",
        ru: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0442\u0435\u043A\u0441\u0442\u044B \u0432 \u0432\u0435\u0440\u0445\u043D\u0435\u043C \u0440\u0435\u0433\u0438\u0441\u0442\u0440\u0435",
        pt: "Mostrar textos em mai\xFAscula",
        nl: "Toon sms'jes in Uppercase",
        fr: "Afficher les textes dans la majuscule",
        it: "Mostra testi in maiuscolo",
        es: "Mostrar textos en may\xFAscula",
        pl: "Teksty w wy\u017Cszych walizkach",
        uk: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u0438 \u0442\u0435\u043A\u0441\u0442\u0438 \u0443 \u0432\u0435\u0440\u0445\u043D\u044C\u043E\u043C\u0443 \u0440\u0435\u0433\u0456\u0441\u0442\u0440\u0443",
        "zh-cn": "\u8BC4 \u6CE8"
      },
      type: "boolean",
      role: "switch",
      read: true,
      write: true,
      def: true
    },
    native: {
      settingsKey: "uppercase"
    }
  },
  {
    _id: "settings.text.scroll",
    type: "folder",
    common: {
      name: {
        en: "Scrolling",
        de: "Scrollen",
        ru: "\u041F\u0440\u043E\u043A\u0440\u0443\u0442\u043A\u0430",
        pt: "Deslocamento",
        nl: "Scrollen",
        fr: "D\xE9filement",
        it: "Scorrimento",
        es: "Desplazamiento",
        pl: "Przewijanie",
        uk: "\u041F\u0440\u043E\u043A\u0440\u0443\u0447\u0443\u0432\u0430\u043D\u043D\u044F",
        "zh-cn": "\u6EDA\u52A8"
      }
    },
    native: {}
  },
  {
    _id: "settings.text.scroll.speed",
    type: "state",
    common: {
      name: {
        en: "Text scrolling speed",
        de: "Textlaufgeschwindigkeit",
        ru: "\u0421\u043A\u043E\u0440\u043E\u0441\u0442\u044C \u043F\u0440\u043E\u043A\u0440\u0443\u0442\u043A\u0438 \u0442\u0435\u043A\u0441\u0442\u0430",
        pt: "Velocidade de rolagem de texto",
        nl: "Vertaling:",
        fr: "Vitesse de d\xE9filement du texte",
        it: "Velocit\xE0 di scorrimento del testo",
        es: "Velocidad de desplazamiento de texto",
        pl: "Szybko\u015B\u0107",
        uk: "\u0428\u0432\u0438\u0434\u043A\u0456\u0441\u0442\u044C \u043F\u0440\u043E\u043A\u0440\u0443\u0447\u0443\u0432\u0430\u043D\u043D\u044F \u0442\u0435\u043A\u0441\u0442\u0443",
        "zh-cn": "\u6848\u6587\u52A0\u901F"
      },
      type: "number",
      role: "level",
      read: true,
      write: true,
      min: 1,
      max: 500,
      unit: "%"
    },
    native: {
      settingsKey: "scroll.speed"
    }
  },
  {
    _id: "settings.sensors",
    type: "channel",
    common: {
      name: {
        en: "Sensor settings",
        de: "Sensoreinstellungen",
        ru: "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0434\u0430\u0442\u0447\u0438\u043A\u0430",
        pt: "Defini\xE7\xF5es do sensor",
        nl: "Sensorinstellingen",
        fr: "Param\xE8tres du capteur",
        it: "Impostazioni del sensore",
        es: "Configuraci\xF3n del sensor",
        pl: "Ustawienia czujnika",
        uk: "\u041D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u043D\u043D\u044F \u0434\u0430\u0442\u0447\u0438\u043A\u0430",
        "zh-cn": "Sensor settings"
      }
    },
    native: {}
  },
  {
    _id: "settings.sensors.temperatureColor",
    type: "state",
    common: {
      name: {
        en: "App color (temperature)",
        de: "App-Farbe (Temperatur)",
        ru: "\u0426\u0432\u0435\u0442 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F (\u0442\u0435\u043C\u043F\u0435\u0440\u0430\u0442\u0443\u0440\u0430)",
        pt: "Cor da aplica\xE7\xE3o (temperatura)",
        nl: "App kleur (temperature)",
        fr: "App couleur (temp\xE9rature)",
        it: "Colore dell'app (temperatura)",
        es: "Color de aplicaci\xF3n (temperatura)",
        pl: "Ubarwienie (temperatura)",
        uk: "\u041A\u043E\u043B\u0456\u0440 \u0434\u043E\u0434\u0430\u0442\u043A\u0430 (\u0442\u0435\u043C\u043F\u0435\u0440\u0430\u0442\u0443\u0440\u0430)",
        "zh-cn": "\u8BC4 \u6CE8"
      },
      type: "string",
      role: "level.color.rgb",
      read: true,
      write: true
    },
    native: {
      settingsKey: "temperatureColor"
    }
  },
  {
    _id: "settings.sensors.humidityColor",
    type: "state",
    common: {
      name: {
        en: "App color (humidity)",
        de: "App-Farbe (Feuchtigkeit)",
        ru: "\u0426\u0432\u0435\u0442 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F (\u0432\u043B\u0430\u0436\u043D\u043E\u0441\u0442\u044C)",
        pt: "Cor do aplicativo (humidity)",
        nl: "App kleur (humidity)",
        fr: "App couleur (humidit\xE9)",
        it: "Colore dell'app (umidit\xE0)",
        es: "Color de aplicaci\xF3n (humididad)",
        pl: "Umiej\u0119tno\u015B\u0107 (ang.)",
        uk: "\u041A\u043E\u043B\u0456\u0440 \u0434\u043E\u0434\u0430\u0442\u043A\u0430 (\u0433\u0443\u043C\u0456\u0434\u043D\u0456\u0441\u0442\u044C)",
        "zh-cn": "\u8BC4 \u6CE8"
      },
      type: "string",
      role: "level.color.rgb",
      read: true,
      write: true
    },
    native: {
      settingsKey: "humidityColor"
    }
  },
  {
    _id: "settings.sensors.batteryColor",
    type: "state",
    common: {
      name: {
        en: "App color (battery)",
        de: "App-Farbe (Batterie)",
        ru: "\u0426\u0432\u0435\u0442 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F (\u0431\u0430\u0442\u0430\u0440\u0435\u0438)",
        pt: "Cor do aplicativo (bateria)",
        nl: "App kleur (battery)",
        fr: "App couleur (batterie)",
        it: "Colore dell'app (batteria)",
        es: "Color de la aplicaci\xF3n (bater\xEDa)",
        pl: "Ubarwienie (pol.)",
        uk: "\u041A\u043E\u043B\u0456\u0440 \u0434\u043E\u0434\u0430\u0442\u043A\u0430 (\u0431\u0430\u0442\u0442\u0435\u0440\u0456\u044F)",
        "zh-cn": "\u9644\u5F55"
      },
      type: "string",
      role: "level.color.rgb",
      read: true,
      write: true
    },
    native: {
      settingsKey: "batteryColor"
    }
  },
  {
    _id: "settings.audio",
    type: "channel",
    common: {
      name: {
        en: "Audio settings",
        de: "Audio-Einstellungen",
        ru: "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u0437\u0432\u0443\u043A\u0430",
        pt: "Defini\xE7\xF5es de \xE1udio",
        nl: "Audio-instellingen",
        fr: "Param\xE8tres audio",
        it: "Impostazioni audio",
        es: "Ajustes de audio",
        pl: "Ustawienia d\u017Awi\u0119ku",
        uk: "\u041D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u043D\u043D\u044F \u0437\u0432\u0443\u043A\u0443",
        "zh-cn": "\u97F3\u9891\u8BBE\u7F6E"
      }
    },
    native: {}
  },
  {
    _id: "settings.audio.volume",
    type: "state",
    common: {
      name: {
        en: "Master volume",
        de: "Master-Lautst\xE4rke",
        ru: "\u041E\u0431\u0449\u0430\u044F \u0433\u0440\u043E\u043C\u043A\u043E\u0441\u0442\u044C (Master)",
        pt: "Volume master",
        nl: "Mastervolume",
        fr: "Volume master",
        it: "Volume master",
        es: "Volumen maestro",
        pl: "G\u0142o\u015Bno\u015B\u0107 g\u0142\xF3wna (Master)",
        uk: "\u0417\u0430\u0433\u0430\u043B\u044C\u043D\u0430 \u0433\u0443\u0447\u043D\u0456\u0441\u0442\u044C (Master)",
        "zh-cn": "\u4E3B\u97F3\u91CF"
      },
      type: "number",
      role: "level.volume",
      read: true,
      write: true,
      min: 0,
      max: 100,
      unit: "%",
      desc: "Master volume (0 = all sounds muted)"
    },
    native: {
      settingsKey: "volume"
    }
  },
  {
    _id: "settings.audio.radioVolume",
    type: "state",
    common: {
      name: {
        en: "Radio volume",
        de: "Radio-Lautst\xE4rke",
        ru: "\u0413\u0440\u043E\u043C\u043A\u043E\u0441\u0442\u044C \u0440\u0430\u0434\u0438\u043E",
        pt: "Volume do r\xE1dio",
        nl: "Radiovolume",
        fr: "Volume radio",
        it: "Volume radio",
        es: "Volumen de radio",
        pl: "G\u0142o\u015Bno\u015B\u0107 radia",
        uk: "\u0413\u0443\u0447\u043D\u0456\u0441\u0442\u044C \u0440\u0430\u0434\u0456\u043E",
        "zh-cn": "\u7535\u53F0\u97F3\u91CF"
      },
      type: "number",
      role: "level.volume",
      read: true,
      write: true,
      min: 0,
      max: 100,
      unit: "%",
      desc: "Share of the master volume for the internet radio (devices with radio only, e.g. TC002)"
    },
    native: {
      settingsKey: "radioVolume"
    }
  },
  {
    _id: "settings.audio.appVolume",
    type: "state",
    common: {
      name: {
        en: "Apps volume",
        de: "Apps-Lautst\xE4rke",
        ru: "\u0413\u0440\u043E\u043C\u043A\u043E\u0441\u0442\u044C \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0439",
        pt: "Volume das apps",
        nl: "Volume apps",
        fr: "Volume des applications",
        it: "Volume app",
        es: "Volumen de apps",
        pl: "G\u0142o\u015Bno\u015B\u0107 aplikacji",
        uk: "\u0413\u0443\u0447\u043D\u0456\u0441\u0442\u044C \u0437\u0430\u0441\u0442\u043E\u0441\u0443\u043D\u043A\u0456\u0432",
        "zh-cn": "\u5E94\u7528\u97F3\u91CF"
      },
      type: "number",
      role: "level.volume",
      read: true,
      write: true,
      min: 0,
      max: 100,
      unit: "%",
      desc: "Share of the master volume for sounds of scripts"
    },
    native: {
      settingsKey: "appVolume"
    }
  },
  {
    _id: "settings.audio.alertVolume",
    type: "state",
    common: {
      name: {
        en: "Alerts volume",
        de: "Alerts-Lautst\xE4rke",
        ru: "\u0413\u0440\u043E\u043C\u043A\u043E\u0441\u0442\u044C \u043E\u043F\u043E\u0432\u0435\u0449\u0435\u043D\u0438\u0439",
        pt: "Volume dos alertas",
        nl: "Volume meldingen",
        fr: "Volume des alertes",
        it: "Volume avvisi",
        es: "Volumen de alertas",
        pl: "G\u0142o\u015Bno\u015B\u0107 alert\xF3w",
        uk: "\u0413\u0443\u0447\u043D\u0456\u0441\u0442\u044C \u0441\u043F\u043E\u0432\u0456\u0449\u0435\u043D\u044C",
        "zh-cn": "\u63D0\u9192\u97F3\u91CF"
      },
      type: "number",
      role: "level.volume",
      read: true,
      write: true,
      min: 0,
      max: 100,
      unit: "%",
      desc: "Share of the master volume for notification sounds, MP3 files and melodies"
    },
    native: {
      settingsKey: "alertVolume"
    }
  },
  {
    _id: "meta",
    type: "channel",
    common: {
      name: {
        en: "Meta information",
        de: "Meta-Informationen",
        ru: "\u041C\u0435\u0442\u0430 \u0438\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u044F",
        pt: "Meta informa\xE7\xE3o",
        nl: "Meta informatie",
        fr: "M\xE9ta-information",
        it: "Meta informazioni",
        es: "Meta informacion",
        pl: "Metainformacje",
        uk: "\u041C\u0435\u0442\u0430",
        "zh-cn": "\u5143\u4FE1\u606F"
      }
    },
    native: {}
  },
  {
    _id: "meta.uid",
    type: "state",
    common: {
      name: {
        en: "UUID",
        de: "UUID",
        ru: "\u0423\u0421\u041B\u041E\u0412\u0418\u042F",
        pt: "UUID",
        nl: "UUID",
        fr: "UUID",
        it: "UU",
        es: "UUID",
        pl: "UUID",
        uk: "\u0423\u0423\u0407\u0414",
        "zh-cn": "UID"
      },
      type: "string",
      role: "text",
      read: true,
      write: false
    },
    native: {}
  },
  {
    _id: "meta.version",
    type: "state",
    common: {
      name: {
        en: "OS Version",
        de: "OS-Version",
        ru: "\u0412\u0435\u0440\u0441\u0438\u044F \u041E\u0421",
        pt: "Vers\xE3o do sistema operacional",
        nl: "OS-versie",
        fr: "Version du syst\xE8me d'exploitation",
        it: "Versione del sistema operativo",
        es: "Versi\xF3n del sistema operativo",
        pl: "Wersja systemu operacyjnego",
        uk: "\u0412\u0435\u0440\u0441\u0456\u044F OS",
        "zh-cn": "\u64CD\u4F5C\u7CFB\u7EDF\u7248\u672C"
      },
      type: "string",
      role: "text",
      read: true,
      write: false
    },
    native: {}
  },
  {
    _id: "meta.boardType",
    type: "state",
    common: {
      name: {
        en: "Hardware type",
        de: "Hardwaretyp",
        ru: "\u0422\u0438\u043F \u0430\u043F\u043F\u0430\u0440\u0430\u0442\u043D\u043E\u0433\u043E \u043E\u0431\u0435\u0441\u043F\u0435\u0447\u0435\u043D\u0438\u044F",
        pt: "Tipo de hardware",
        nl: "Soort hardware",
        fr: "Type de mat\xE9riel",
        it: "Tipo hardware",
        es: "Tipo hardware",
        pl: "Typ sprz\u0119tu",
        uk: "\u0422\u0438\u043F \u0430\u043F\u0430\u0440\u0430\u0442\u043D\u043E\u0433\u043E \u0437\u0430\u0431\u0435\u0437\u043F\u0435\u0447\u0435\u043D\u043D\u044F",
        "zh-cn": "\u786C\u4EF6\u7C7B\u578B"
      },
      type: "string",
      role: "text",
      read: true,
      write: false
    },
    native: {}
  },
  {
    _id: "meta.model",
    type: "state",
    common: {
      name: {
        en: "Model",
        de: "Modell",
        ru: "\u041C\u043E\u0434\u0435\u043B\u044C",
        pt: "Modelo",
        nl: "Model",
        fr: "Mod\xE8le",
        it: "Modello",
        es: "Modelo",
        pl: "Model",
        uk: "\u041C\u043E\u0434\u0435\u043B\u044C",
        "zh-cn": "\u578B\u53F7"
      },
      desc: "Model as shown in the instance configuration, e.g. TC002 (TC001 and other ESP32 devices: ESP32)",
      type: "string",
      role: "text",
      read: true,
      write: false
    },
    native: {}
  },
  {
    _id: "meta.soc",
    type: "state",
    common: {
      name: {
        en: "SoC",
        de: "SoC",
        ru: "SoC",
        pt: "SoC",
        nl: "SoC",
        fr: "SoC",
        it: "SoC",
        es: "SoC",
        pl: "SoC",
        uk: "SoC",
        "zh-cn": "SoC"
      },
      type: "string",
      role: "text",
      read: true,
      write: false
    },
    native: {}
  },
  {
    _id: "device",
    type: "channel",
    common: {
      name: {
        en: "Device",
        de: "Ger\xE4t",
        ru: "\u0423\u0441\u0442\u0440\u043E\u0439\u0441\u0442\u0432\u0430",
        pt: "Dispositivo",
        nl: "Vernietiging",
        fr: "Dispositif",
        it: "Dispositivo",
        es: "Dispositivo",
        pl: "Device",
        uk: "\u041F\u0440\u0438\u0441\u0442\u0440\u043E\u0457",
        "zh-cn": "\u8BC1\u4EBA"
      }
    },
    native: {}
  },
  {
    _id: "device.reboot",
    type: "state",
    common: {
      name: {
        en: "Reboot",
        de: "Neustart",
        ru: "\u041F\u0435\u0440\u0435\u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0430",
        pt: "Reiniciar",
        nl: "Reboot",
        fr: "Reboot",
        it: "Reboot",
        es: "Reboot",
        pl: "Reboot",
        uk: "\u041F\u0435\u0440\u0435\u0437\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0435\u043D\u043D\u044F",
        "zh-cn": "Reboot"
      },
      type: "boolean",
      role: "button",
      read: false,
      write: true
    },
    native: {}
  },
  {
    _id: "device.firmware",
    type: "channel",
    common: {
      name: {
        en: "Firmware",
        de: "Firmware"
      }
    },
    native: {}
  },
  {
    _id: "device.firmware.checkUpdate",
    type: "state",
    common: {
      name: {
        en: "Check for firmware update",
        de: "Nach Firmware-Update suchen"
      },
      type: "boolean",
      role: "button",
      read: false,
      write: true
    },
    native: {}
  },
  {
    _id: "device.firmware.available",
    type: "state",
    common: {
      name: {
        en: "Firmware update available",
        de: "Firmware-Update verf\xFCgbar"
      },
      type: "boolean",
      role: "indicator",
      read: true,
      write: false,
      def: false
    },
    native: {}
  },
  {
    _id: "device.firmware.status",
    type: "state",
    common: {
      name: {
        en: "Firmware update status",
        de: "Status Firmware-Update"
      },
      type: "string",
      role: "text",
      read: true,
      write: false
    },
    native: {}
  },
  {
    _id: "device.firmware.latestVersion",
    type: "state",
    common: {
      name: {
        en: "Latest firmware version",
        de: "Neueste Firmware-Version"
      },
      type: "string",
      role: "text",
      read: true,
      write: false
    },
    native: {}
  },
  {
    _id: "device.firmware.install",
    type: "state",
    common: {
      name: {
        en: "Install firmware update",
        de: "Firmware-Update installieren"
      },
      type: "boolean",
      role: "button",
      read: false,
      write: true
    },
    native: {}
  },
  {
    _id: "device.battery",
    type: "state",
    common: {
      name: {
        en: "Battery",
        de: "Batterie",
        ru: "\u0411\u0430\u0442\u0430\u0440\u0435\u044F",
        pt: "Bateria",
        nl: "Batterij",
        fr: "Batterie",
        it: "Batteria",
        es: "Bater\xEDa",
        pl: "Bateria",
        uk: "\u0410\u043A\u0443\u043C\u0443\u043B\u044F\u0442\u043E\u0440",
        "zh-cn": "\u7535\u6C60"
      },
      type: "number",
      role: "value.battery",
      read: true,
      write: false,
      unit: "%"
    },
    native: {}
  },
  {
    _id: "device.usbPower",
    type: "state",
    common: {
      name: {
        en: "USB power",
        de: "USB-Stromversorgung",
        ru: "\u041F\u0438\u0442\u0430\u043D\u0438\u0435 \u043F\u043E USB",
        pt: "Alimenta\xE7\xE3o USB",
        nl: "USB-voeding",
        fr: "Alimentation USB",
        it: "Alimentazione USB",
        es: "Alimentaci\xF3n USB",
        pl: "Zasilanie USB",
        uk: "\u0416\u0438\u0432\u043B\u0435\u043D\u043D\u044F USB",
        "zh-cn": "USB \u4F9B\u7535"
      },
      desc: "true = connected to USB power (and charging)",
      type: "boolean",
      role: "indicator",
      read: true,
      write: false
    },
    native: {}
  },
  {
    _id: "device.ipAddress",
    type: "state",
    common: {
      name: {
        en: "IP address",
        de: "IP-Adresse",
        ru: "IP \u0430\u0434\u0440\u0435\u0441",
        pt: "Endere\xE7o IP",
        nl: "IP adres",
        fr: "Adresse IP",
        it: "Indirizzo IP",
        es: "Direcci\xF3n IP",
        pl: "Adres IP",
        uk: "IP \u0430\u0434\u0440\u0435\u0441\u0430",
        "zh-cn": "IP\u5730\u5740"
      },
      type: "string",
      role: "info.ip",
      read: true,
      write: false
    },
    native: {}
  },
  {
    _id: "device.wifiSignal",
    type: "state",
    common: {
      name: {
        en: "WiFi signal strength",
        de: "WiFi Signalst\xE4rke",
        ru: "WiFi \u0441\u0438\u043B\u0430 \u0441\u0438\u0433\u043D\u0430\u043B\u0430",
        pt: "Resist\xEAncia ao sinal WiFi",
        nl: "WiFi signaal",
        fr: "Puissance du signal WiFi",
        it: "Resistenza del segnale WiFi",
        es: "Fuerza de se\xF1al WiFi",
        pl: "Si\u0142a WiFi",
        uk: "\u041D\u0430\u0434\u0456\u0439\u043D\u0456\u0441\u0442\u044C \u0441\u0438\u0433\u043D\u0430\u043B\u0443 WiFi",
        "zh-cn": "WiFi\u4FE1\u53F7\u5F3A\u529B"
      },
      type: "number",
      role: "value.rssi",
      read: true,
      write: false,
      unit: "dBm"
    },
    native: {}
  },
  {
    _id: "device.freeRAM",
    type: "state",
    common: {
      name: {
        en: "Available memory",
        de: "Verf\xFCgbarer Speicher",
        ru: "\u0414\u043E\u0441\u0442\u0443\u043F\u043D\u0430\u044F \u043F\u0430\u043C\u044F\u0442\u044C",
        pt: "Mem\xF3ria dispon\xEDvel",
        nl: "Availabel geheugen",
        fr: "M\xE9moire disponible",
        it: "Memoria disponibile",
        es: "Memoria disponible",
        pl: "Pami\u0119\u0107 pami\u0119ciowa",
        uk: "\u0414\u043E\u0441\u0442\u0443\u043F\u043D\u0430 \u043F\u0430\u043C'\u044F\u0442\u044C",
        "zh-cn": "\u73B0\u6709\u8BB0\u5FC6"
      },
      type: "number",
      role: "value",
      read: true,
      write: false,
      unit: "Byte"
    },
    native: {}
  },
  {
    _id: "device.uptime",
    type: "state",
    common: {
      name: {
        en: "Uptime",
        de: "Betriebszeit",
        ru: "Uptime",
        pt: "Tempo de trabalho",
        nl: "Uptime",
        fr: "Heures suppl\xE9mentaires",
        it: "Tempo",
        es: "Hora",
        pl: "Uptime",
        uk: "\u0427\u0430\u0441",
        "zh-cn": "\u65F6\u95F4"
      },
      type: "number",
      role: "value.timer",
      read: true,
      write: false,
      unit: "s"
    },
    native: {}
  },
  {
    _id: "device.sleep",
    type: "state",
    common: {
      name: {
        en: "Sleep mode",
        de: "Schlafmodus",
        ru: "\u0421\u043F\u0430\u043B\u044C\u043D\u044B\u0439 \u0440\u0435\u0436\u0438\u043C",
        pt: "Modo de dormir",
        nl: "Slaapmodus",
        fr: "Mode sommeil",
        it: "Modalit\xE0 sonno",
        es: "Modo de sue\xF1o",
        pl: "Tryb Sleep",
        uk: "\u0420\u0435\u0436\u0438\u043C \u0441\u043D\u0443",
        "zh-cn": "Sleep\u6A21\u5F0F"
      },
      type: "number",
      role: "level.timer.sleep",
      read: true,
      write: true,
      unit: "ms",
      def: 0
    },
    native: {}
  },
  {
    _id: "sensor",
    type: "channel",
    common: {
      name: {
        en: "Sensor",
        de: "Sensor",
        ru: "\u0421\u0435\u043D\u0441\u043E\u0440",
        pt: "Sensor de sensor",
        nl: "Sensor",
        fr: "Senseur",
        it: "Sensore",
        es: "Sensor",
        pl: "Sensor",
        uk: "\u0421\u0442\u0440\u0430\u0445\u0443\u0432\u0430\u043D\u043D\u044F",
        "zh-cn": "\u8BB8\u53EF\u8BC1"
      }
    },
    native: {}
  },
  {
    _id: "sensor.lux",
    type: "state",
    common: {
      name: {
        en: "Light sensor",
        de: "Lichtsensor",
        ru: "\u0414\u0430\u0442\u0447\u0438\u043A \u0441\u0432\u0435\u0442\u0430",
        pt: "Sensor de luz",
        nl: "Licht",
        fr: "Capteur de lumi\xE8re",
        it: "Sensore di luce",
        es: "Sensor de luz",
        pl: "Czujnik \u015Bwietlny",
        uk: "\u0414\u0430\u0442\u0447\u0438\u043A \u0441\u0432\u0456\u0442\u043B\u0430",
        "zh-cn": "\u7167 \u4F20"
      },
      type: "number",
      role: "value.brightness",
      unit: "Lux",
      read: true,
      write: false
    },
    native: {}
  },
  {
    _id: "sensor.temp",
    type: "state",
    common: {
      name: {
        en: "Temperature",
        de: "Temperatur",
        ru: "\u0422\u0435\u043C\u043F\u0435\u0440\u0430\u0442\u0443\u0440\u0430",
        pt: "Temperatura",
        nl: "Temperatuur",
        fr: "Temp\xE9rature",
        it: "Temperatura",
        es: "Temperatura",
        pl: "Temperatura",
        uk: "\u041F\u043E\u0433\u043E\u0434\u0430",
        "zh-cn": "\u6A21\u8303"
      },
      type: "number",
      role: "value.temperature",
      unit: "\xB0C",
      read: true,
      write: false
    },
    native: {}
  },
  {
    _id: "sensor.humidity",
    type: "state",
    common: {
      name: {
        en: "Humidity",
        de: "Luftfeuchtigkeit",
        ru: "\u0412\u043B\u0430\u0436\u043D\u043E\u0441\u0442\u044C",
        pt: "Humidade",
        nl: "Humid",
        fr: "Humidit\xE9",
        it: "Umidit\xE0",
        es: "Humedad",
        pl: "Humity",
        uk: "\u0412\u043E\u043B\u043E\u0433\u0456\u0441\u0442\u044C",
        "zh-cn": "\u6B7B \u60C5"
      },
      type: "number",
      role: "value.humidity",
      unit: "%",
      read: true,
      write: false
    },
    native: {}
  },
  {
    _id: "display",
    type: "channel",
    common: {
      name: {
        en: "Display",
        de: "Anzeige",
        ru: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C",
        pt: "Exposi\xE7\xE3o",
        nl: "Vertaling:",
        fr: "Afficher",
        it: "Visualizza",
        es: "Visualizaci\xF3n",
        pl: "Display",
        uk: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u0438",
        "zh-cn": "\u7F3A\u70B9"
      }
    },
    native: {}
  },
  {
    _id: "display.power",
    type: "state",
    common: {
      name: {
        en: "Display activated",
        de: "Anzeige aktiviert",
        ru: "\u0414\u0438\u0441\u043F\u043B\u0435\u0439 \u0430\u043A\u0442\u0438\u0432\u0438\u0440\u043E\u0432\u0430\u043D",
        pt: "Display ativado",
        nl: "Vertaling:",
        fr: "Affichage activ\xE9",
        it: "Visualizzazione attiva",
        es: "Visualizaci\xF3n activada",
        pl: "Display activated",
        uk: "\u0410\u043A\u0442\u0438\u0432\u0430\u0446\u0456\u044F \u0434\u0438\u0441\u043F\u043B\u0435\u044F",
        "zh-cn": "B. \u5F15\u8D77\u4E89\u8BAE"
      },
      type: "boolean",
      role: "switch",
      read: true,
      write: true,
      def: true
    },
    native: {}
  },
  {
    _id: "display.overlay",
    type: "state",
    common: {
      name: {
        en: "Weather overlay (all apps)",
        de: "Wetter-Overlay (alle Apps)",
        ru: "\u041F\u043E\u0433\u043E\u0434\u043D\u044B\u0439 \u043E\u0432\u0435\u0440\u043B\u0435\u0439 (\u0432\u0441\u0435 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F)",
        pt: "Sobreposi\xE7\xE3o meteorol\xF3gica (todas as apps)",
        nl: "Weeroverlay (alle apps)",
        fr: "Superposition m\xE9t\xE9o (toutes les applications)",
        it: "Overlay meteo (tutte le app)",
        es: "Superposici\xF3n meteorol\xF3gica (todas las apps)",
        pl: "Nak\u0142adka pogodowa (wszystkie aplikacje)",
        uk: "\u041F\u043E\u0433\u043E\u0434\u043D\u0438\u0439 \u043E\u0432\u0435\u0440\u043B\u0435\u0439 (\u0443\u0441\u0456 \u0437\u0430\u0441\u0442\u043E\u0441\u0443\u043D\u043A\u0438)",
        "zh-cn": "\u5929\u6C14\u53E0\u52A0\uFF08\u6240\u6709\u5E94\u7528\uFF09"
      },
      desc: "Global weather overlay on top of all apps (none = off)",
      type: "string",
      role: "state",
      read: true,
      write: true,
      def: "none",
      states: {
        none: "none",
        drizzle: "drizzle",
        frost: "frost",
        rain: "rain",
        snow: "snow",
        storm: "storm",
        thunder: "thunder"
      }
    },
    native: {}
  },
  {
    _id: "display.brightness",
    type: "state",
    common: {
      name: {
        en: "Brightness",
        de: "Helligkeit",
        ru: "\u042F\u0440\u043A\u043E\u0441\u0442\u044C",
        pt: "Brilho",
        nl: "Brightness",
        fr: "Luminosit\xE9",
        it: "Luminosit\xE0",
        es: "Brillo",
        pl: "Brightness",
        uk: "\u042F\u0441\u043A\u0440\u0430\u0432\u0456\u0441\u0442\u044C",
        "zh-cn": "B. \u6743\u5229"
      },
      desc: {
        en: "Change brightness via settings",
        de: "Helligkeit \xE4ndern \xFCber Einstellungen",
        ru: "\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u044F\u0440\u043A\u043E\u0441\u0442\u044C \u0447\u0435\u0440\u0435\u0437 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438",
        pt: "Alterar o brilho atrav\xE9s de configura\xE7\xF5es",
        nl: "Verander de helderheid via de setting",
        fr: "Changer de luminosit\xE9 via les param\xE8tres",
        it: "Cambia luminosit\xE0 tramite le impostazioni",
        es: "Cambiar el brillo mediante la configuraci\xF3n",
        pl: "Zmiana jasno\u015Bci poprzez ustawienie",
        uk: "\u0417\u043C\u0456\u043D\u0430 \u044F\u0441\u043A\u0440\u0430\u0432\u043E\u0441\u0442\u0456 \u0447\u0435\u0440\u0435\u0437 \u043D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u043D\u043D\u044F",
        "zh-cn": "B. \u901A\u8FC7\u73AF\u5883\u6539\u53D8\u5149\u660E"
      },
      type: "number",
      role: "value.brightness",
      read: true,
      write: false
    },
    native: {}
  },
  {
    _id: "display.content",
    type: "state",
    common: {
      name: {
        en: "Content",
        de: "Inhalt",
        ru: "\u0421\u043E\u0434\u0435\u0440\u0436\u0430\u043D\u0438\u0435",
        pt: "Conte\xFAdo",
        nl: "Content",
        fr: "Table des mati\xE8res",
        it: "Contenuto",
        es: "\xCDndice",
        pl: "Konfrontacja",
        uk: "\u0417\u043C\u0456\u0441\u0442",
        "zh-cn": "\u5185\u5BB9"
      },
      desc: {
        en: "Screen content as SVG graphic",
        de: "Bildschirminhalt als SVG Grafik",
        ru: "\u0421\u043E\u0434\u0435\u0440\u0436\u0430\u043D\u0438\u0435 \u044D\u043A\u0440\u0430\u043D\u0430 \u043A\u0430\u043A SVG Graphic",
        pt: "Conte\xFAdo da tela como gr\xE1fico SVG",
        nl: "Screen inhoud van SVG grafiek",
        fr: "Contenu \xE9cran comme graphique SVG",
        it: "Contenuto della schermata come grafica SVG",
        es: "Contenido de pantalla como gr\xE1fico SVG",
        pl: "Zawarto\u015B\u0107 ekranu jako SVG",
        uk: "\u0417\u043C\u0456\u0441\u0442 \u0435\u043A\u0440\u0430\u043D\u0443 \u044F\u043A SVG \u0433\u0440\u0430\u0444\u0456\u043A\u0430",
        "zh-cn": "SVG\u56FE"
      },
      type: "string",
      role: "html",
      read: true,
      write: false
    },
    native: {}
  },
  {
    _id: "display.moodlight",
    type: "channel",
    common: {
      name: {
        en: "Mood light",
        de: "Stimmungslicht",
        ru: "\u041D\u0430\u0441\u0442\u0440\u043E\u0435\u043D\u0438\u0435 \u0441\u0432\u0435\u0442\u0430",
        pt: "Luz de umidade",
        nl: "Stemmingslicht",
        fr: "Lumi\xE8re d'ambiance",
        it: "Luce del fango",
        es: "Luz ambiental",
        pl: "\u015Awiat\u0142o nastroju",
        uk: "\u041C\u0443\u0434\u0440\u0438\u0439 \u0441\u0432\u0456\u0442\u043B\u043E",
        "zh-cn": "\u6C34"
      }
    },
    native: {}
  },
  {
    _id: "display.moodlight.active",
    type: "state",
    common: {
      name: {
        en: "Active",
        de: "Aktiv",
        ru: "\u0410\u043A\u0442\u0438\u0432\u043D\u043E",
        pt: "Activo",
        nl: "Active",
        fr: "Active",
        it: "Attivo",
        es: "Activo",
        pl: "Aktywny",
        uk: "\u0410\u043A\u0442\u0438\u0432\u043D\u0438\u0439",
        "zh-cn": "\u7CBE\u7B97\u5E08"
      },
      type: "boolean",
      role: "switch",
      read: true,
      write: true,
      def: false
    },
    native: {}
  },
  {
    _id: "display.moodlight.brightness",
    type: "state",
    common: {
      name: {
        en: "Brightness",
        de: "Helligkeit",
        ru: "\u042F\u0440\u043A\u043E\u0441\u0442\u044C",
        pt: "Brilho",
        nl: "Brightness",
        fr: "Luminosit\xE9",
        it: "Luminosit\xE0",
        es: "Brillo",
        pl: "Brightness",
        uk: "\u042F\u0441\u043A\u0440\u0430\u0432\u0456\u0441\u0442\u044C",
        "zh-cn": "B. \u6743\u5229"
      },
      type: "number",
      role: "level.brightness",
      read: true,
      write: true,
      def: 0,
      min: 0
    },
    native: {}
  },
  {
    _id: "display.moodlight.color",
    type: "state",
    common: {
      name: {
        en: "Color",
        de: "Farbe",
        ru: "\u0426\u0432\u0435\u0442",
        pt: "Cor",
        nl: "Color",
        fr: "Couleur",
        it: "Colore",
        es: "Color",
        pl: "Color",
        uk: "\u041A\u043E\u043B\u0456\u0440",
        "zh-cn": "\u79D1 \u6CD5 \u5F8B"
      },
      type: "string",
      role: "level.color.rgb",
      read: true,
      write: true,
      def: "#FF0000"
    },
    native: {}
  },
  {
    _id: "apps",
    type: "channel",
    common: {
      name: {
        en: "Apps",
        de: "Apps",
        ru: "\u041F\u0440\u043E\u0433\u0440\u0430\u043C\u043C\u044B",
        pt: "Apps",
        nl: "Apps",
        fr: "applications",
        it: "App",
        es: "Aplicaciones",
        pl: "Aplikacje",
        uk: "\u041F\u0440\u043E\u0433\u0440\u0430\u043C\u0438",
        "zh-cn": "\u5E94\u7528"
      }
    },
    native: {}
  },
  {
    _id: "apps.next",
    type: "state",
    common: {
      name: {
        en: "Next App",
        de: "N\xE4chste App",
        ru: "\u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u0435 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435",
        pt: "Pr\xF3ximo aplicativo",
        nl: "Volgende app",
        fr: "Application suivante",
        it: "App successiva",
        es: "Siguiente aplicaci\xF3n",
        pl: "Nast\u0119pna aplikacja",
        uk: "\u0414\u043E\u0434\u0430\u0442\u043E\u043A",
        "zh-cn": "\u4E0B\u4E00\u4E2A\u5E94\u7528"
      },
      type: "boolean",
      role: "button",
      read: false,
      write: true
    },
    native: {}
  },
  {
    _id: "apps.prev",
    type: "state",
    common: {
      name: {
        en: "Previous App",
        de: "Vorherige App",
        ru: "\u041F\u0440\u0435\u0434\u044B\u0434\u0443\u0449\u0435\u0435 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435",
        pt: "App anterior",
        nl: "Vorige app",
        fr: "Application pr\xE9c\xE9dente",
        it: "App precedente",
        es: "Aplicaci\xF3n anterior",
        pl: "Poprzednia aplikacja",
        uk: "\u041F\u043E\u043F\u0435\u0440\u0435\u0434\u043D\u0456\u0439 \u0434\u043E\u0434\u0430\u0442\u043E\u043A",
        "zh-cn": "\u4E0A\u4E00\u4E2A\u5E94\u7528"
      },
      type: "boolean",
      role: "button",
      read: false,
      write: true
    },
    native: {}
  },
  {
    _id: "audio",
    type: "channel",
    common: {
      name: {
        en: "Audio features",
        de: "Audiofunktionen",
        ru: "\u0424\u0443\u043D\u043A\u0446\u0438\u0438 \u0430\u0443\u0434\u0438\u043E",
        pt: "Fun\xE7\xF5es \xE1udio",
        nl: "Audiofuncties",
        fr: "Fonctions audio",
        it: "Funzioni audio",
        es: "Funciones de audio",
        pl: "Funkcje audio",
        uk: "\u0424\u0443\u043D\u043A\u0446\u0456\u0457 \u0430\u0443\u0434\u0456\u043E",
        "zh-cn": "\u97F3\u9891\u529F\u80FD"
      }
    },
    native: {}
  },
  {
    _id: "indicator",
    type: "channel",
    common: {
      name: {
        en: "Indicator",
        de: "Indikator",
        ru: "\u0418\u043D\u0434\u0438\u043A\u0430\u0442\u043E\u0440",
        pt: "Indicador",
        nl: "Indicator",
        fr: "Indicateur",
        it: "Indicatore",
        es: "Indicador",
        pl: "Indicator",
        uk: "\u0406\u043D\u0434\u0438\u043A\u0430\u0442\u043E\u0440",
        "zh-cn": "\u8BC4 \u6CE8"
      }
    },
    native: {}
  },
  {
    _id: "indicator.1",
    type: "channel",
    common: {
      name: {
        en: "Indicator",
        de: "Indikator",
        ru: "\u0418\u043D\u0434\u0438\u043A\u0430\u0442\u043E\u0440",
        pt: "Indicador",
        nl: "Indicator",
        fr: "Indicateur",
        it: "Indicatore",
        es: "Indicador",
        pl: "Indicator",
        uk: "\u0406\u043D\u0434\u0438\u043A\u0430\u0442\u043E\u0440",
        "zh-cn": "\u8BC4 \u6CE8"
      },
      desc: {
        en: "Top right corner",
        de: "Rechts oben",
        ru: "\u0412\u0435\u0440\u0445\u043D\u0438\u0439 \u043F\u0440\u0430\u0432\u044B\u0439 \u0443\u0433\u043E\u043B",
        pt: "Canto superior direito",
        nl: "Bovenste hoek",
        fr: "Coin sup\xE9rieur droit",
        it: "Angolo in alto a destra",
        es: "Esquina superior derecha",
        pl: "Top",
        uk: "\u0422\u043E\u043F \u043F\u0440\u0430\u0432\u0438\u0439 \u043A\u0443\u0442",
        "zh-cn": "\u6B63\u786E\u7684\u89D2\u843D"
      }
    },
    native: {}
  },
  {
    _id: "indicator.1.active",
    type: "state",
    common: {
      name: {
        en: "Active",
        de: "Aktiv",
        ru: "\u0410\u043A\u0442\u0438\u0432\u043D\u043E",
        pt: "Activo",
        nl: "Active",
        fr: "Active",
        it: "Attivo",
        es: "Activo",
        pl: "Aktywny",
        uk: "\u0410\u043A\u0442\u0438\u0432\u043D\u0438\u0439",
        "zh-cn": "\u7CBE\u7B97\u5E08"
      },
      type: "boolean",
      role: "switch",
      read: true,
      write: true,
      def: false
    },
    native: {}
  },
  {
    _id: "indicator.1.blink",
    type: "state",
    common: {
      name: {
        en: "Blink interval",
        de: "Blink-Intervall",
        ru: "\u0418\u043D\u0442\u0435\u0440\u0432\u0430\u043B Blink",
        pt: "Intervalo de Blink",
        nl: "Blink interval",
        fr: "Intervalle de liaison",
        it: "Intervallo di collegamento",
        es: "Intervalo de enlace",
        pl: "Blink interval",
        uk: "\u041F\u0440\u043E\u043C\u0456\u0436\u043E\u043A Blink",
        "zh-cn": "B. \u8054\u7CFB"
      },
      type: "number",
      role: "level.timer",
      unit: "ms",
      read: true,
      write: true,
      def: 0,
      min: 0
    },
    native: {}
  },
  {
    _id: "indicator.1.fade",
    type: "state",
    common: {
      name: {
        en: "Fade interval",
        de: "Fade-Intervall",
        ru: "Fade \u0438\u043D\u0442\u0435\u0440\u0432\u0430\u043B",
        pt: "Intervalo de destino",
        nl: "Vertaling:",
        fr: "Intervalle de Fade",
        it: "Intervallo fascio",
        es: "Intervalo de fracaso",
        pl: "Przedzia\u0142 Fade",
        uk: "\u041F\u0440\u043E\u043C\u0456\u0436\u043E\u043A \u0434\u0456\u0457",
        "zh-cn": "\u95F4\u9694"
      },
      type: "number",
      role: "level.timer",
      unit: "ms",
      read: true,
      write: true,
      def: 0,
      min: 0
    },
    native: {}
  },
  {
    _id: "indicator.1.color",
    type: "state",
    common: {
      name: {
        en: "Color",
        de: "Farbe",
        ru: "\u0426\u0432\u0435\u0442",
        pt: "Cor",
        nl: "Color",
        fr: "Couleur",
        it: "Colore",
        es: "Color",
        pl: "Color",
        uk: "\u041A\u043E\u043B\u0456\u0440",
        "zh-cn": "\u79D1 \u6CD5 \u5F8B"
      },
      type: "string",
      role: "level.color.rgb",
      read: true,
      write: true,
      def: "#FF0000"
    },
    native: {}
  },
  {
    _id: "indicator.2",
    type: "channel",
    common: {
      name: {
        en: "Indicator",
        de: "Indikator",
        ru: "\u0418\u043D\u0434\u0438\u043A\u0430\u0442\u043E\u0440",
        pt: "Indicador",
        nl: "Indicator",
        fr: "Indicateur",
        it: "Indicatore",
        es: "Indicador",
        pl: "Indicator",
        uk: "\u0406\u043D\u0434\u0438\u043A\u0430\u0442\u043E\u0440",
        "zh-cn": "\u8BC4 \u6CE8"
      },
      desc: {
        en: "Right side",
        de: "Rechte Seite",
        ru: "\u041F\u0440\u0430\u0432\u0430\u044F \u0441\u0442\u043E\u0440\u043E\u043D\u0430",
        pt: "Do lado direito",
        nl: "Rechts",
        fr: "C\xF4t\xE9 droit",
        it: "Lato destro",
        es: "El lado derecho",
        pl: "Strona internetowa",
        uk: "\u041F\u0440\u0430\u0432\u043E\u0432\u0430 \u0441\u0442\u043E\u0440\u043E\u043D\u0430",
        "zh-cn": "\u6743\u5229\u65B9\u9762"
      }
    },
    native: {}
  },
  {
    _id: "indicator.2.active",
    type: "state",
    common: {
      name: {
        en: "Active",
        de: "Aktiv",
        ru: "\u0410\u043A\u0442\u0438\u0432\u043D\u043E",
        pt: "Activo",
        nl: "Active",
        fr: "Active",
        it: "Attivo",
        es: "Activo",
        pl: "Aktywny",
        uk: "\u0410\u043A\u0442\u0438\u0432\u043D\u0438\u0439",
        "zh-cn": "\u7CBE\u7B97\u5E08"
      },
      type: "boolean",
      role: "switch",
      read: true,
      write: true,
      def: false
    },
    native: {}
  },
  {
    _id: "indicator.2.blink",
    type: "state",
    common: {
      name: {
        en: "Blink interval",
        de: "Blink-Intervall",
        ru: "\u0418\u043D\u0442\u0435\u0440\u0432\u0430\u043B Blink",
        pt: "Intervalo de Blink",
        nl: "Blink interval",
        fr: "Intervalle de liaison",
        it: "Intervallo di collegamento",
        es: "Intervalo de enlace",
        pl: "Blink interval",
        uk: "\u041F\u0440\u043E\u043C\u0456\u0436\u043E\u043A Blink",
        "zh-cn": "B. \u8054\u7CFB"
      },
      type: "number",
      role: "level.timer",
      unit: "ms",
      read: true,
      write: true,
      def: 0,
      min: 0
    },
    native: {}
  },
  {
    _id: "indicator.2.fade",
    type: "state",
    common: {
      name: {
        en: "Fade interval",
        de: "Fade-Intervall",
        ru: "Fade \u0438\u043D\u0442\u0435\u0440\u0432\u0430\u043B",
        pt: "Intervalo de destino",
        nl: "Vertaling:",
        fr: "Intervalle de Fade",
        it: "Intervallo fascio",
        es: "Intervalo de fracaso",
        pl: "Przedzia\u0142 Fade",
        uk: "\u041F\u0440\u043E\u043C\u0456\u0436\u043E\u043A \u0434\u0456\u0457",
        "zh-cn": "\u95F4\u9694"
      },
      type: "number",
      role: "level.timer",
      unit: "ms",
      read: true,
      write: true,
      def: 0,
      min: 0
    },
    native: {}
  },
  {
    _id: "indicator.2.color",
    type: "state",
    common: {
      name: {
        en: "Color",
        de: "Farbe",
        ru: "\u0426\u0432\u0435\u0442",
        pt: "Cor",
        nl: "Color",
        fr: "Couleur",
        it: "Colore",
        es: "Color",
        pl: "Color",
        uk: "\u041A\u043E\u043B\u0456\u0440",
        "zh-cn": "\u79D1 \u6CD5 \u5F8B"
      },
      type: "string",
      role: "level.color.rgb",
      read: true,
      write: true,
      def: "#FF0000"
    },
    native: {}
  },
  {
    _id: "indicator.3",
    type: "channel",
    common: {
      name: {
        en: "Indicator",
        de: "Indikator",
        ru: "\u0418\u043D\u0434\u0438\u043A\u0430\u0442\u043E\u0440",
        pt: "Indicador",
        nl: "Indicator",
        fr: "Indicateur",
        it: "Indicatore",
        es: "Indicador",
        pl: "Indicator",
        uk: "\u0406\u043D\u0434\u0438\u043A\u0430\u0442\u043E\u0440",
        "zh-cn": "\u8BC4 \u6CE8"
      },
      desc: {
        en: "Bottom right corner",
        de: "Rechts unten",
        ru: "\u041D\u0438\u0436\u043D\u0438\u0439 \u043F\u0440\u0430\u0432\u044B\u0439 \u0443\u0433\u043E\u043B",
        pt: "Canto inferior direito",
        nl: "Bottom rechter hoek",
        fr: "Bottom right corner",
        it: "Angolo inferiore destro",
        es: "Bottom right corner",
        pl: "Bottom right",
        uk: "\u041F\u0456\u0434\u0441\u0443\u043C\u043E\u043A \u043F\u0440\u0430\u0432\u0438\u0439 \u043A\u0443\u0442",
        "zh-cn": "Bottom\u6743\u89D2"
      }
    },
    native: {}
  },
  {
    _id: "indicator.3.active",
    type: "state",
    common: {
      name: {
        en: "Active",
        de: "Aktiv",
        ru: "\u0410\u043A\u0442\u0438\u0432\u043D\u043E",
        pt: "Activo",
        nl: "Active",
        fr: "Active",
        it: "Attivo",
        es: "Activo",
        pl: "Aktywny",
        uk: "\u0410\u043A\u0442\u0438\u0432\u043D\u0438\u0439",
        "zh-cn": "\u7CBE\u7B97\u5E08"
      },
      type: "boolean",
      role: "switch",
      read: true,
      write: true,
      def: false
    },
    native: {}
  },
  {
    _id: "indicator.3.blink",
    type: "state",
    common: {
      name: {
        en: "Blink interval",
        de: "Blink-Intervall",
        ru: "\u0418\u043D\u0442\u0435\u0440\u0432\u0430\u043B Blink",
        pt: "Intervalo de Blink",
        nl: "Blink interval",
        fr: "Intervalle de liaison",
        it: "Intervallo di collegamento",
        es: "Intervalo de enlace",
        pl: "Blink interval",
        uk: "\u041F\u0440\u043E\u043C\u0456\u0436\u043E\u043A Blink",
        "zh-cn": "B. \u8054\u7CFB"
      },
      type: "number",
      role: "level.timer",
      unit: "ms",
      read: true,
      write: true,
      def: 0,
      min: 0
    },
    native: {}
  },
  {
    _id: "indicator.3.fade",
    type: "state",
    common: {
      name: {
        en: "Fade interval",
        de: "Fade-Intervall",
        ru: "Fade \u0438\u043D\u0442\u0435\u0440\u0432\u0430\u043B",
        pt: "Intervalo de destino",
        nl: "Vertaling:",
        fr: "Intervalle de Fade",
        it: "Intervallo fascio",
        es: "Intervalo de fracaso",
        pl: "Przedzia\u0142 Fade",
        uk: "\u041F\u0440\u043E\u043C\u0456\u0436\u043E\u043A \u0434\u0456\u0457",
        "zh-cn": "\u95F4\u9694"
      },
      type: "number",
      role: "level.timer",
      unit: "ms",
      read: true,
      write: true,
      def: 0,
      min: 0
    },
    native: {}
  },
  {
    _id: "indicator.3.color",
    type: "state",
    common: {
      name: {
        en: "Color",
        de: "Farbe",
        ru: "\u0426\u0432\u0435\u0442",
        pt: "Cor",
        nl: "Color",
        fr: "Couleur",
        it: "Colore",
        es: "Color",
        pl: "Color",
        uk: "\u041A\u043E\u043B\u0456\u0440",
        "zh-cn": "\u79D1 \u6CD5 \u5F8B"
      },
      type: "string",
      role: "level.color.rgb",
      read: true,
      write: true,
      def: "#FF0000"
    },
    native: {}
  },
  {
    _id: "notification",
    type: "channel",
    common: {
      name: {
        en: "Notification",
        de: "Benachrichtigung",
        ru: "\u0423\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u0435",
        pt: "Notifica\xE7\xE3o",
        nl: "Kennisgeving",
        fr: "Notification",
        it: "Notifica",
        es: "Notificaci\xF3n",
        pl: "Powiadomienie",
        uk: "\u041F\u043E\u0432\u0456\u0434\u043E\u043C\u043B\u0435\u043D\u043D\u044F",
        "zh-cn": "\u901A\u77E5"
      }
    },
    native: {}
  },
  {
    _id: "notification.dismiss",
    type: "state",
    common: {
      name: {
        en: "Dismiss messages",
        de: "L\xF6schen von Nachrichten",
        ru: "\u041E\u0442\u0437\u044B\u0432\u044B",
        pt: "Mensagens dismissas",
        nl: "Berichten verwerpen",
        fr: "Rejeter les messages",
        it: "Ricevi messaggi",
        es: "Desestimar los mensajes",
        pl: "Odrzu\u0107 wiadomo\u015Bci",
        uk: "\u0412\u0438\u0434\u0430\u043B\u0435\u043D\u043D\u044F \u043F\u043E\u0432\u0456\u0434\u043E\u043C\u043B\u0435\u043D\u044C",
        "zh-cn": "\u89E3\u804C\u4FE1\u606F"
      },
      type: "boolean",
      role: "button",
      read: false,
      write: true
    },
    native: {}
  },
  {
    _id: "notification.app",
    type: "state",
    common: {
      name: {
        en: "Show app as notification (name of an app with layout)",
        de: "App als Benachrichtigung zeigen (Name einer App mit Layout)",
        ru: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u043A\u0430\u043A \u0443\u0432\u0435\u0434\u043E\u043C\u043B\u0435\u043D\u0438\u0435 (\u0438\u043C\u044F \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u044F \u0441 \u043C\u0430\u043A\u0435\u0442\u043E\u043C)",
        pt: "Mostrar aplica\xE7\xE3o como notifica\xE7\xE3o (nome de uma aplica\xE7\xE3o com layout)",
        nl: "App als melding tonen (naam van een app met lay-out)",
        fr: "Afficher l'application comme notification (nom d'une application avec mise en page)",
        it: "Mostra l'app come notifica (nome di un'app con layout)",
        es: "Mostrar la aplicaci\xF3n como notificaci\xF3n (nombre de una aplicaci\xF3n con dise\xF1o)",
        pl: "Poka\u017C aplikacj\u0119 jako powiadomienie (nazwa aplikacji z uk\u0142adem)",
        uk: "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u0438 \u0437\u0430\u0441\u0442\u043E\u0441\u0443\u043D\u043E\u043A \u044F\u043A \u0441\u043F\u043E\u0432\u0456\u0449\u0435\u043D\u043D\u044F (\u043D\u0430\u0437\u0432\u0430 \u0437\u0430\u0441\u0442\u043E\u0441\u0443\u043D\u043A\u0443 \u0437 \u043C\u0430\u043A\u0435\u0442\u043E\u043C)",
        "zh-cn": "\u5C06\u5E94\u7528\u663E\u793A\u4E3A\u901A\u77E5\uFF08\u5E26\u5E03\u5C40\u7684\u5E94\u7528\u540D\u79F0\uFF09"
      },
      type: "string",
      role: "text",
      read: true,
      write: true,
      def: ""
    },
    native: {}
  }
];
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  DEVICE_OBJECTS
});
//# sourceMappingURL=device-objects.js.map
