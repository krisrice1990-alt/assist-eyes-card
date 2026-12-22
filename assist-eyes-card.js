/*
 * Assist Eyes Card
 * A Home Assistant Lovelace card: animated eyes drawn in code (SVG + CSS),
 * driven by an assist_satellite entity. Single file, no external assets.
 * Optional extras (all off by default): timer countdown ring, music
 * equalizer eyes, eye styles, colour per state, full-screen pop-up,
 * alert eyes, night dim, tap/hold/double-tap actions, room name label,
 * mute overlay, weather eyes, auto-sleep, arrival greeting, mouth +
 * expressions, clock + now playing, event bridge, holiday themes,
 * follow-touch gaze, pet-it hearts, saveable settings presets,
 * 16 languages and per-country holiday calendars.
 * Holiday artwork: Twemoji graphics © Twitter, Inc and other
 * contributors, licensed CC-BY 4.0
 * (https://creativecommons.org/licenses/by/4.0/), via
 * https://github.com/jdecked/twemoji — embedded and repositioned.
 * MIT licence — see LICENSE.
 */
'use strict';

/* ------------------------------------------------------------------ */
/* Pure logic (also exported for Node tests)                           */
/* ------------------------------------------------------------------ */

const ASSIST_EYES_VERSION = '0.2.1';

const ASSIST_EYES_STATES = ['idle', 'listening', 'processing', 'responding', 'unavailable'];

// Higher wins when several satellites are configured.
const ASSIST_EYES_PRIORITY = {
  unavailable: 0,
  idle: 1,
  processing: 2,
  listening: 3,
  responding: 4,
};

// Satellite states that count as "the voice assistant is busy". These win
// over alert and music eyes.
const ASSIST_EYES_ACTIVE_STATES = ['listening', 'processing', 'responding'];

const ASSIST_EYES_LABELS = {
  idle: 'Idle',
  listening: 'Listening',
  processing: 'Thinking',
  responding: 'Speaking',
  unavailable: 'Offline',
  music: 'Music',
  alert: 'Alert',
  event: 'Message',
  greeting: 'Welcome home',
  weather: 'Weather',
  sleep: 'Sleeping',
};

/* --- i18n strings (generated table; English is the fallback) --- */
const ASSIST_EYES_I18N = {
  en: {
    action_more_info: "More info", action_navigate: "Go to dashboard page", action_none: "Do nothing",
    action_path_hint: "Path is only used for \"Go to dashboard page\". It must start with / and stay inside Home Assistant.", alert: "Alert", alert_entity: "Alert entity (doorbell, motion, alarm…)",
    alert_hint: "Shows the entity name. Listening/thinking/speaking still win; alert beats music and idle.", alert_toggle: "Flash red when an alert entity is on", background: "Background",
    bg_card: "Card", bg_transparent: "Transparent", blink_speed: "Blink speed",
    builtin_presets: "Built-in presets", clock_date: "Include the date", clock_hint: "Song title uses the Music eyes media player. Long titles scroll (unless reduced motion is on).",
    clock_toggle: "Show the time under the eyes", colour_blue: "Blue", colour_green: "Green",
    colour_light: "Light", colour_purple: "Purple", colour_sepia: "Sepia",
    colour_theme: "Theme", country: "Country", country_auto: "Auto (Home Assistant country)",
    country_hint: "Auto follows your Home Assistant country. Holiday themes follow this country's calendar.", country_hint2: "International uses widely celebrated holidays only.", days: "days",
    delete: "Delete", demo_toggle: "Demo mode (cycles states, ignores satellite)", dim_idle: "Dim when idle",
    double_tap: "Double tap", event: "Message", event_hint: "Fire this event from an automation with message / expression / color data. See the README example.",
    event_lasts: "Message lasts", event_toggle: "Let automations put a message on the eyes", event_type: "Event type",
    expressions_toggle: "Show expression brows (happy / alert / sad)", extra_sat_hint: "Most active satellite wins: speaking, then listening, then thinking.", extra_satellites: "Extra satellites (comma separated, optional)",
    eye_colour: "Eye colour", eye_style: "Eye style", follow_toggle: "Eyes follow your finger / cursor",
    glow: "Glow", greeting: "Welcome home", greeting_entity: "Person / device tracker",
    greeting_hint: "Greets on the change to home — not on first load.", greeting_lasts: "Greeting lasts", greeting_name: "Welcome home, {name}!",
    greeting_text: "Greeting text (optional)", greeting_text_hint: "Empty = \"Welcome home, <name>!\"", greeting_toggle: "Happy eyes when someone comes home",
    hide_idle: "Hide when idle", hol_auto: "Auto — changes automatically on each holiday", hol_birthday: "Birthday",
    hol_canada_day: "Canada Day", hol_celebration: "Celebration", hol_christmas: "Christmas",
    hol_easter: "Easter", hol_halloween: "Halloween", hol_manual: "{name} (manual)",
    hol_new_year: "New Year", hol_off: "Off", hol_st_patricks: "St Patrick's Day",
    hol_summer: "Summer sun", hol_thanksgiving: "Thanksgiving", hol_valentines: "Valentine's Day",
    hol_winter: "Winter snow", hold: "Hold (long press)", holiday_hint: "Off = normal eyes (the default). Auto = the theme changes automatically on each holiday in your country, stays on for the whole holiday, then goes back to your own colour/style/settings exactly as you set them. Or pick any single holiday yourself — a manual pick stays until you change it. Birthday is manual only.",
    holiday_label: "Holiday theme", idle: "Idle", international: "International",
    label_text: "Label text (optional, overrides state label)", language: "Language", language_auto: "Auto (Home Assistant language)",
    language_hint: "Auto follows your Home Assistant language. Pick a language to force it.", large: "Large", lead_days: "Auto: start this many days before each holiday",
    lead_hint: "0 = only on the holiday itself. 7 = a week of build-up (the default). 30 = a whole month.", listening: "Listening", load: "Load",
    look_around: "Look around when idle", media_player: "Media player", medium: "Medium",
    minutes_idle: "minutes idle", mouth_hint: "The speaking mouth already shows while responding; these add the rest of the face.", mouth_toggle: "Show a mouth (smile, talking, sad, flat)",
    music: "Music", music_hint: "Only while the satellite is idle — voice always wins.", music_toggle: "Dance with equalizer bars while music plays",
    mute_entity: "Mute entity (switch / binary sensor / input boolean)", mute_hint: "On = muted. Shows over any satellite state.", mute_label_toggle: "Show \"Muted\" label",
    mute_toggle: "Show muted slash + badge when the mic is muted", muted: "Muted", night_brightness: "Night brightness",
    night_end: "Night ends", night_hint: "Overnight windows work, e.g. 22:00 to 07:00.", night_start: "Night starts",
    night_toggle: "Dim the eyes at night", no_presets: "No saved presets yet. Set the eyes up how you like them, name it above, and save.", now_playing_toggle: "Show song title + artist while playing",
    offline: "Offline", peek_every: "Peek every", peek_lasts: "Peek lasts",
    pet_toggle: "Pet it: tap for happy blink + hearts", popup_hint: "For wall tablets. The overlay only shows while the satellite is listening, thinking or speaking, plus this delay.", popup_stay: "Stay up after it goes idle",
    popup_toggle: "Go full screen when the satellite wakes", preset_builtin_loaded: "Loaded built-in \"{name}\". Tweak it, then save it under your own name.", preset_cat_desc: "Green cat eyes that love a pet",
    preset_cat_name: "Cat", preset_christmas_desc: "Holiday themes on Auto, warm red glow", preset_deleted: "Deleted \"{name}\".",
    preset_exists: "\"{name}\" already exists — Save will replace it.", preset_full: "Preset list is full ({max}). Delete one, or save over an existing name.", preset_hal_desc: "Red eyes that take over the screen",
    preset_jarvis_desc: "Robot rings, cyan glow, follows your finger", preset_loaded: "Loaded \"{name}\".", preset_minimal_desc: "Small, quiet, no label",
    preset_minimal_name: "Minimal", preset_name_first: "Give the preset a name first.", preset_name_placeholder: "e.g. Kitchen night",
    preset_party_desc: "State colours, music dance, birthday theme", preset_party_name: "Party", preset_replaced: "Replaced \"{name}\".",
    preset_saved: "Saved \"{name}\".", preset_sleepy_desc: "Sleepy eyes, night dim, dozes off, clock", preset_sleepy_name: "Sleepy Night",
    preset_wall_desc: "Big pop-up eyes with clock, room and every extra", preset_wall_name: "Wall Tablet", presets_hint: "Presets are saved inside this card's settings, so they travel with your dashboard. Saving with a name you already used replaces that preset. Up to {max} presets.",
    presets_load_hint: "One tap loads a built-in. Loading any preset changes the look and behaviour only — your satellite and entity picks, your saved presets and demo mode stay as they are. Tweak a built-in, then save it under your own name.", presets_save_label: "Save the current settings as a preset", processing: "Thinking",
    responding: "Speaking", satellite: "Voice satellite", satellite_hint: "Leave empty to auto-find the first assist_satellite.",
    save: "Save", sec_alert: "Alert eyes", sec_clock: "Clock & song title",
    sec_event: "Event bridge", sec_greeting: "Arrival greeting", sec_holiday: "Holiday theme",
    sec_label: "Label & demo", sec_language_country: "Language & country", sec_look: "Look",
    sec_mouth: "Mouth & expressions", sec_music: "Music eyes", sec_mute: "Mute overlay",
    sec_night: "Night dim", sec_popup: "Pop-up mode", sec_presets: "Presets",
    sec_satellite: "Voice satellite", sec_sleep: "Auto-sleep", sec_state_colors: "Colour per state",
    sec_tap: "Tap actions", sec_timer: "Timer eyes", sec_touch: "Touch",
    sec_weather: "Weather eyes", seconds: "seconds", show_label: "Show label",
    show_room: "Show room name (active satellite)", size: "Size", sleep: "Sleeping",
    size_auto: "Auto (detect my screen)", size_fill: "Fill the card",
    size_hint: "Auto detects your screen — phone, tablet, wall panel or desktop — and picks the right size. It never grows past the card spot on your dashboard.",
    size_detected: "Detected: {device}, {width}×{height}", device_phone: "phone", device_tablet: "tablet",
    device_wall: "wall panel", device_desktop: "desktop",
    sleep_after: "Sleep after", sleep_hint: "Droopy lids, slow breathing, Z. Wakes on satellite activity, alert, event or tap. Never in demo mode.", sleep_toggle: "Doze off after long idle",
    small: "Small", state_colors_hint: "Off = the one eye colour above (grey when offline).", state_colors_toggle: "Use a different colour for each state",
    style_cat: "Cat", style_robot: "Robot ring", style_round: "Round",
    style_sleepy: "Sleepy", tap: "Tap", timer_entity: "Timer entity",
    timer_hint: "Leave empty to auto-find: an active timer, or a voice satellite Timer list entity (Home Assistant 2026.12).", timer_toggle: "Show countdown ring + time left for timers", touch_hint: "Petting happens in addition to the tap action below — your tap / hold / double-tap actions still run.",
    weather: "Weather", weather_cloud: "Cloudy", weather_entity: "Weather entity",
    weather_fog: "Foggy", weather_hint: "Sun / moon / cloud / rain / snow / storm / fog / wind faces. Voice, alert and music always win.", weather_moon: "Clear night",
    weather_rain: "Rainy", weather_snow: "Snowy", weather_storm: "Stormy",
    weather_sun: "Sunny", weather_toggle: "Peek at the weather while idle", weather_wind: "Windy",
    your_presets: "Your presets",
  },
  fr: {
    action_more_info: "Plus d'infos", action_navigate: "Aller à une page du tableau de bord", action_none: "Ne rien faire",
    action_path_hint: "Le chemin ne sert que pour « Aller à une page du tableau de bord ». Il doit commencer par / et rester dans Home Assistant.", alert: "Alerte", alert_entity: "Entité d'alerte (sonnette, mouvement, alarme…)",
    alert_hint: "Affiche le nom de l'entité. Écoute/réflexion/parole priment toujours ; l'alerte prime sur la musique et le repos.", alert_toggle: "Clignoter en rouge quand une entité d'alerte est active", background: "Arrière-plan",
    bg_card: "Carte", bg_transparent: "Transparent", blink_speed: "Vitesse de clignement",
    builtin_presets: "Préréglages intégrés", clock_date: "Inclure la date", clock_hint: "Le titre de la chanson utilise le lecteur multimédia des yeux musique. Les titres longs défilent (sauf si les animations réduites sont activées).",
    clock_toggle: "Afficher l'heure sous les yeux", colour_blue: "Bleu", colour_green: "Vert",
    colour_light: "Clair", colour_purple: "Violet", colour_sepia: "Sépia",
    colour_theme: "Thème", country: "Pays", country_auto: "Auto (pays Home Assistant)",
    country_hint: "Auto suit votre pays Home Assistant. Les thèmes de fêtes suivent le calendrier de ce pays.", country_hint2: "International n'utilise que les fêtes largement célébrées.", days: "jours",
    delete: "Supprimer", demo_toggle: "Mode démo (fait défiler les états, ignore le satellite)", dim_idle: "Assombrir au repos",
    double_tap: "Double appui", event: "Message", event_hint: "Déclenchez cet événement depuis une automatisation avec les données message / expression / color. Voir l'exemple du README.",
    event_lasts: "Durée du message", event_toggle: "Permettre aux automatisations d'afficher un message sur les yeux", event_type: "Type d'événement",
    expressions_toggle: "Afficher les sourcils d'expression (heureux / alerte / triste)", extra_sat_hint: "Le satellite le plus actif l'emporte : parole, puis écoute, puis réflexion.", extra_satellites: "Satellites supplémentaires (séparés par des virgules, facultatif)",
    eye_colour: "Couleur des yeux", eye_style: "Style des yeux", follow_toggle: "Les yeux suivent votre doigt / curseur",
    glow: "Halo", greeting: "Bon retour à la maison", greeting_entity: "Personne / suivi d'appareil",
    greeting_hint: "Salue au passage à « à la maison » — pas au premier chargement.", greeting_lasts: "Durée du salut", greeting_name: "Bon retour à la maison, {name} !",
    greeting_text: "Texte du salut (facultatif)", greeting_text_hint: "Vide = « Bon retour à la maison, <name> ! »", greeting_toggle: "Yeux heureux quand quelqu'un rentre à la maison",
    hide_idle: "Masquer au repos", hol_auto: "Auto — change automatiquement à chaque fête", hol_birthday: "Anniversaire",
    hol_canada_day: "Fête du Canada", hol_celebration: "Célébration", hol_christmas: "Noël",
    hol_easter: "Pâques", hol_halloween: "Halloween", hol_manual: "{name} (manuel)",
    hol_new_year: "Nouvel An", hol_off: "Désactivé", hol_st_patricks: "Saint-Patrick",
    hol_summer: "Soleil d'été", hol_thanksgiving: "Action de grâce", hol_valentines: "Saint-Valentin",
    hol_winter: "Neige d'hiver", hold: "Appui long", holiday_hint: "Désactivé = yeux normaux (par défaut). Auto = le thème change automatiquement à chaque fête de votre pays, reste pendant toute la fête, puis revient exactement à votre couleur/style/réglages. Ou choisissez vous-même une fête — un choix manuel reste jusqu'à ce que vous le changiez. L'anniversaire est manuel uniquement.",
    holiday_label: "Thème de fête", idle: "Au repos", international: "International",
    label_text: "Texte de l'étiquette (facultatif, remplace l'étiquette d'état)", language: "Langue", language_auto: "Auto (langue Home Assistant)",
    language_hint: "Auto suit votre langue Home Assistant. Choisissez une langue pour la forcer.", large: "Grand", lead_days: "Auto : commencer ce nombre de jours avant chaque fête",
    lead_hint: "0 = le jour de la fête seulement. 7 = une semaine de préparation (par défaut). 30 = un mois entier.", listening: "Écoute", load: "Charger",
    look_around: "Regarder autour au repos", media_player: "Lecteur multimédia", medium: "Moyen",
    minutes_idle: "minutes au repos", mouth_hint: "La bouche qui parle s'affiche déjà pendant la réponse ; ceci ajoute le reste du visage.", mouth_toggle: "Afficher une bouche (sourire, parole, triste, neutre)",
    music: "Musique", music_hint: "Seulement quand le satellite est au repos — la voix prime toujours.", music_toggle: "Danser avec des barres d'égaliseur pendant la musique",
    mute_entity: "Entité muet (interrupteur / capteur binaire / booléen)", mute_hint: "Activé = muet. S'affiche par-dessus tout état du satellite.", mute_label_toggle: "Afficher l'étiquette « Muet »",
    mute_toggle: "Afficher la barre muet + badge quand le micro est coupé", muted: "Muet", night_brightness: "Luminosité de nuit",
    night_end: "Fin de la nuit", night_hint: "Les plages de nuit fonctionnent, p. ex. 22:00 à 07:00.", night_start: "Début de la nuit",
    night_toggle: "Assombrir les yeux la nuit", no_presets: "Aucun préréglage enregistré. Réglez les yeux à votre goût, nommez-le ci-dessus et enregistrez.", now_playing_toggle: "Afficher le titre + l'artiste pendant la lecture",
    offline: "Hors ligne", peek_every: "Coup d'œil toutes les", peek_lasts: "Durée du coup d'œil",
    pet_toggle: "Caressez-le : appui pour clignement heureux + cœurs", popup_hint: "Pour les tablettes murales. La superposition ne s'affiche que pendant que le satellite écoute, réfléchit ou parle, plus ce délai.", popup_stay: "Rester affiché après le retour au repos",
    popup_toggle: "Passer en plein écran quand le satellite se réveille", preset_builtin_loaded: "Préréglage intégré « {name} » chargé. Ajustez-le, puis enregistrez-le sous votre nom.", preset_cat_desc: "Yeux de chat verts qui adorent les caresses",
    preset_cat_name: "Chat", preset_christmas_desc: "Thèmes de fêtes en Auto, halo rouge chaud", preset_deleted: "« {name} » supprimé.",
    preset_exists: "« {name} » existe déjà — Enregistrer le remplacera.", preset_full: "Liste de préréglages pleine ({max}). Supprimez-en un, ou enregistrez par-dessus un nom existant.", preset_hal_desc: "Yeux rouges qui prennent tout l'écran",
    preset_jarvis_desc: "Anneaux robot, halo cyan, suit votre doigt", preset_loaded: "« {name} » chargé.", preset_minimal_desc: "Petit, discret, sans étiquette",
    preset_minimal_name: "Minimal", preset_name_first: "Donnez d'abord un nom au préréglage.", preset_name_placeholder: "p. ex. Cuisine la nuit",
    preset_party_desc: "Couleurs par état, danse musique, thème anniversaire", preset_party_name: "Fête", preset_replaced: "« {name} » remplacé.",
    preset_saved: "« {name} » enregistré.", preset_sleepy_desc: "Yeux endormis, assombrissement nocturne, s'endort, horloge", preset_sleepy_name: "Nuit endormie",
    preset_wall_desc: "Grands yeux en plein écran avec horloge, pièce et tous les extras", preset_wall_name: "Tablette murale", presets_hint: "Les préréglages sont enregistrés dans les réglages de cette carte et voyagent donc avec votre tableau de bord. Enregistrer avec un nom déjà utilisé remplace ce préréglage. Jusqu'à {max} préréglages.",
    presets_load_hint: "Un appui charge un préréglage intégré. Charger un préréglage ne change que l'apparence et le comportement — vos choix de satellite et d'entités, vos préréglages enregistrés et le mode démo restent tels quels. Ajustez un préréglage intégré, puis enregistrez-le sous votre nom.", presets_save_label: "Enregistrer les réglages actuels comme préréglage", processing: "Réflexion",
    responding: "Parole", satellite: "Satellite vocal", satellite_hint: "Laisser vide pour trouver automatiquement le premier assist_satellite.",
    save: "Enregistrer", sec_alert: "Yeux d'alerte", sec_clock: "Horloge et titre de chanson",
    sec_event: "Pont d'événements", sec_greeting: "Salut d'arrivée", sec_holiday: "Thème de fête",
    sec_label: "Étiquette et démo", sec_language_country: "Langue et pays", sec_look: "Apparence",
    sec_mouth: "Bouche et expressions", sec_music: "Yeux musique", sec_mute: "Superposition muet",
    sec_night: "Assombrissement nocturne", sec_popup: "Mode plein écran", sec_presets: "Préréglages",
    sec_satellite: "Satellite vocal", sec_sleep: "Sommeil auto", sec_state_colors: "Couleur par état",
    sec_tap: "Actions d'appui", sec_timer: "Yeux minuteur", sec_touch: "Tactile",
    sec_weather: "Yeux météo", seconds: "secondes", show_label: "Afficher l'étiquette",
    show_room: "Afficher le nom de la pièce (satellite actif)", size: "Taille", sleep: "Sommeil",
    size_auto: "Auto (détecter mon écran)", size_fill: "Remplir la carte",
    size_hint: "Auto détecte votre écran — téléphone, tablette, panneau mural ou ordinateur — et choisit la bonne taille, sans dépasser la place de la carte.",
    size_detected: "Détecté : {device}, {width}×{height}", device_phone: "téléphone", device_tablet: "tablette",
    device_wall: "panneau mural", device_desktop: "ordinateur",
    sleep_after: "Dormir après", sleep_hint: "Paupières tombantes, respiration lente, Z. Se réveille à l'activité du satellite, une alerte, un événement ou un appui. Jamais en mode démo.", sleep_toggle: "S'endormir après un long repos",
    small: "Petit", state_colors_hint: "Désactivé = la seule couleur des yeux ci-dessus (gris hors ligne).", state_colors_toggle: "Utiliser une couleur différente pour chaque état",
    style_cat: "Chat", style_robot: "Anneau robot", style_round: "Rond",
    style_sleepy: "Endormi", tap: "Appui", timer_entity: "Entité minuteur",
    timer_hint: "Laisser vide pour trouver automatiquement : un minuteur actif, ou une entité Timer list d'un satellite vocal (Home Assistant 2026.12).", timer_toggle: "Afficher l'anneau de compte à rebours + le temps restant des minuteurs", touch_hint: "Les caresses s'ajoutent à l'action d'appui ci-dessous — vos actions appui / appui long / double appui fonctionnent toujours.",
    weather: "Météo", weather_cloud: "Nuageux", weather_entity: "Entité météo",
    weather_fog: "Brouillard", weather_hint: "Visages soleil / lune / nuage / pluie / neige / orage / brouillard / vent. Voix, alerte et musique priment toujours.", weather_moon: "Nuit dégagée",
    weather_rain: "Pluie", weather_snow: "Neige", weather_storm: "Orage",
    weather_sun: "Ensoleillé", weather_toggle: "Coup d'œil à la météo au repos", weather_wind: "Venteux",
    your_presets: "Vos préréglages",
  },
  de: {
    action_more_info: "Mehr Infos", action_navigate: "Zur Dashboard-Seite gehen", action_none: "Nichts tun",
    action_path_hint: "Der Pfad wird nur für „Zur Dashboard-Seite gehen“ verwendet. Er muss mit / beginnen und in Home Assistant bleiben.", alert: "Alarm", alert_entity: "Alarm-Entität (Türklingel, Bewegung, Alarm…)",
    alert_hint: "Zeigt den Entitätsnamen. Zuhören/Nachdenken/Sprechen gewinnen immer; Alarm schlägt Musik und Leerlauf.", alert_toggle: "Rot blinken, wenn eine Alarm-Entität an ist", background: "Hintergrund",
    bg_card: "Karte", bg_transparent: "Transparent", blink_speed: "Blinkgeschwindigkeit",
    builtin_presets: "Eingebaute Presets", clock_date: "Datum anzeigen", clock_hint: "Der Songtitel nutzt den Mediaplayer der Musik-Augen. Lange Titel scrollen (außer bei reduzierter Bewegung).",
    clock_toggle: "Uhrzeit unter den Augen anzeigen", colour_blue: "Blau", colour_green: "Grün",
    colour_light: "Hell", colour_purple: "Lila", colour_sepia: "Sepia",
    colour_theme: "Design", country: "Land", country_auto: "Auto (Home Assistant-Land)",
    country_hint: "Auto folgt deinem Home Assistant-Land. Feiertagsdesigns folgen dem Kalender dieses Landes.", country_hint2: "International nutzt nur weit verbreitete Feiertage.", days: "Tage",
    delete: "Löschen", demo_toggle: "Demo-Modus (wechselt Zustände, ignoriert Satellit)", dim_idle: "Im Leerlauf dimmen",
    double_tap: "Doppeltippen", event: "Nachricht", event_hint: "Löse dieses Ereignis aus einer Automation mit message / expression / color-Daten aus. Siehe README-Beispiel.",
    event_lasts: "Nachricht bleibt", event_toggle: "Automationen eine Nachricht auf den Augen anzeigen lassen", event_type: "Ereignistyp",
    expressions_toggle: "Ausdrucksbrauen zeigen (fröhlich / alarmiert / traurig)", extra_sat_hint: "Aktivster Satellit gewinnt: Sprechen, dann Zuhören, dann Nachdenken.", extra_satellites: "Weitere Satelliten (kommagetrennt, optional)",
    eye_colour: "Augenfarbe", eye_style: "Augenstil", follow_toggle: "Augen folgen Finger / Cursor",
    glow: "Leuchten", greeting: "Willkommen zu Hause", greeting_entity: "Person / Geräte-Tracker",
    greeting_hint: "Begrüßt beim Wechsel zu „Zuhause“ — nicht beim ersten Laden.", greeting_lasts: "Begrüßung bleibt", greeting_name: "Willkommen zu Hause, {name}!",
    greeting_text: "Begrüßungstext (optional)", greeting_text_hint: "Leer = „Willkommen zu Hause, <name>!“", greeting_toggle: "Fröhliche Augen, wenn jemand nach Hause kommt",
    hide_idle: "Im Leerlauf ausblenden", hol_auto: "Auto — wechselt automatisch an jedem Feiertag", hol_birthday: "Geburtstag",
    hol_canada_day: "Canada Day", hol_celebration: "Feier", hol_christmas: "Weihnachten",
    hol_easter: "Ostern", hol_halloween: "Halloween", hol_manual: "{name} (manuell)",
    hol_new_year: "Neujahr", hol_off: "Aus", hol_st_patricks: "St. Patrick's Day",
    hol_summer: "Sommersonne", hol_thanksgiving: "Erntedankfest", hol_valentines: "Valentinstag",
    hol_winter: "Winterschnee", hold: "Halten (langes Drücken)", holiday_hint: "Aus = normale Augen (Standard). Auto = das Design wechselt automatisch an jedem Feiertag in deinem Land, bleibt den ganzen Feiertag und kehrt dann genau zu deiner Farbe/deinem Stil/deinen Einstellungen zurück. Oder wähle selbst einen Feiertag — eine manuelle Wahl bleibt, bis du sie änderst. Geburtstag ist nur manuell.",
    holiday_label: "Feiertagsdesign", idle: "Leerlauf", international: "International",
    label_text: "Beschriftungstext (optional, ersetzt Zustandsbeschriftung)", language: "Sprache", language_auto: "Auto (Home Assistant-Sprache)",
    language_hint: "Auto folgt deiner Home Assistant-Sprache. Wähle eine Sprache, um sie zu erzwingen.", large: "Groß", lead_days: "Auto: so viele Tage vor jedem Feiertag starten",
    lead_hint: "0 = nur am Feiertag selbst. 7 = eine Woche Vorlauf (Standard). 30 = ein ganzer Monat.", listening: "Zuhören", load: "Laden",
    look_around: "Im Leerlauf umherschauen", media_player: "Mediaplayer", medium: "Mittel",
    minutes_idle: "Minuten Leerlauf", mouth_hint: "Der sprechende Mund zeigt sich schon beim Antworten; dies fügt den Rest des Gesichts hinzu.", mouth_toggle: "Mund zeigen (Lächeln, Sprechen, traurig, flach)",
    music: "Musik", music_hint: "Nur wenn der Satellit im Leerlauf ist — Stimme gewinnt immer.", music_toggle: "Mit Equalizer-Balken tanzen, während Musik läuft",
    mute_entity: "Stumm-Entität (Schalter / Binärsensor / Eingabe-Boolean)", mute_hint: "An = stumm. Zeigt sich über jedem Satellitenzustand.", mute_label_toggle: "Beschriftung „Stumm“ zeigen",
    mute_toggle: "Stumm-Strich + Abzeichen zeigen, wenn das Mikro stumm ist", muted: "Stumm", night_brightness: "Nachthelligkeit",
    night_end: "Nacht endet", night_hint: "Zeiträume über Nacht funktionieren, z. B. 22:00 bis 07:00.", night_start: "Nacht beginnt",
    night_toggle: "Augen nachts dimmen", no_presets: "Noch keine gespeicherten Presets. Richte die Augen ein, benenne es oben und speichere.", now_playing_toggle: "Songtitel + Künstler beim Abspielen zeigen",
    offline: "Offline", peek_every: "Nachschauen alle", peek_lasts: "Nachschauen dauert",
    pet_toggle: "Streicheln: Tippen für fröhliches Blinzeln + Herzen", popup_hint: "Für Wand-Tablets. Die Einblendung zeigt sich nur, während der Satellit zuhört, nachdenkt oder spricht, plus diese Verzögerung.", popup_stay: "Nach Leerlauf noch bleiben",
    popup_toggle: "Vollbild, wenn der Satellit aufwacht", preset_builtin_loaded: "Eingebautes „{name}“ geladen. Anpassen, dann unter eigenem Namen speichern.", preset_cat_desc: "Grüne Katzenaugen, die Streicheln lieben",
    preset_cat_name: "Katze", preset_christmas_desc: "Feiertagsdesigns auf Auto, warmes rotes Leuchten", preset_deleted: "„{name}“ gelöscht.",
    preset_exists: "„{name}“ gibt es schon — Speichern ersetzt es.", preset_full: "Preset-Liste voll ({max}). Lösche eines oder speichere über einen vorhandenen Namen.", preset_hal_desc: "Rote Augen, die den Bildschirm übernehmen",
    preset_jarvis_desc: "Roboterringe, Cyan-Leuchten, folgt deinem Finger", preset_loaded: "„{name}“ geladen.", preset_minimal_desc: "Klein, ruhig, keine Beschriftung",
    preset_minimal_name: "Minimal", preset_name_first: "Gib dem Preset zuerst einen Namen.", preset_name_placeholder: "z. B. Küche Nacht",
    preset_party_desc: "Zustandsfarben, Musik-Tanz, Geburtstagsdesign", preset_party_name: "Party", preset_replaced: "„{name}“ ersetzt.",
    preset_saved: "„{name}“ gespeichert.", preset_sleepy_desc: "Schläfrige Augen, Nachtdimmung, nickt ein, Uhr", preset_sleepy_name: "Schläfrige Nacht",
    preset_wall_desc: "Große Pop-up-Augen mit Uhr, Raum und allen Extras", preset_wall_name: "Wand-Tablet", presets_hint: "Presets werden in den Einstellungen dieser Karte gespeichert und reisen mit deinem Dashboard. Speichern mit bereits genutztem Namen ersetzt dieses Preset. Bis zu {max} Presets.",
    presets_load_hint: "Ein Tippen lädt ein eingebautes Preset. Laden ändert nur Aussehen und Verhalten — deine Satelliten- und Entitätsauswahl, gespeicherte Presets und Demo-Modus bleiben. Passe ein eingebautes an und speichere es unter eigenem Namen.", presets_save_label: "Aktuelle Einstellungen als Preset speichern", processing: "Nachdenken",
    responding: "Sprechen", satellite: "Sprachsatellit", satellite_hint: "Leer lassen, um automatisch den ersten assist_satellite zu finden.",
    save: "Speichern", sec_alert: "Alarm-Augen", sec_clock: "Uhr & Songtitel",
    sec_event: "Ereignisbrücke", sec_greeting: "Ankunftsbegrüßung", sec_holiday: "Feiertagsdesign",
    sec_label: "Beschriftung & Demo", sec_language_country: "Sprache & Land", sec_look: "Aussehen",
    sec_mouth: "Mund & Ausdrücke", sec_music: "Musik-Augen", sec_mute: "Stumm-Einblendung",
    sec_night: "Nachtdimmung", sec_popup: "Pop-up-Modus", sec_presets: "Presets",
    sec_satellite: "Sprachsatellit", sec_sleep: "Auto-Schlaf", sec_state_colors: "Farbe je Zustand",
    sec_tap: "Tipp-Aktionen", sec_timer: "Timer-Augen", sec_touch: "Berührung",
    sec_weather: "Wetter-Augen", seconds: "Sekunden", show_label: "Beschriftung zeigen",
    show_room: "Raumname zeigen (aktiver Satellit)", size: "Größe", sleep: "Schlafen",
    size_auto: "Auto (Bildschirm erkennen)", size_fill: "Karte füllen",
    size_hint: "Auto erkennt deinen Bildschirm — Handy, Tablet, Wandpanel oder Desktop — und wählt die richtige Größe, nie größer als der Kartenplatz.",
    size_detected: "Erkannt: {device}, {width}×{height}", device_phone: "Handy", device_tablet: "Tablet",
    device_wall: "Wandpanel", device_desktop: "Desktop",
    sleep_after: "Schlafen nach", sleep_hint: "Hängende Lider, langsames Atmen, Z. Wacht bei Satellitenaktivität, Alarm, Ereignis oder Tippen. Nie im Demo-Modus.", sleep_toggle: "Nach langem Leerlauf einnicken",
    small: "Klein", state_colors_hint: "Aus = die eine Augenfarbe oben (grau offline).", state_colors_toggle: "Für jeden Zustand eine andere Farbe nutzen",
    style_cat: "Katze", style_robot: "Roboterring", style_round: "Rund",
    style_sleepy: "Schläfrig", tap: "Tippen", timer_entity: "Timer-Entität",
    timer_hint: "Leer lassen für Auto-Suche: ein aktiver Timer oder eine Timer list-Entität eines Sprachsatelliten (Home Assistant 2026.12).", timer_toggle: "Countdown-Ring + Restzeit für Timer zeigen", touch_hint: "Streicheln kommt zur Tipp-Aktion unten dazu — deine Aktionen Tippen / Halten / Doppeltippen laufen weiter.",
    weather: "Wetter", weather_cloud: "Bewölkt", weather_entity: "Wetter-Entität",
    weather_fog: "Neblig", weather_hint: "Gesichter für Sonne / Mond / Wolken / Regen / Schnee / Sturm / Nebel / Wind. Stimme, Alarm und Musik gewinnen immer.", weather_moon: "Klare Nacht",
    weather_rain: "Regnerisch", weather_snow: "Schnee", weather_storm: "Stürmisch",
    weather_sun: "Sonnig", weather_toggle: "Im Leerlauf aufs Wetter schauen", weather_wind: "Windig",
    your_presets: "Deine Presets",
  },
  es: {
    action_more_info: "Más información", action_navigate: "Ir a una página del panel", action_none: "No hacer nada",
    action_path_hint: "La ruta solo se usa para «Ir a una página del panel». Debe empezar por / y quedarse en Home Assistant.", alert: "Alerta", alert_entity: "Entidad de alerta (timbre, movimiento, alarma…)",
    alert_hint: "Muestra el nombre de la entidad. Escuchar/pensar/hablar siempre ganan; la alerta gana a la música y al reposo.", alert_toggle: "Parpadear en rojo cuando una entidad de alerta está activada", background: "Fondo",
    bg_card: "Tarjeta", bg_transparent: "Transparente", blink_speed: "Velocidad de parpadeo",
    builtin_presets: "Ajustes integrados", clock_date: "Incluir la fecha", clock_hint: "El título de la canción usa el reproductor de los ojos de música. Los títulos largos se desplazan (salvo con movimiento reducido).",
    clock_toggle: "Mostrar la hora bajo los ojos", colour_blue: "Azul", colour_green: "Verde",
    colour_light: "Claro", colour_purple: "Morado", colour_sepia: "Sepia",
    colour_theme: "Tema", country: "País", country_auto: "Auto (país de Home Assistant)",
    country_hint: "Auto sigue tu país de Home Assistant. Los temas festivos siguen el calendario de ese país.", country_hint2: "Internacional solo usa festividades muy celebradas.", days: "días",
    delete: "Eliminar", demo_toggle: "Modo demo (alterna estados, ignora el satélite)", dim_idle: "Atenuar en reposo",
    double_tap: "Doble toque", event: "Mensaje", event_hint: "Activa este evento desde una automatización con datos message / expression / color. Consulta el ejemplo del README.",
    event_lasts: "Duración del mensaje", event_toggle: "Permitir que las automatizaciones pongan un mensaje en los ojos", event_type: "Tipo de evento",
    expressions_toggle: "Mostrar cejas de expresión (feliz / alerta / triste)", extra_sat_hint: "Gana el satélite más activo: hablar, luego escuchar, luego pensar.", extra_satellites: "Satélites extra (separados por comas, opcional)",
    eye_colour: "Color de ojos", eye_style: "Estilo de ojos", follow_toggle: "Los ojos siguen tu dedo / cursor",
    glow: "Brillo", greeting: "Bienvenido a casa", greeting_entity: "Persona / rastreador de dispositivo",
    greeting_hint: "Saluda al cambiar a «en casa», no en la primera carga.", greeting_lasts: "Duración del saludo", greeting_name: "¡Bienvenido a casa, {name}!",
    greeting_text: "Texto del saludo (opcional)", greeting_text_hint: "Vacío = «¡Bienvenido a casa, <name>!»", greeting_toggle: "Ojos felices cuando alguien llega a casa",
    hide_idle: "Ocultar en reposo", hol_auto: "Auto — cambia automáticamente en cada festividad", hol_birthday: "Cumpleaños",
    hol_canada_day: "Día de Canadá", hol_celebration: "Celebración", hol_christmas: "Navidad",
    hol_easter: "Semana Santa", hol_halloween: "Halloween", hol_manual: "{name} (manual)",
    hol_new_year: "Año Nuevo", hol_off: "Desactivado", hol_st_patricks: "Día de San Patricio",
    hol_summer: "Sol de verano", hol_thanksgiving: "Día de Acción de Gracias", hol_valentines: "San Valentín",
    hol_winter: "Nieve de invierno", hold: "Mantener (pulsación larga)", holiday_hint: "Desactivado = ojos normales (predeterminado). Auto = el tema cambia automáticamente en cada festividad de tu país, se queda toda la festividad y luego vuelve exactamente a tu color/estilo/ajustes. O elige tú una festividad: la elección manual se queda hasta que la cambies. El cumpleaños es solo manual.",
    holiday_label: "Tema festivo", idle: "En reposo", international: "Internacional",
    label_text: "Texto de etiqueta (opcional, sustituye la etiqueta de estado)", language: "Idioma", language_auto: "Auto (idioma de Home Assistant)",
    language_hint: "Auto sigue tu idioma de Home Assistant. Elige un idioma para forzarlo.", large: "Grande", lead_days: "Auto: empezar estos días antes de cada festividad",
    lead_hint: "0 = solo el día de la festividad. 7 = una semana antes (predeterminado). 30 = un mes entero.", listening: "Escuchando", load: "Cargar",
    look_around: "Mirar alrededor en reposo", media_player: "Reproductor multimedia", medium: "Mediano",
    minutes_idle: "minutos en reposo", mouth_hint: "La boca que habla ya se muestra al responder; esto añade el resto de la cara.", mouth_toggle: "Mostrar una boca (sonrisa, hablar, triste, neutra)",
    music: "Música", music_hint: "Solo mientras el satélite está en reposo: la voz siempre gana.", music_toggle: "Bailar con barras de ecualizador mientras suena música",
    mute_entity: "Entidad de silencio (interruptor / sensor binario / booleano)", mute_hint: "Activado = silenciado. Se muestra sobre cualquier estado del satélite.", mute_label_toggle: "Mostrar etiqueta «Silenciado»",
    mute_toggle: "Mostrar raya de silencio + insignia cuando el micrófono está silenciado", muted: "Silenciado", night_brightness: "Brillo nocturno",
    night_end: "Fin de la noche", night_hint: "Los horarios nocturnos funcionan, p. ej. 22:00 a 07:00.", night_start: "Inicio de la noche",
    night_toggle: "Atenuar los ojos de noche", no_presets: "Aún no hay ajustes guardados. Ajusta los ojos a tu gusto, ponle nombre arriba y guarda.", now_playing_toggle: "Mostrar título + artista al reproducir",
    offline: "Sin conexión", peek_every: "Mirar cada", peek_lasts: "Duración de la mirada",
    pet_toggle: "Acarícialo: toque para parpadeo feliz + corazones", popup_hint: "Para tabletas de pared. La superposición solo se muestra mientras el satélite escucha, piensa o habla, más este retraso.", popup_stay: "Seguir visible tras pasar a reposo",
    popup_toggle: "Pantalla completa cuando el satélite despierta", preset_builtin_loaded: "Ajuste integrado «{name}» cargado. Ajústalo y guárdalo con tu nombre.", preset_cat_desc: "Ojos de gato verdes que adoran las caricias",
    preset_cat_name: "Gato", preset_christmas_desc: "Temas festivos en Auto, brillo rojo cálido", preset_deleted: "«{name}» eliminado.",
    preset_exists: "«{name}» ya existe: Guardar lo reemplazará.", preset_full: "Lista de ajustes llena ({max}). Elimina uno o guarda sobre un nombre existente.", preset_hal_desc: "Ojos rojos que se apoderan de la pantalla",
    preset_jarvis_desc: "Anillos de robot, brillo cian, sigue tu dedo", preset_loaded: "«{name}» cargado.", preset_minimal_desc: "Pequeño, discreto, sin etiqueta",
    preset_minimal_name: "Mínimo", preset_name_first: "Pon primero un nombre al ajuste.", preset_name_placeholder: "p. ej. Cocina de noche",
    preset_party_desc: "Colores por estado, baile con música, tema cumpleaños", preset_party_name: "Fiesta", preset_replaced: "«{name}» reemplazado.",
    preset_saved: "«{name}» guardado.", preset_sleepy_desc: "Ojos dormidos, atenuación nocturna, se duerme, reloj", preset_sleepy_name: "Noche dormida",
    preset_wall_desc: "Ojos grandes emergentes con reloj, habitación y todos los extras", preset_wall_name: "Tableta de pared", presets_hint: "Los ajustes se guardan en la configuración de esta tarjeta y viajan con tu panel. Guardar con un nombre ya usado reemplaza ese ajuste. Hasta {max} ajustes.",
    presets_load_hint: "Un toque carga un ajuste integrado. Cargar solo cambia el aspecto y el comportamiento: tu satélite y entidades, ajustes guardados y modo demo quedan igual. Ajusta un integrado y guárdalo con tu nombre.", presets_save_label: "Guardar los ajustes actuales como ajuste preestablecido", processing: "Pensando",
    responding: "Hablando", satellite: "Satélite de voz", satellite_hint: "Déjalo vacío para buscar automáticamente el primer assist_satellite.",
    save: "Guardar", sec_alert: "Ojos de alerta", sec_clock: "Reloj y título de canción",
    sec_event: "Puente de eventos", sec_greeting: "Saludo de llegada", sec_holiday: "Tema festivo",
    sec_label: "Etiqueta y demo", sec_language_country: "Idioma y país", sec_look: "Aspecto",
    sec_mouth: "Boca y expresiones", sec_music: "Ojos de música", sec_mute: "Superposición de silencio",
    sec_night: "Atenuación nocturna", sec_popup: "Modo emergente", sec_presets: "Ajustes preestablecidos",
    sec_satellite: "Satélite de voz", sec_sleep: "Sueño automático", sec_state_colors: "Color por estado",
    sec_tap: "Acciones de toque", sec_timer: "Ojos temporizador", sec_touch: "Táctil",
    sec_weather: "Ojos del tiempo", seconds: "segundos", show_label: "Mostrar etiqueta",
    show_room: "Mostrar nombre de la habitación (satélite activo)", size: "Tamaño", sleep: "Durmiendo",
    size_auto: "Auto (detectar mi pantalla)", size_fill: "Llenar la tarjeta",
    size_hint: "Auto detecta tu pantalla — teléfono, tableta, panel de pared o escritorio — y elige el tamaño correcto, sin pasar del espacio de la tarjeta.",
    size_detected: "Detectado: {device}, {width}×{height}", device_phone: "teléfono", device_tablet: "tableta",
    device_wall: "panel de pared", device_desktop: "escritorio",
    sleep_after: "Dormir tras", sleep_hint: "Párpados caídos, respiración lenta, Z. Despierta con actividad del satélite, alerta, evento o toque. Nunca en modo demo.", sleep_toggle: "Dormirse tras un reposo largo",
    small: "Pequeño", state_colors_hint: "Desactivado = el único color de ojos de arriba (gris sin conexión).", state_colors_toggle: "Usar un color distinto para cada estado",
    style_cat: "Gato", style_robot: "Anillo robot", style_round: "Redondo",
    style_sleepy: "Dormido", tap: "Toque", timer_entity: "Entidad temporizador",
    timer_hint: "Déjalo vacío para buscar automáticamente: un temporizador activo o una entidad Timer list de un satélite de voz (Home Assistant 2026.12).", timer_toggle: "Mostrar anillo de cuenta atrás + tiempo restante de temporizadores", touch_hint: "Acariciar se suma a la acción de toque de abajo: tus acciones toque / mantener / doble toque siguen funcionando.",
    weather: "Tiempo", weather_cloud: "Nublado", weather_entity: "Entidad del tiempo",
    weather_fog: "Niebla", weather_hint: "Caras de sol / luna / nube / lluvia / nieve / tormenta / niebla / viento. Voz, alerta y música siempre ganan.", weather_moon: "Noche despejada",
    weather_rain: "Lluvia", weather_snow: "Nieve", weather_storm: "Tormenta",
    weather_sun: "Soleado", weather_toggle: "Mirar el tiempo en reposo", weather_wind: "Viento",
    your_presets: "Tus ajustes",
  },
  pt: {
    action_more_info: "Mais informações", action_navigate: "Ir para uma página do painel", action_none: "Não fazer nada",
    action_path_hint: "O caminho só é usado para «Ir para uma página do painel». Deve começar por / e ficar no Home Assistant.", alert: "Alerta", alert_entity: "Entidade de alerta (campainha, movimento, alarme…)",
    alert_hint: "Mostra o nome da entidade. Ouvir/pensar/falar ganham sempre; o alerta ganha à música e ao repouso.", alert_toggle: "Piscar a vermelho quando uma entidade de alerta está ligada", background: "Fundo",
    bg_card: "Cartão", bg_transparent: "Transparente", blink_speed: "Velocidade de piscar",
    builtin_presets: "Predefinições incluídas", clock_date: "Incluir a data", clock_hint: "O título da música usa o leitor multimédia dos olhos de música. Títulos longos deslizam (exceto com movimento reduzido).",
    clock_toggle: "Mostrar as horas sob os olhos", colour_blue: "Azul", colour_green: "Verde",
    colour_light: "Claro", colour_purple: "Roxo", colour_sepia: "Sépia",
    colour_theme: "Tema", country: "País", country_auto: "Auto (país do Home Assistant)",
    country_hint: "Auto segue o seu país do Home Assistant. Os temas festivos seguem o calendário desse país.", country_hint2: "Internacional usa apenas feriados muito celebrados.", days: "dias",
    delete: "Eliminar", demo_toggle: "Modo demo (alterna estados, ignora o satélite)", dim_idle: "Escurecer em repouso",
    double_tap: "Toque duplo", event: "Mensagem", event_hint: "Acione este evento a partir de uma automação com dados message / expression / color. Veja o exemplo do README.",
    event_lasts: "Duração da mensagem", event_toggle: "Permitir que automações ponham uma mensagem nos olhos", event_type: "Tipo de evento",
    expressions_toggle: "Mostrar sobrancelhas de expressão (feliz / alerta / triste)", extra_sat_hint: "Ganha o satélite mais ativo: falar, depois ouvir, depois pensar.", extra_satellites: "Satélites extra (separados por vírgulas, opcional)",
    eye_colour: "Cor dos olhos", eye_style: "Estilo dos olhos", follow_toggle: "Os olhos seguem o dedo / cursor",
    glow: "Brilho", greeting: "Bem-vindo a casa", greeting_entity: "Pessoa / rastreador de dispositivo",
    greeting_hint: "Cumprimenta ao mudar para «em casa» — não no primeiro carregamento.", greeting_lasts: "Duração do cumprimento", greeting_name: "Bem-vindo a casa, {name}!",
    greeting_text: "Texto do cumprimento (opcional)", greeting_text_hint: "Vazio = «Bem-vindo a casa, <name>!»", greeting_toggle: "Olhos felizes quando alguém chega a casa",
    hide_idle: "Ocultar em repouso", hol_auto: "Auto — muda automaticamente em cada feriado", hol_birthday: "Aniversário",
    hol_canada_day: "Dia do Canadá", hol_celebration: "Celebração", hol_christmas: "Natal",
    hol_easter: "Páscoa", hol_halloween: "Halloween", hol_manual: "{name} (manual)",
    hol_new_year: "Ano Novo", hol_off: "Desligado", hol_st_patricks: "Dia de São Patrício",
    hol_summer: "Sol de verão", hol_thanksgiving: "Dia de Ação de Graças", hol_valentines: "Dia dos Namorados",
    hol_winter: "Neve de inverno", hold: "Manter (pressão longa)", holiday_hint: "Desligado = olhos normais (predefinição). Auto = o tema muda automaticamente em cada feriado do seu país, fica todo o feriado e depois volta exatamente à sua cor/estilo/definições. Ou escolha você um feriado — a escolha manual fica até a mudar. Aniversário é só manual.",
    holiday_label: "Tema festivo", idle: "Em repouso", international: "Internacional",
    label_text: "Texto do rótulo (opcional, substitui o rótulo de estado)", language: "Idioma", language_auto: "Auto (idioma do Home Assistant)",
    language_hint: "Auto segue o seu idioma do Home Assistant. Escolha um idioma para o forçar.", large: "Grande", lead_days: "Auto: começar estes dias antes de cada feriado",
    lead_hint: "0 = só no próprio feriado. 7 = uma semana antes (predefinição). 30 = um mês inteiro.", listening: "A ouvir", load: "Carregar",
    look_around: "Olhar em volta em repouso", media_player: "Leitor multimédia", medium: "Médio",
    minutes_idle: "minutos em repouso", mouth_hint: "A boca a falar já aparece ao responder; isto acrescenta o resto do rosto.", mouth_toggle: "Mostrar uma boca (sorriso, falar, triste, neutra)",
    music: "Música", music_hint: "Só enquanto o satélite está em repouso — a voz ganha sempre.", music_toggle: "Dançar com barras de equalizador enquanto toca música",
    mute_entity: "Entidade de silêncio (interruptor / sensor binário / booleano)", mute_hint: "Ligado = silenciado. Mostra-se sobre qualquer estado do satélite.", mute_label_toggle: "Mostrar rótulo «Silenciado»",
    mute_toggle: "Mostrar barra de silêncio + distintivo quando o microfone está silenciado", muted: "Silenciado", night_brightness: "Brilho noturno",
    night_end: "Fim da noite", night_hint: "Horários durante a noite funcionam, p. ex. 22:00 às 07:00.", night_start: "Início da noite",
    night_toggle: "Escurecer os olhos à noite", no_presets: "Ainda sem predefinições guardadas. Ajuste os olhos a seu gosto, dê-lhe um nome acima e guarde.", now_playing_toggle: "Mostrar título + artista ao reproduzir",
    offline: "Offline", peek_every: "Espreitar a cada", peek_lasts: "Duração da espreitadela",
    pet_toggle: "Acaricie-o: toque para piscar feliz + corações", popup_hint: "Para tablets de parede. A sobreposição só aparece enquanto o satélite ouve, pensa ou fala, mais este atraso.", popup_stay: "Ficar visível após entrar em repouso",
    popup_toggle: "Ecrã inteiro quando o satélite acorda", preset_builtin_loaded: "Predefinição incluída «{name}» carregada. Ajuste-a e guarde-a com o seu nome.", preset_cat_desc: "Olhos de gato verdes que adoram carinhos",
    preset_cat_name: "Gato", preset_christmas_desc: "Temas festivos em Auto, brilho vermelho quente", preset_deleted: "«{name}» eliminada.",
    preset_exists: "«{name}» já existe — Guardar vai substituí-la.", preset_full: "Lista de predefinições cheia ({max}). Elimine uma ou guarde sobre um nome existente.", preset_hal_desc: "Olhos vermelhos que tomam o ecrã",
    preset_jarvis_desc: "Anéis de robô, brilho ciano, segue o seu dedo", preset_loaded: "«{name}» carregada.", preset_minimal_desc: "Pequeno, discreto, sem rótulo",
    preset_minimal_name: "Mínimo", preset_name_first: "Dê primeiro um nome à predefinição.", preset_name_placeholder: "p. ex. Cozinha à noite",
    preset_party_desc: "Cores por estado, dança com música, tema aniversário", preset_party_name: "Festa", preset_replaced: "«{name}» substituída.",
    preset_saved: "«{name}» guardada.", preset_sleepy_desc: "Olhos sonolentos, escurecimento noturno, adormece, relógio", preset_sleepy_name: "Noite Sonolenta",
    preset_wall_desc: "Olhos grandes emergentes com relógio, divisão e todos os extras", preset_wall_name: "Tablet de Parede", presets_hint: "As predefinições são guardadas nas definições deste cartão e viajam com o seu painel. Guardar com um nome já usado substitui essa predefinição. Até {max} predefinições.",
    presets_load_hint: "Um toque carrega uma predefinição incluída. Carregar só muda o aspeto e o comportamento — o seu satélite e entidades, predefinições guardadas e modo demo ficam iguais. Ajuste uma incluída e guarde-a com o seu nome.", presets_save_label: "Guardar as definições atuais como predefinição", processing: "A pensar",
    responding: "A falar", satellite: "Satélite de voz", satellite_hint: "Deixe vazio para encontrar automaticamente o primeiro assist_satellite.",
    save: "Guardar", sec_alert: "Olhos de alerta", sec_clock: "Relógio e título da música",
    sec_event: "Ponte de eventos", sec_greeting: "Cumprimento de chegada", sec_holiday: "Tema festivo",
    sec_label: "Rótulo e demo", sec_language_country: "Idioma e país", sec_look: "Aspeto",
    sec_mouth: "Boca e expressões", sec_music: "Olhos de música", sec_mute: "Sobreposição de silêncio",
    sec_night: "Escurecimento noturno", sec_popup: "Modo emergente", sec_presets: "Predefinições",
    sec_satellite: "Satélite de voz", sec_sleep: "Sono automático", sec_state_colors: "Cor por estado",
    sec_tap: "Ações de toque", sec_timer: "Olhos temporizador", sec_touch: "Toque",
    sec_weather: "Olhos do tempo", seconds: "segundos", show_label: "Mostrar rótulo",
    show_room: "Mostrar nome da divisão (satélite ativo)", size: "Tamanho", sleep: "A dormir",
    size_auto: "Auto (detetar o meu ecrã)", size_fill: "Preencher o cartão",
    size_hint: "Auto deteta o seu ecrã — telemóvel, tablet, painel de parede ou computador — e escolhe o tamanho certo, sem passar do espaço do cartão.",
    size_detected: "Detetado: {device}, {width}×{height}", device_phone: "telemóvel", device_tablet: "tablet",
    device_wall: "painel de parede", device_desktop: "computador",
    sleep_after: "Dormir após", sleep_hint: "Pálpebras caídas, respiração lenta, Z. Acorda com atividade do satélite, alerta, evento ou toque. Nunca em modo demo.", sleep_toggle: "Adormecer após repouso longo",
    small: "Pequeno", state_colors_hint: "Desligado = a única cor de olhos acima (cinzento offline).", state_colors_toggle: "Usar uma cor diferente para cada estado",
    style_cat: "Gato", style_robot: "Anel robô", style_round: "Redondo",
    style_sleepy: "Sonolento", tap: "Toque", timer_entity: "Entidade temporizador",
    timer_hint: "Deixe vazio para encontrar automaticamente: um temporizador ativo ou uma entidade Timer list de um satélite de voz (Home Assistant 2026.12).", timer_toggle: "Mostrar anel de contagem decrescente + tempo restante dos temporizadores", touch_hint: "Acariciar soma-se à ação de toque abaixo — as suas ações toque / manter / toque duplo continuam a funcionar.",
    weather: "Tempo", weather_cloud: "Nublado", weather_entity: "Entidade do tempo",
    weather_fog: "Nevoeiro", weather_hint: "Rostos de sol / lua / nuvem / chuva / neve / tempestade / nevoeiro / vento. Voz, alerta e música ganham sempre.", weather_moon: "Noite limpa",
    weather_rain: "Chuva", weather_snow: "Neve", weather_storm: "Tempestade",
    weather_sun: "Sol", weather_toggle: "Espreitar o tempo em repouso", weather_wind: "Vento",
    your_presets: "As suas predefinições",
  },
  it: {
    action_more_info: "Altre informazioni", action_navigate: "Vai a una pagina della dashboard", action_none: "Non fare nulla",
    action_path_hint: "Il percorso è usato solo per «Vai a una pagina della dashboard». Deve iniziare con / e restare in Home Assistant.", alert: "Avviso", alert_entity: "Entità di avviso (campanello, movimento, allarme…)",
    alert_hint: "Mostra il nome dell'entità. Ascolto/pensiero/parlato vincono sempre; l'avviso batte musica e riposo.", alert_toggle: "Lampeggia in rosso quando un'entità di avviso è attiva", background: "Sfondo",
    bg_card: "Scheda", bg_transparent: "Trasparente", blink_speed: "Velocità di lampeggio",
    builtin_presets: "Preset integrati", clock_date: "Includi la data", clock_hint: "Il titolo del brano usa il lettore multimediale degli occhi musica. I titoli lunghi scorrono (salvo con movimento ridotto).",
    clock_toggle: "Mostra l'ora sotto gli occhi", colour_blue: "Blu", colour_green: "Verde",
    colour_light: "Chiaro", colour_purple: "Viola", colour_sepia: "Seppia",
    colour_theme: "Tema", country: "Paese", country_auto: "Auto (paese Home Assistant)",
    country_hint: "Auto segue il tuo paese Home Assistant. I temi festivi seguono il calendario di quel paese.", country_hint2: "Internazionale usa solo festività molto celebrate.", days: "giorni",
    delete: "Elimina", demo_toggle: "Modalità demo (alterna gli stati, ignora il satellite)", dim_idle: "Attenua a riposo",
    double_tap: "Doppio tocco", event: "Messaggio", event_hint: "Attiva questo evento da un'automazione con dati message / expression / color. Vedi l'esempio nel README.",
    event_lasts: "Durata del messaggio", event_toggle: "Consenti alle automazioni di mettere un messaggio sugli occhi", event_type: "Tipo di evento",
    expressions_toggle: "Mostra sopracciglia espressive (felice / avviso / triste)", extra_sat_hint: "Vince il satellite più attivo: parlato, poi ascolto, poi pensiero.", extra_satellites: "Satelliti extra (separati da virgole, facoltativo)",
    eye_colour: "Colore degli occhi", eye_style: "Stile degli occhi", follow_toggle: "Gli occhi seguono dito / cursore",
    glow: "Bagliore", greeting: "Bentornato a casa", greeting_entity: "Persona / tracker dispositivo",
    greeting_hint: "Saluta al passaggio a «a casa», non al primo caricamento.", greeting_lasts: "Durata del saluto", greeting_name: "Bentornato a casa, {name}!",
    greeting_text: "Testo del saluto (facoltativo)", greeting_text_hint: "Vuoto = «Bentornato a casa, <name>!»", greeting_toggle: "Occhi felici quando qualcuno torna a casa",
    hide_idle: "Nascondi a riposo", hol_auto: "Auto — cambia automaticamente a ogni festività", hol_birthday: "Compleanno",
    hol_canada_day: "Festa del Canada", hol_celebration: "Celebrazione", hol_christmas: "Natale",
    hol_easter: "Pasqua", hol_halloween: "Halloween", hol_manual: "{name} (manuale)",
    hol_new_year: "Capodanno", hol_off: "Disattivato", hol_st_patricks: "San Patrizio",
    hol_summer: "Sole estivo", hol_thanksgiving: "Giorno del Ringraziamento", hol_valentines: "San Valentino",
    hol_winter: "Neve invernale", hold: "Tieni premuto (pressione lunga)", holiday_hint: "Disattivato = occhi normali (predefinito). Auto = il tema cambia automaticamente a ogni festività del tuo paese, resta per tutta la festività, poi torna esattamente al tuo colore/stile/impostazioni. Oppure scegli tu una festività: la scelta manuale resta finché la cambi. Il compleanno è solo manuale.",
    holiday_label: "Tema festivo", idle: "A riposo", international: "Internazionale",
    label_text: "Testo etichetta (facoltativo, sostituisce l'etichetta di stato)", language: "Lingua", language_auto: "Auto (lingua Home Assistant)",
    language_hint: "Auto segue la tua lingua Home Assistant. Scegli una lingua per forzarla.", large: "Grande", lead_days: "Auto: inizia questi giorni prima di ogni festività",
    lead_hint: "0 = solo il giorno della festività. 7 = una settimana prima (predefinito). 30 = un mese intero.", listening: "In ascolto", load: "Carica",
    look_around: "Guardarsi intorno a riposo", media_player: "Lettore multimediale", medium: "Medio",
    minutes_idle: "minuti a riposo", mouth_hint: "La bocca che parla si mostra già durante la risposta; questo aggiunge il resto del viso.", mouth_toggle: "Mostra una bocca (sorriso, parlato, triste, neutra)",
    music: "Musica", music_hint: "Solo mentre il satellite è a riposo: la voce vince sempre.", music_toggle: "Balla con barre dell'equalizzatore mentre suona la musica",
    mute_entity: "Entità silenzioso (interruttore / sensore binario / booleano)", mute_hint: "Attivo = silenziato. Si mostra sopra qualsiasi stato del satellite.", mute_label_toggle: "Mostra etichetta «Silenziato»",
    mute_toggle: "Mostra barra silenzioso + badge quando il microfono è silenziato", muted: "Silenziato", night_brightness: "Luminosità notturna",
    night_end: "Fine della notte", night_hint: "Gli orari notturni funzionano, es. 22:00–07:00.", night_start: "Inizio della notte",
    night_toggle: "Attenua gli occhi di notte", no_presets: "Nessun preset salvato. Imposta gli occhi come vuoi, dagli un nome sopra e salva.", now_playing_toggle: "Mostra titolo + artista durante la riproduzione",
    offline: "Offline", peek_every: "Sbirciata ogni", peek_lasts: "Durata sbirciata",
    pet_toggle: "Accarezzalo: tocco per lampeggio felice + cuori", popup_hint: "Per tablet a muro. La sovrapposizione si mostra solo mentre il satellite ascolta, pensa o parla, più questo ritardo.", popup_stay: "Resta visibile dopo il riposo",
    popup_toggle: "Schermo intero quando il satellite si sveglia", preset_builtin_loaded: "Preset integrato «{name}» caricato. Modificalo, poi salvalo con il tuo nome.", preset_cat_desc: "Occhi di gatto verdi che amano le carezze",
    preset_cat_name: "Gatto", preset_christmas_desc: "Temi festivi in Auto, bagliore rosso caldo", preset_deleted: "«{name}» eliminato.",
    preset_exists: "«{name}» esiste già — Salva lo sostituirà.", preset_full: "Elenco preset pieno ({max}). Eliminane uno o salva su un nome esistente.", preset_hal_desc: "Occhi rossi che prendono lo schermo",
    preset_jarvis_desc: "Anelli robot, bagliore ciano, segue il dito", preset_loaded: "«{name}» caricato.", preset_minimal_desc: "Piccolo, discreto, senza etichetta",
    preset_minimal_name: "Minimale", preset_name_first: "Dai prima un nome al preset.", preset_name_placeholder: "es. Cucina di notte",
    preset_party_desc: "Colori per stato, ballo con musica, tema compleanno", preset_party_name: "Festa", preset_replaced: "«{name}» sostituito.",
    preset_saved: "«{name}» salvato.", preset_sleepy_desc: "Occhi assonnati, attenuazione notturna, si addormenta, orologio", preset_sleepy_name: "Notte Assonnata",
    preset_wall_desc: "Grandi occhi popup con orologio, stanza e tutti gli extra", preset_wall_name: "Tablet a Muro", presets_hint: "I preset sono salvati nelle impostazioni di questa scheda e viaggiano con la dashboard. Salvare con un nome già usato sostituisce quel preset. Fino a {max} preset.",
    presets_load_hint: "Un tocco carica un preset integrato. Caricare cambia solo aspetto e comportamento: satellite ed entità scelti, preset salvati e modalità demo restano uguali. Modifica un integrato, poi salvalo con il tuo nome.", presets_save_label: "Salva le impostazioni attuali come preset", processing: "Sto pensando",
    responding: "Sto parlando", satellite: "Satellite vocale", satellite_hint: "Lascia vuoto per trovare automaticamente il primo assist_satellite.",
    save: "Salva", sec_alert: "Occhi di avviso", sec_clock: "Orologio e titolo brano",
    sec_event: "Ponte eventi", sec_greeting: "Saluto di arrivo", sec_holiday: "Tema festivo",
    sec_label: "Etichetta e demo", sec_language_country: "Lingua e paese", sec_look: "Aspetto",
    sec_mouth: "Bocca ed espressioni", sec_music: "Occhi musica", sec_mute: "Sovrapposizione silenzioso",
    sec_night: "Attenuazione notturna", sec_popup: "Modalità popup", sec_presets: "Preset",
    sec_satellite: "Satellite vocale", sec_sleep: "Sonno automatico", sec_state_colors: "Colore per stato",
    sec_tap: "Azioni tocco", sec_timer: "Occhi timer", sec_touch: "Tocco",
    sec_weather: "Occhi meteo", seconds: "secondi", show_label: "Mostra etichetta",
    show_room: "Mostra nome stanza (satellite attivo)", size: "Dimensione", sleep: "Dorme",
    size_auto: "Auto (rileva lo schermo)", size_fill: "Riempi la scheda",
    size_hint: "Auto rileva lo schermo — telefono, tablet, pannello a muro o desktop — e sceglie la misura giusta, senza superare lo spazio della scheda.",
    size_detected: "Rilevato: {device}, {width}×{height}", device_phone: "telefono", device_tablet: "tablet",
    device_wall: "pannello a muro", device_desktop: "desktop",
    sleep_after: "Dormi dopo", sleep_hint: "Palpebre cadenti, respiro lento, Z. Si sveglia con attività satellite, avviso, evento o tocco. Mai in modalità demo.", sleep_toggle: "Addormentarsi dopo lungo riposo",
    small: "Piccolo", state_colors_hint: "Disattivato = l'unico colore occhi sopra (grigio offline).", state_colors_toggle: "Usa un colore diverso per ogni stato",
    style_cat: "Gatto", style_robot: "Anello robot", style_round: "Rotondo",
    style_sleepy: "Assonnato", tap: "Tocco", timer_entity: "Entità timer",
    timer_hint: "Lascia vuoto per cercare automaticamente: un timer attivo o un'entità Timer list di un satellite vocale (Home Assistant 2026.12).", timer_toggle: "Mostra anello conto alla rovescia + tempo rimasto dei timer", touch_hint: "Le carezze si aggiungono all'azione tocco sotto: le azioni tocco / tieni premuto / doppio tocco funzionano ancora.",
    weather: "Meteo", weather_cloud: "Nuvoloso", weather_entity: "Entità meteo",
    weather_fog: "Nebbia", weather_hint: "Volti sole / luna / nuvola / pioggia / neve / temporale / nebbia / vento. Voce, avviso e musica vincono sempre.", weather_moon: "Notte serena",
    weather_rain: "Pioggia", weather_snow: "Neve", weather_storm: "Temporale",
    weather_sun: "Sole", weather_toggle: "Sbirciata al meteo a riposo", weather_wind: "Vento",
    your_presets: "I tuoi preset",
  },
  nl: {
    action_more_info: "Meer info", action_navigate: "Ga naar dashboardpagina", action_none: "Niets doen",
    action_path_hint: "Pad wordt alleen gebruikt voor \"Ga naar dashboardpagina\". Het moet beginnen met / en binnen Home Assistant blijven.", alert: "Melding", alert_entity: "Meldingsentiteit (deurbel, beweging, alarm…)",
    alert_hint: "Toont de entiteitsnaam. Luisteren/denken/spreken winnen altijd; melding wint van muziek en inactief.", alert_toggle: "Knipper rood als een meldingsentiteit aan staat", background: "Achtergrond",
    bg_card: "Kaart", bg_transparent: "Transparant", blink_speed: "Knippersnelheid",
    builtin_presets: "Ingebouwde presets", clock_date: "Datum opnemen", clock_hint: "Songtitel gebruikt de mediaspeler van Muziekogen. Lange titels scrollen (tenzij verminderde beweging aan staat).",
    clock_toggle: "Toon de tijd onder de ogen", colour_blue: "Blauw", colour_green: "Groen",
    colour_light: "Licht", colour_purple: "Paars", colour_sepia: "Sepia",
    colour_theme: "Thema", country: "Land", country_auto: "Automatisch (Home Assistant-land)",
    country_hint: "Automatisch volgt je Home Assistant-land. Feestdagthema's volgen de kalender van dit land.", country_hint2: "Internationaal gebruikt alleen breed gevierde feestdagen.", days: "dagen",
    delete: "Verwijderen", demo_toggle: "Demomodus (wisselt statussen, negeert satelliet)", dim_idle: "Dimmen wanneer inactief",
    double_tap: "Dubbel tikken", event: "Bericht", event_hint: "Activeer deze gebeurtenis vanuit een automatisering met message / expression / color-gegevens. Zie het README-voorbeeld.",
    event_lasts: "Bericht duurt", event_toggle: "Laat automatiseringen een bericht op de ogen zetten", event_type: "Gebeurtenistype",
    expressions_toggle: "Toon expressiewenkbrauwen (blij / alert / verdrietig)", extra_sat_hint: "Meest actieve satelliet wint: spreken, dan luisteren, dan denken.", extra_satellites: "Extra satellieten (kommagescheiden, optioneel)",
    eye_colour: "Oogkleur", eye_style: "Oogstijl", follow_toggle: "Ogen volgen je vinger / cursor",
    glow: "Gloed", greeting: "Welkom thuis", greeting_entity: "Persoon / apparaat-tracker",
    greeting_hint: "Begroet bij de overgang naar thuis — niet bij eerste laden.", greeting_lasts: "Begroeting duurt", greeting_name: "Welkom thuis, {name}!",
    greeting_text: "Begroetingstekst (optioneel)", greeting_text_hint: "Leeg = \"Welkom thuis, <name>!\"", greeting_toggle: "Blije ogen als iemand thuiskomt",
    hide_idle: "Verbergen wanneer inactief", hol_auto: "Automatisch — verandert automatisch op elke feestdag", hol_birthday: "Verjaardag",
    hol_canada_day: "Dag van Canada", hol_celebration: "Feest", hol_christmas: "Kerstmis",
    hol_easter: "Pasen", hol_halloween: "Halloween", hol_manual: "{name} (handmatig)",
    hol_new_year: "Nieuwjaar", hol_off: "Uit", hol_st_patricks: "Sint-Patricksdag",
    hol_summer: "Zomerzon", hol_thanksgiving: "Thanksgiving", hol_valentines: "Valentijnsdag",
    hol_winter: "Wintersneeuw", hold: "Vasthouden (lang indrukken)", holiday_hint: "Uit = normale ogen (standaard). Automatisch = het thema verandert automatisch op elke feestdag in je land, blijft de hele feestdag aan en gaat daarna terug naar je eigen kleur/stijl/instellingen precies zoals je ze hebt ingesteld. Of kies zelf een feestdag — een handmatige keuze blijft tot je die wijzigt. Verjaardag is alleen handmatig.",
    holiday_label: "Feestdagthema", idle: "Inactief", international: "Internationaal",
    label_text: "Labeltekst (optioneel, overschrijft statuslabel)", language: "Taal", language_auto: "Automatisch (Home Assistant-taal)",
    language_hint: "Automatisch volgt je Home Assistant-taal. Kies een taal om die af te dwingen.", large: "Groot", lead_days: "Automatisch: begin dit aantal dagen vóór elke feestdag",
    lead_hint: "0 = alleen op de feestdag zelf. 7 = een week opbouw (standaard). 30 = een hele maand.", listening: "Luisteren", load: "Laden",
    look_around: "Rondkijken wanneer inactief", media_player: "Mediaspeler", medium: "Middel",
    minutes_idle: "minuten inactief", mouth_hint: "De sprekende mond verschijnt al tijdens het antwoorden; deze voegen de rest van het gezicht toe.", mouth_toggle: "Toon een mond (glimlach, praten, verdrietig, vlak)",
    music: "Muziek", music_hint: "Alleen terwijl de satelliet inactief is — stem wint altijd.", music_toggle: "Dans met equalizerbalken terwijl muziek speelt",
    mute_entity: "Dem-entiteit (schakelaar / binaire sensor / invoer-boolean)", mute_hint: "Aan = gedempt. Toont boven elke satellietstatus.", mute_label_toggle: "Toon label \"Gedempt\"",
    mute_toggle: "Toon dempstreep + badge als de microfoon gedempt is", muted: "Gedempt", night_brightness: "Nachthelderheid",
    night_end: "Nacht eindigt", night_hint: "Vensters over middernacht werken, bijv. 22:00 tot 07:00.", night_start: "Nacht begint",
    night_toggle: "Dim de ogen 's nachts", no_presets: "Nog geen opgeslagen presets. Stel de ogen in zoals je wilt, geef hierboven een naam en sla op.", now_playing_toggle: "Toon songtitel + artiest tijdens afspelen",
    offline: "Offline", peek_every: "Kijk elke", peek_lasts: "Kijken duurt",
    pet_toggle: "Aai het: tik voor blij knipperen + hartjes", popup_hint: "Voor wandtablets. De overlay toont alleen terwijl de satelliet luistert, denkt of spreekt, plus deze vertraging.", popup_stay: "Blijf staan na inactief worden",
    popup_toggle: "Ga volledig scherm als de satelliet wakker wordt", preset_builtin_loaded: "Ingebouwde \"{name}\" geladen. Pas aan en sla daarna op onder je eigen naam.", preset_cat_desc: "Groene kattenogen die van aaien houden",
    preset_cat_name: "Kat", preset_christmas_desc: "Feestdagthema's op Automatisch, warme rode gloed", preset_deleted: "\"{name}\" verwijderd.",
    preset_exists: "\"{name}\" bestaat al — Opslaan vervangt die.", preset_full: "Presetlijst is vol ({max}). Verwijder er een of sla over een bestaande naam op.", preset_hal_desc: "Rode ogen die het scherm overnemen",
    preset_jarvis_desc: "Robotringen, cyaan gloed, volgt je vinger", preset_loaded: "\"{name}\" geladen.", preset_minimal_desc: "Klein, rustig, geen label",
    preset_minimal_name: "Minimaal", preset_name_first: "Geef de preset eerst een naam.", preset_name_placeholder: "bijv. Keuken nacht",
    preset_party_desc: "Statuskleuren, muziekdans, verjaardagsthema", preset_party_name: "Feest", preset_replaced: "\"{name}\"vervangen.",
    preset_saved: "\"{name}\"opgeslagen.", preset_sleepy_desc: "Slaperige ogen, nachtdimmen, dommelt in, klok", preset_sleepy_name: "Slaperige Nacht",
    preset_wall_desc: "Grote pop-upogen met klok, kamer en elke extra", preset_wall_name: "Wandtablet", presets_hint: "Presets worden opgeslagen in de instellingen van deze kaart, dus ze reizen mee met je dashboard. Opslaan met een al gebruikte naam vervangt die preset. Tot {max} presets.",
    presets_load_hint: "Eén tik laadt een ingebouwde preset. Elke preset laden verandert alleen uiterlijk en gedrag — je satelliet- en entiteitskeuzes, opgeslagen presets en demomodus blijven zoals ze zijn. Pas een ingebouwde aan en sla die op onder je eigen naam.", presets_save_label: "Sla de huidige instellingen op als preset", processing: "Denken",
    responding: "Spreken", satellite: "Stemsatelliet", satellite_hint: "Laat leeg om automatisch de eerste assist_satellite te vinden.",
    save: "Opslaan", sec_alert: "Meldingsogen", sec_clock: "Klok & songtitel",
    sec_event: "Gebeurtenisbrug", sec_greeting: "Aankomstbegroeting", sec_holiday: "Feestdagthema",
    sec_label: "Label & demo", sec_language_country: "Taal & land", sec_look: "Uiterlijk",
    sec_mouth: "Mond & expressies", sec_music: "Muziekogen", sec_mute: "Dempoverlay",
    sec_night: "Nachtdimmen", sec_popup: "Pop-upmodus", sec_presets: "Presets",
    sec_satellite: "Stemsatelliet", sec_sleep: "Automatisch slapen", sec_state_colors: "Kleur per status",
    sec_tap: "Tikacties", sec_timer: "Timerogen", sec_touch: "Aanraken",
    sec_weather: "Weerogen", seconds: "seconden", show_label: "Label tonen",
    show_room: "Kamenaam tonen (actieve satelliet)", size: "Grootte", sleep: "Slapen",
    size_auto: "Auto (scherm detecteren)", size_fill: "Kaart vullen",
    size_hint: "Auto detecteert je scherm — telefoon, tablet, wandpaneel of desktop — en kiest de juiste maat, nooit groter dan de kaartplek.",
    size_detected: "Gedetecteerd: {device}, {width}×{height}", device_phone: "telefoon", device_tablet: "tablet",
    device_wall: "wandpaneel", device_desktop: "desktop",
    sleep_after: "Slapen na", sleep_hint: "Hangende oogleden, langzame ademhaling, Z. Wordt wakker bij satellietactiviteit, melding, gebeurtenis of tik. Nooit in demomodus.", sleep_toggle: "Indommelen na lang inactief",
    small: "Klein", state_colors_hint: "Uit = de ene oogkleur hierboven (grijs wanneer offline).", state_colors_toggle: "Gebruik een andere kleur voor elke status",
    style_cat: "Kat", style_robot: "Robotring", style_round: "Rond",
    style_sleepy: "Slaperig", tap: "Tikken", timer_entity: "Timerentiteit",
    timer_hint: "Laat leeg om automatisch te vinden: een actieve timer, of een Timer list-entiteit van een stemsatelliet (Home Assistant 2026.12).", timer_toggle: "Toon aftelring + resterende tijd voor timers", touch_hint: "Aaien gebeurt naast de tikactie hieronder — je tik- / vasthoud- / dubbeltikacties worden nog steeds uitgevoerd.",
    weather: "Weer", weather_cloud: "Bewolkt", weather_entity: "Weerentiteit",
    weather_fog: "Mistig", weather_hint: "Zon- / maan- / wolk- / regen- / sneeuw- / storm- / mist- / windgezichten. Stem, melding en muziek winnen altijd.", weather_moon: "Heldere nacht",
    weather_rain: "Regenachtig", weather_snow: "Sneeuwachtig", weather_storm: "Stormachtig",
    weather_sun: "Zonnig", weather_toggle: "Kijk naar het weer terwijl inactief", weather_wind: "Winderig",
    your_presets: "Jouw presets",
  },
  pl: {
    action_more_info: "Więcej informacji", action_navigate: "Przejdź do strony pulpitu", action_none: "Nic nie rób",
    action_path_hint: "Ścieżka jest używana tylko dla „Przejdź do strony pulpitu”. Musi zaczynać się od / i pozostawać w Home Assistant.", alert: "Alert", alert_entity: "Encja alertu (dzwonek, ruch, alarm…)",
    alert_hint: "Pokazuje nazwę encji. Słuchanie/myślenie/mówienie zawsze wygrywają; alert wygrywa z muzyką i bezczynnością.", alert_toggle: "Migaj na czerwono, gdy encja alertu jest włączona", background: "Tło",
    bg_card: "Karta", bg_transparent: "Przezroczyste", blink_speed: "Szybkość migania",
    builtin_presets: "Wbudowane presety", clock_date: "Dołącz datę", clock_hint: "Tytuł utworu używa odtwarzacza multimediów Oczu muzyki. Długie tytuły przewijają się (chyba że włączono ograniczenie ruchu).",
    clock_toggle: "Pokaż czas pod oczami", colour_blue: "Niebieski", colour_green: "Zielony",
    colour_light: "Jasny", colour_purple: "Fioletowy", colour_sepia: "Sepia",
    colour_theme: "Motyw", country: "Kraj", country_auto: "Automatycznie (kraj Home Assistant)",
    country_hint: "Automatycznie podąża za krajem Home Assistant. Motywy świąteczne podążają za kalendarzem tego kraju.", country_hint2: "Międzynarodowy używa tylko powszechnie obchodzonych świąt.", days: "dni",
    delete: "Usuń", demo_toggle: "Tryb demo (zmienia stany, ignoruje satelitę)", dim_idle: "Przyciemnij w bezczynności",
    double_tap: "Podwójne stuknięcie", event: "Wiadomość", event_hint: "Wyzwól to zdarzenie z automatyzacji danymi message / expression / color. Zobacz przykład w README.",
    event_lasts: "Wiadomość trwa", event_toggle: "Pozwól automatyzacjom umieszczać wiadomość na oczach", event_type: "Typ zdarzenia",
    expressions_toggle: "Pokaż brwi ekspresji (radosne / czujne / smutne)", extra_sat_hint: "Wygrywa najbardziej aktywna satelita: mówienie, potem słuchanie, potem myślenie.", extra_satellites: "Dodatkowe satelity (oddzielone przecinkami, opcjonalnie)",
    eye_colour: "Kolor oczu", eye_style: "Styl oczu", follow_toggle: "Oczy podążają za palcem / kursorem",
    glow: "Poświata", greeting: "Witaj w domu", greeting_entity: "Osoba / lokalizator urządzenia",
    greeting_hint: "Wita przy zmianie na dom — nie przy pierwszym ładowaniu.", greeting_lasts: "Powitanie trwa", greeting_name: "Witaj w domu, {name}!",
    greeting_text: "Tekst powitania (opcjonalnie)", greeting_text_hint: "Puste = „Witaj w domu, <name>!”", greeting_toggle: "Radosne oczy, gdy ktoś wraca do domu",
    hide_idle: "Ukryj w bezczynności", hol_auto: "Automatycznie — zmienia się automatycznie w każde święto", hol_birthday: "Urodziny",
    hol_canada_day: "Dzień Kanady", hol_celebration: "Świętowanie", hol_christmas: "Boże Narodzenie",
    hol_easter: "Wielkanoc", hol_halloween: "Halloween", hol_manual: "{name} (ręcznie)",
    hol_new_year: "Nowy Rok", hol_off: "Wyłączone", hol_st_patricks: "Dzień Świętego Patryka",
    hol_summer: "Letnie słońce", hol_thanksgiving: "Święto Dziękczynienia", hol_valentines: "Walentynki",
    hol_winter: "Zimowy śnieg", hold: "Przytrzymaj (długie naciśnięcie)", holiday_hint: "Wyłączone = normalne oczy (domyślnie). Automatycznie = motyw zmienia się automatycznie w każde święto w twoim kraju, pozostaje przez całe święto, a potem wraca do twojego koloru/stylu/ustawień dokładnie tak, jak je ustawiłeś. Możesz też sam wybrać jedno święto — ręczny wybór pozostaje, aż go zmienisz. Urodziny tylko ręcznie.",
    holiday_label: "Motyw świąteczny", idle: "Bezczynny", international: "Międzynarodowy",
    label_text: "Tekst etykiety (opcjonalnie, zastępuje etykietę stanu)", language: "Język", language_auto: "Automatycznie (język Home Assistant)",
    language_hint: "Automatycznie podąża za językiem Home Assistant. Wybierz język, aby go wymusić.", large: "Duży", lead_days: "Automatycznie: zacznij tyle dni przed każdym świętem",
    lead_hint: "0 = tylko w samo święto. 7 = tydzień budowania nastroju (domyślnie). 30 = cały miesiąc.", listening: "Słuchanie", load: "Wczytaj",
    look_around: "Rozglądaj się w bezczynności", media_player: "Odtwarzacz multimediów", medium: "Średni",
    minutes_idle: "minut bezczynności", mouth_hint: "Mówiące usta pokazują się już podczas odpowiadania; te dodają resztę twarzy.", mouth_toggle: "Pokaż usta (uśmiech, mówienie, smutne, płaskie)",
    music: "Muzyka", music_hint: "Tylko gdy satelita jest bezczynna — głos zawsze wygrywa.", music_toggle: "Tańcz z paskami korektora, gdy gra muzyka",
    mute_entity: "Encja wyciszenia (przełącznik / czujnik binarny / pomocnik logiczny)", mute_hint: "Włączone = wyciszone. Pokazuje się nad każdym stanem satelity.", mute_label_toggle: "Pokaż etykietę „Wyciszone”",
    mute_toggle: "Pokaż ukośnik wyciszenia + znaczek, gdy mikrofon jest wyciszony", muted: "Wyciszone", night_brightness: "Jasność nocna",
    night_end: "Noc kończy się", night_hint: "Okna przez północ działają, np. 22:00 do 07:00.", night_start: "Noc zaczyna się",
    night_toggle: "Przyciemnij oczy w nocy", no_presets: "Brak zapisanych presetów. Ustaw oczy, jak lubisz, nazwij powyżej i zapisz.", now_playing_toggle: "Pokaż tytuł utworu + wykonawcę podczas odtwarzania",
    offline: "Offline", peek_every: "Zaglądaj co", peek_lasts: "Zaglądanie trwa",
    pet_toggle: "Pogłaszcz: stuknij dla radosnego mrugnięcia + serc", popup_hint: "Dla tabletów ściennych. Nakładka pokazuje się tylko, gdy satelita słucha, myśli lub mówi, plus to opóźnienie.", popup_stay: "Zostań po przejściu w bezczynność",
    popup_toggle: "Przejdź na pełny ekran, gdy satelita się obudzi", preset_builtin_loaded: "Wczytano wbudowany „{name}”. Dostosuj go, potem zapisz pod własną nazwą.", preset_cat_desc: "Zielone kocie oczy, które uwielbiają głaskanie",
    preset_cat_name: "Kot", preset_christmas_desc: "Motywy świąteczne na Automatycznie, ciepła czerwona poświata", preset_deleted: "Usunięto „{name}”.",
    preset_exists: "„{name}” już istnieje — Zapisz go zastąpi.", preset_full: "Lista presetów jest pełna ({max}). Usuń jeden albo zapisz na istniejącej nazwie.", preset_hal_desc: "Czerwone oczy, które przejmują ekran",
    preset_jarvis_desc: "Pierścienie robota, cyjanowa poświata, podąża za palcem", preset_loaded: "Wczytano „{name}”.", preset_minimal_desc: "Mały, cichy, bez etykiety",
    preset_minimal_name: "Minimalny", preset_name_first: "Najpierw nazwij preset.", preset_name_placeholder: "np. Kuchnia noc",
    preset_party_desc: "Kolory stanów, taniec muzyki, motyw urodzinowy", preset_party_name: "Impreza", preset_replaced: "Zastąpiono „{name}”.",
    preset_saved: "Zapisano „{name}”.", preset_sleepy_desc: "Senna oczy, przyciemnienie nocne, zasypia, zegar", preset_sleepy_name: "Senna noc",
    preset_wall_desc: "Duże wyskakujące oczy z zegarem, pokojem i każdym dodatkiem", preset_wall_name: "Tablet ścienny", presets_hint: "Presety zapisują się w ustawieniach tej karty, więc podróżują z pulpitem. Zapisanie pod już używaną nazwą zastępuje ten preset. Do {max} presetów.",
    presets_load_hint: "Jedno stuknięcie wczytuje wbudowany. Wczytanie dowolnego presetu zmienia tylko wygląd i zachowanie — wybory satelity i encji, zapisane presety i tryb demo pozostają bez zmian. Dostosuj wbudowany, potem zapisz pod własną nazwą.", presets_save_label: "Zapisz bieżące ustawienia jako preset", processing: "Myślenie",
    responding: "Mówienie", satellite: "Satelita głosowa", satellite_hint: "Pozostaw puste, aby automatycznie znaleźć pierwszą assist_satellite.",
    save: "Zapisz", sec_alert: "Oczy alertu", sec_clock: "Zegar i tytuł utworu",
    sec_event: "Most zdarzeń", sec_greeting: "Powitanie przy przybyciu", sec_holiday: "Motyw świąteczny",
    sec_label: "Etykieta i demo", sec_language_country: "Język i kraj", sec_look: "Wygląd",
    sec_mouth: "Usta i ekspresje", sec_music: "Oczy muzyki", sec_mute: "Nakładka wyciszenia",
    sec_night: "Przyciemnienie nocne", sec_popup: "Tryb wyskakujący", sec_presets: "Presety",
    sec_satellite: "Satelita głosowa", sec_sleep: "Automatyczny sen", sec_state_colors: "Kolor dla stanu",
    sec_tap: "Akcje stuknięcia", sec_timer: "Oczy timera", sec_touch: "Dotyk",
    sec_weather: "Oczy pogody", seconds: "sekund", show_label: "Pokaż etykietę",
    show_room: "Pokaż nazwę pokoju (aktywna satelita)", size: "Rozmiar", sleep: "Spanie",
    size_auto: "Auto (wykryj ekran)", size_fill: "Wypełnij kartę",
    size_hint: "Auto wykrywa ekran — telefon, tablet, panel ścienny lub komputer — i dobiera rozmiar, nie większy niż miejsce karty.",
    size_detected: "Wykryto: {device}, {width}×{height}", device_phone: "telefon", device_tablet: "tablet",
    device_wall: "panel ścienny", device_desktop: "komputer",
    sleep_after: "Śpij po", sleep_hint: "Opadające powieki, powolny oddech, Z. Budzi się przy aktywności satelity, alercie, zdarzeniu lub stuknięciu. Nigdy w trybie demo.", sleep_toggle: "Zasypiaj po długiej bezczynności",
    small: "Mały", state_colors_hint: "Wyłączone = jeden kolor oczu powyżej (szary offline).", state_colors_toggle: "Użyj innego koloru dla każdego stanu",
    style_cat: "Kot", style_robot: "Pierścień robota", style_round: "Okrągłe",
    style_sleepy: "Senna", tap: "Stuknięcie", timer_entity: "Encja timera",
    timer_hint: "Pozostaw puste, aby automatycznie znaleźć: aktywny timer albo encję Timer list satelity głosowej (Home Assistant 2026.12).", timer_toggle: "Pokaż pierścień odliczania + pozostały czas timerów", touch_hint: "Głaskanie odbywa się dodatkowo do akcji stuknięcia poniżej — akcje stuknięcia / przytrzymania / podwójnego stuknięcia nadal działają.",
    weather: "Pogoda", weather_cloud: "Pochmurno", weather_entity: "Encja pogody",
    weather_fog: "Mglisto", weather_hint: "Twarze słońca / księżyca / chmury / deszczu / śniegu / burzy / mgły / wiatru. Głos, alert i muzyka zawsze wygrywają.", weather_moon: "Pogodna noc",
    weather_rain: "Deszczowo", weather_snow: "Śnieżnie", weather_storm: "Burzowo",
    weather_sun: "Słonecznie", weather_toggle: "Zaglądaj do pogody w bezczynności", weather_wind: "Wietrznie",
    your_presets: "Twoje presety",
  },
  sv: {
    action_more_info: "Mer info", action_navigate: "Gå till instrumentpanelssida", action_none: "Gör ingenting",
    action_path_hint: "Sökvägen används bara för ”Gå till instrumentpanelssida”. Den måste börja med / och stanna inom Home Assistant.", alert: "Varning", alert_entity: "Varningsentitet (dörrklocka, rörelse, larm…)",
    alert_hint: "Visar entitetens namn. Lyssnar/tänker/talar vinner alltid; varning slår musik och viloläge.", alert_toggle: "Blinka rött när en varningsentitet är på", background: "Bakgrund",
    bg_card: "Kort", bg_transparent: "Genomskinlig", blink_speed: "Blinkhastighet",
    builtin_presets: "Inbyggda förinställningar", clock_date: "Inkludera datumet", clock_hint: "Låttiteln använder musikögonens mediaspelare. Långa titlar rullar (om inte reducerad rörelse är på).",
    clock_toggle: "Visa tiden under ögonen", colour_blue: "Blå", colour_green: "Grön",
    colour_light: "Ljus", colour_purple: "Lila", colour_sepia: "Sepia",
    colour_theme: "Tema", country: "Land", country_auto: "Auto (Home Assistant-land)",
    country_hint: "Auto följer ditt Home Assistant-land. Högtidsteman följer detta lands kalender.", country_hint2: "Internationellt använder bara allmänt firade högtider.", days: "dagar",
    delete: "Ta bort", demo_toggle: "Demoläge (växlar tillstånd, ignorerar satellit)", dim_idle: "Dimma vid viloläge",
    double_tap: "Dubbeltryck", event: "Meddelande", event_hint: "Utlös denna händelse från en automation med message / expression / color-data. Se README-exemplet.",
    event_lasts: "Meddelandet varar", event_toggle: "Låt automationer lägga ett meddelande på ögonen", event_type: "Händelsetyp",
    expressions_toggle: "Visa uttrycksbryn (glad / alert / ledsen)", extra_sat_hint: "Mest aktiva satellit vinner: talar, sedan lyssnar, sedan tänker.", extra_satellites: "Extra satelliter (kommaseparerade, valfritt)",
    eye_colour: "Ögonfärg", eye_style: "Ögonstil", follow_toggle: "Ögonen följer ditt finger / markören",
    glow: "Glöd", greeting: "Välkommen hem", greeting_entity: "Person / enhetsspårare",
    greeting_hint: "Hälsar vid övergången till hemma — inte vid första laddning.", greeting_lasts: "Hälsningen varar", greeting_name: "Välkommen hem, {name}!",
    greeting_text: "Hälsningstext (valfritt)", greeting_text_hint: "Tomt = ”Välkommen hem, <name>!”", greeting_toggle: "Glada ögon när någon kommer hem",
    hide_idle: "Dölj vid viloläge", hol_auto: "Auto — ändras automatiskt på varje högtid", hol_birthday: "Födelsedag",
    hol_canada_day: "Kanadadagen", hol_celebration: "Firande", hol_christmas: "Jul",
    hol_easter: "Påsk", hol_halloween: "Halloween", hol_manual: "{name} (manuell)",
    hol_new_year: "Nyår", hol_off: "Av", hol_st_patricks: "Sankt Patricks dag",
    hol_summer: "Sommarsol", hol_thanksgiving: "Thanksgiving", hol_valentines: "Alla hjärtans dag",
    hol_winter: "Vintersnö", hold: "Håll (långt tryck)", holiday_hint: "Av = normala ögon (standard). Auto = temat ändras automatiskt på varje högtid i ditt land, stannar hela högtiden och går sedan tillbaka till din egen färg/stil/inställningar exakt som du ställt in dem. Eller välj en högtid själv — ett manuellt val stannar tills du ändrar det. Födelsedag är bara manuell.",
    holiday_label: "Högtidstema", idle: "Viloläge", international: "Internationellt",
    label_text: "Etiketttext (valfritt, åsidosätter tillståndsetikett)", language: "Språk", language_auto: "Auto (Home Assistant-språk)",
    language_hint: "Auto följer ditt Home Assistant-språk. Välj ett språk för att tvinga det.", large: "Stor", lead_days: "Auto: börja så här många dagar före varje högtid",
    lead_hint: "0 = bara på själva högtiden. 7 = en veckas uppbyggnad (standard). 30 = en hel månad.", listening: "Lyssnar", load: "Ladda",
    look_around: "Se dig omkring vid viloläge", media_player: "Mediaspelare", medium: "Mellan",
    minutes_idle: "minuter i viloläge", mouth_hint: "Den talande munnen visas redan medan den svarar; dessa lägger till resten av ansiktet.", mouth_toggle: "Visa en mun (leende, pratande, ledsen, platt)",
    music: "Musik", music_hint: "Bara medan satelliten är i viloläge — röst vinner alltid.", music_toggle: "Dansa med equalizerstaplar medan musik spelas",
    mute_entity: "Tystningsentitet (brytare / binär sensor / input boolean)", mute_hint: "På = tystad. Visas över alla satellittillstånd.", mute_label_toggle: "Visa etiketten ”Tystad”",
    mute_toggle: "Visa tystningsstreck + märke när mikrofonen är tystad", muted: "Tystad", night_brightness: "Nattljusstyrka",
    night_end: "Natten slutar", night_hint: "Fönster över midnatt fungerar, t.ex. 22:00 till 07:00.", night_start: "Natten börjar",
    night_toggle: "Dimma ögonen på natten", no_presets: "Inga sparade förinställningar än. Ställ in ögonen som du vill, namnge ovan och spara.", now_playing_toggle: "Visa låttitel + artist medan det spelas",
    offline: "Offline", peek_every: "Kika var", peek_lasts: "Kikandet varar",
    pet_toggle: "Klappa den: tryck för glad blinkning + hjärtan", popup_hint: "För väggplattor. Överlägget visas bara medan satelliten lyssnar, tänker eller talar, plus denna fördröjning.", popup_stay: "Stanna uppe efter viloläge",
    popup_toggle: "Gå till helskärm när satelliten vaknar", preset_builtin_loaded: "Laddade inbyggda ”{name}”. Justera den, spara sedan under eget namn.", preset_cat_desc: "Gröna kattögon som älskar att klappas",
    preset_cat_name: "Katt", preset_christmas_desc: "Högtidsteman på Auto, varm röd glöd", preset_deleted: "Tog bort ”{name}”.",
    preset_exists: "”{name}” finns redan — Spara ersätter den.", preset_full: "Förinställningslistan är full ({max}). Ta bort en, eller spara över ett befintligt namn.", preset_hal_desc: "Röda ögon som tar över skärmen",
    preset_jarvis_desc: "Robotringar, cyanglöd, följer ditt finger", preset_loaded: "Laddade ”{name}”.", preset_minimal_desc: "Liten, tyst, ingen etikett",
    preset_minimal_name: "Minimal", preset_name_first: "Ge förinställningen ett namn först.", preset_name_placeholder: "t.ex. Kök natt",
    preset_party_desc: "Tillståndsfärger, musikdans, födelsedagstema", preset_party_name: "Fest", preset_replaced: "Ersatte ”{name}”.",
    preset_saved: "Sparade ”{name}”.", preset_sleepy_desc: "Sömniga ögon, nattdimning, somnar, klocka", preset_sleepy_name: "Sömnig natt",
    preset_wall_desc: "Stora popup-ögon med klocka, rum och varje extra", preset_wall_name: "Väggplatta", presets_hint: "Förinställningar sparas i detta korts inställningar, så de följer med din instrumentpanel. Att spara med ett namn du redan använt ersätter den förinställningen. Upp till {max} förinställningar.",
    presets_load_hint: "Ett tryck laddar en inbyggd. Att ladda en förinställning ändrar bara utseende och beteende — dina satellit- och entitetsval, sparade förinställningar och demoläge förblir som de är. Justera en inbyggd, spara sedan under eget namn.", presets_save_label: "Spara nuvarande inställningar som förinställning", processing: "Tänker",
    responding: "Talar", satellite: "Röstsatellit", satellite_hint: "Lämna tomt för att automatiskt hitta första assist_satellite.",
    save: "Spara", sec_alert: "Varningsögon", sec_clock: "Klocka & låttitel",
    sec_event: "Händelsebrygga", sec_greeting: "Ankomsthälsning", sec_holiday: "Högtidstema",
    sec_label: "Etikett & demo", sec_language_country: "Språk & land", sec_look: "Utseende",
    sec_mouth: "Mun & uttryck", sec_music: "Musikögon", sec_mute: "Tystningsöverlägg",
    sec_night: "Nattdimning", sec_popup: "Popup-läge", sec_presets: "Förinställningar",
    sec_satellite: "Röstsatellit", sec_sleep: "Autosömn", sec_state_colors: "Färg per tillstånd",
    sec_tap: "Tryckåtgärder", sec_timer: "Timerögon", sec_touch: "Beröring",
    sec_weather: "Väderögon", seconds: "sekunder", show_label: "Visa etikett",
    show_room: "Visa rumsnamn (aktiv satellit)", size: "Storlek", sleep: "Sover",
    size_auto: "Auto (känn av skärmen)", size_fill: "Fyll kortet",
    size_hint: "Auto känner av skärmen — telefon, surfplatta, väggpanel eller dator — och väljer rätt storlek, aldrig större än kortets plats.",
    size_detected: "Upptäckt: {device}, {width}×{height}", device_phone: "telefon", device_tablet: "surfplatta",
    device_wall: "väggpanel", device_desktop: "dator",
    sleep_after: "Sov efter", sleep_hint: "Hängande ögonlock, långsam andning, Z. Vaknar vid satellitaktivitet, varning, händelse eller tryck. Aldrig i demoläge.", sleep_toggle: "Somna efter långt viloläge",
    small: "Liten", state_colors_hint: "Av = den enda ögonfärgen ovan (grå offline).", state_colors_toggle: "Använd olika färg för varje tillstånd",
    style_cat: "Katt", style_robot: "Robotring", style_round: "Rund",
    style_sleepy: "Sömnig", tap: "Tryck", timer_entity: "Timerentitet",
    timer_hint: "Lämna tomt för att automatiskt hitta: en aktiv timer, eller en Timer list-entitet från röstsatellit (Home Assistant 2026.12).", timer_toggle: "Visa nedräkningsring + tid kvar för timers", touch_hint: "Klappning sker utöver tryckåtgärden nedan — dina tryck- / håll- / dubbeltrycksåtgärder körs fortfarande.",
    weather: "Väder", weather_cloud: "Molnigt", weather_entity: "Väderentitet",
    weather_fog: "Dimmigt", weather_hint: "Sol- / mån- / moln- / regn- / snö- / storm- / dim- / vindansikten. Röst, varning och musik vinner alltid.", weather_moon: "Klar natt",
    weather_rain: "Regnigt", weather_snow: "Snöigt", weather_storm: "Stormigt",
    weather_sun: "Soligt", weather_toggle: "Kika på vädret i viloläge", weather_wind: "Blåsigt",
    your_presets: "Dina förinställningar",
  },
  da: {
    action_more_info: "Mere info", action_navigate: "Gå til dashboardside", action_none: "Gør ingenting",
    action_path_hint: "Stien bruges kun til ”Gå til dashboardside”. Den skal starte med / og blive inden for Home Assistant.", alert: "Alarm", alert_entity: "Alarmentitet (dørklokke, bevægelse, alarm…)",
    alert_hint: "Viser entitetsnavnet. Lytter/tænker/taler vinder altid; alarm slår musik og inaktiv.", alert_toggle: "Blink rødt, når en alarmentitet er tændt", background: "Baggrund",
    bg_card: "Kort", bg_transparent: "Gennemsigtig", blink_speed: "Blinkhastighed",
    builtin_presets: "Indbyggede forudindstillinger", clock_date: "Medtag datoen", clock_hint: "Sangtitlen bruger musikøjenes medieafspiller. Lange titler ruller (medmindre reduceret bevægelse er tændt).",
    clock_toggle: "Vis tiden under øjnene", colour_blue: "Blå", colour_green: "Grøn",
    colour_light: "Lys", colour_purple: "Lilla", colour_sepia: "Sepia",
    colour_theme: "Tema", country: "Land", country_auto: "Auto (Home Assistant-land)",
    country_hint: "Auto følger dit Home Assistant-land. Højtidstemaer følger dette lands kalender.", country_hint2: "International bruger kun bredt fejrede højtider.", days: "dage",
    delete: "Slet", demo_toggle: "Demotilstand (skifter tilstande, ignorerer satellit)", dim_idle: "Dæmp ved inaktiv",
    double_tap: "Dobbelttryk", event: "Besked", event_hint: "Udløs denne hændelse fra en automatisering med message / expression / color-data. Se README-eksemplet.",
    event_lasts: "Beskeden varer", event_toggle: "Lad automatiseringer lægge en besked på øjnene", event_type: "Hændelsestype",
    expressions_toggle: "Vis udtryksbryn (glad / alert / trist)", extra_sat_hint: "Mest aktive satellit vinder: taler, så lytter, så tænker.", extra_satellites: "Ekstra satellitter (kommaadskilt, valgfrit)",
    eye_colour: "Øjenfarve", eye_style: "Øjenstil", follow_toggle: "Øjnene følger din finger / markør",
    glow: "Glød", greeting: "Velkommen hjem", greeting_entity: "Person / enhedstracker",
    greeting_hint: "Hilser ved skiftet til hjemme — ikke ved første indlæsning.", greeting_lasts: "Hilsnen varer", greeting_name: "Velkommen hjem, {name}!",
    greeting_text: "Hilsetekst (valgfrit)", greeting_text_hint: "Tom = ”Velkommen hjem, <name>!”", greeting_toggle: "Glade øjne, når nogen kommer hjem",
    hide_idle: "Skjul ved inaktiv", hol_auto: "Auto — ændrer sig automatisk på hver højtid", hol_birthday: "Fødselsdag",
    hol_canada_day: "Canadas nationaldag", hol_celebration: "Fejring", hol_christmas: "Jul",
    hol_easter: "Påske", hol_halloween: "Halloween", hol_manual: "{name} (manuel)",
    hol_new_year: "Nytår", hol_off: "Fra", hol_st_patricks: "Sankt Patricks dag",
    hol_summer: "Sommersol", hol_thanksgiving: "Thanksgiving", hol_valentines: "Valentinsdag",
    hol_winter: "Vintersne", hold: "Hold (langt tryk)", holiday_hint: "Fra = normale øjne (standard). Auto = temaet ændrer sig automatisk på hver højtid i dit land, bliver hele højtiden og går derefter tilbage til din egen farve/stil/indstillinger præcis som du satte dem. Eller vælg selv en enkelt højtid — et manuelt valg bliver, til du ændrer det. Fødselsdag er kun manuel.",
    holiday_label: "Højtidstema", idle: "Inaktiv", international: "International",
    label_text: "Etikettekst (valgfrit, tilsidesætter tilstandsetiket)", language: "Sprog", language_auto: "Auto (Home Assistant-sprog)",
    language_hint: "Auto følger dit Home Assistant-sprog. Vælg et sprog for at tvinge det.", large: "Stor", lead_days: "Auto: start så mange dage før hver højtid",
    lead_hint: "0 = kun på selve højtiden. 7 = en uges opbygning (standard). 30 = en hel måned.", listening: "Lytter", load: "Indlæs",
    look_around: "Se dig omkring ved inaktiv", media_player: "Medieafspiller", medium: "Mellem",
    minutes_idle: "minutter inaktiv", mouth_hint: "Den talende mund vises allerede under svar; disse tilføjer resten af ansigtet.", mouth_toggle: "Vis en mund (smil, talende, trist, flad)",
    music: "Musik", music_hint: "Kun mens satellitten er inaktiv — stemme vinder altid.", music_toggle: "Dans med equalizerbjælker, mens musik spiller",
    mute_entity: "Lydløs-entitet (kontakt / binær sensor / input boolean)", mute_hint: "Til = lydløs. Vises over enhver satellittilstand.", mute_label_toggle: "Vis etiketten ”Lydløs”",
    mute_toggle: "Vis lydløs-streg + mærke, når mikrofonen er lydløs", muted: "Lydløs", night_brightness: "Natlysstyrke",
    night_end: "Natten slutter", night_hint: "Vinduer over midnat virker, f.eks. 22:00 til 07:00.", night_start: "Natten starter",
    night_toggle: "Dæmp øjnene om natten", no_presets: "Ingen gemte forudindstillinger endnu. Sæt øjnene op, som du vil, navngiv ovenfor og gem.", now_playing_toggle: "Vis sangtitel + kunstner under afspilning",
    offline: "Offline", peek_every: "Kig hver", peek_lasts: "Kigget varer",
    pet_toggle: "Kæl for den: tryk for glad blink + hjerter", popup_hint: "Til vægtablets. Overlejringen vises kun, mens satellitten lytter, tænker eller taler, plus denne forsinkelse.", popup_stay: "Bliv oppe efter inaktiv",
    popup_toggle: "Gå i fuld skærm, når satellitten vågner", preset_builtin_loaded: "Indlæste indbyggede ”{name}”. Justér den, gem så under dit eget navn.", preset_cat_desc: "Grønne katteøjne, der elsker at blive kælet",
    preset_cat_name: "Kat", preset_christmas_desc: "Højtidstemaer på Auto, varm rød glød", preset_deleted: "Slettede ”{name}”.",
    preset_exists: "”{name}” findes allerede — Gem erstatter den.", preset_full: "Listen over forudindstillinger er fuld ({max}). Slet en, eller gem over et eksisterende navn.", preset_hal_desc: "Røde øjne, der overtager skærmen",
    preset_jarvis_desc: "Robotringe, cyan glød, følger din finger", preset_loaded: "Indlæste ”{name}”.", preset_minimal_desc: "Lille, stille, ingen etiket",
    preset_minimal_name: "Minimal", preset_name_first: "Giv forudindstillingen et navn først.", preset_name_placeholder: "f.eks. Køkken nat",
    preset_party_desc: "Tilstandsfarver, musikdans, fødselsdagstema", preset_party_name: "Fest", preset_replaced: "Erstattede ”{name}”.",
    preset_saved: "Gemte ”{name}”.", preset_sleepy_desc: "Søvnige øjne, natdæmpning, falder i søvn, ur", preset_sleepy_name: "Søvnig nat",
    preset_wall_desc: "Store popup-øjne med ur, rum og hver ekstra", preset_wall_name: "Vægtablet", presets_hint: "Forudindstillinger gemmes i dette korts indstillinger, så de følger med dit dashboard. Gemning med et navn, du allerede har brugt, erstatter den forudindstilling. Op til {max} forudindstillinger.",
    presets_load_hint: "Et tryk indlæser en indbygget. Indlæsning af enhver forudindstilling ændrer kun udseende og adfærd — dine satellit- og entitetsvalg, gemte forudindstillinger og demotilstand forbliver som de er. Justér en indbygget, gem så under dit eget navn.", presets_save_label: "Gem de nuværende indstillinger som forudindstilling", processing: "Tænker",
    responding: "Taler", satellite: "Stemmesatellit", satellite_hint: "Lad tom for automatisk at finde den første assist_satellite.",
    save: "Gem", sec_alert: "Alarmøjne", sec_clock: "Ur & sangtitel",
    sec_event: "Hændelsesbro", sec_greeting: "Ankomsthilsen", sec_holiday: "Højtidstema",
    sec_label: "Etiket & demo", sec_language_country: "Sprog & land", sec_look: "Udseende",
    sec_mouth: "Mund & udtryk", sec_music: "Musikøjne", sec_mute: "Lydløs-overlejring",
    sec_night: "Natdæmpning", sec_popup: "Popup-tilstand", sec_presets: "Forudindstillinger",
    sec_satellite: "Stemmesatellit", sec_sleep: "Autosøvn", sec_state_colors: "Farve pr. tilstand",
    sec_tap: "Trykhandlinger", sec_timer: "Timerøjne", sec_touch: "Berøring",
    sec_weather: "Vejrøjne", seconds: "sekunder", show_label: "Vis etiket",
    show_room: "Vis rumnavn (aktiv satellit)", size: "Størrelse", sleep: "Sover",
    size_auto: "Auto (registrer skærmen)", size_fill: "Fyld kortet",
    size_hint: "Auto registrerer skærmen — telefon, tablet, vægpanel eller computer — og vælger den rigtige størrelse, aldrig større end kortets plads.",
    size_detected: "Registreret: {device}, {width}×{height}", device_phone: "telefon", device_tablet: "tablet",
    device_wall: "vægpanel", device_desktop: "computer",
    sleep_after: "Sov efter", sleep_hint: "Hængende øjenlåg, langsom vejrtrækning, Z. Vågner ved satellitaktivitet, alarm, hændelse eller tryk. Aldrig i demotilstand.", sleep_toggle: "Fald i søvn efter lang inaktivitet",
    small: "Lille", state_colors_hint: "Fra = den ene øjenfarve ovenfor (grå offline).", state_colors_toggle: "Brug en anden farve til hver tilstand",
    style_cat: "Kat", style_robot: "Robotring", style_round: "Rund",
    style_sleepy: "Søvnig", tap: "Tryk", timer_entity: "Timerentitet",
    timer_hint: "Lad tom for automatisk at finde: en aktiv timer eller en Timer list-entitet fra stemmesatellit (Home Assistant 2026.12).", timer_toggle: "Vis nedtællingsring + tid tilbage for timere", touch_hint: "Kælen sker ud over trykhandlingen nedenfor — dine tryk- / hold- / dobbelttrykhandlinger kører stadig.",
    weather: "Vejr", weather_cloud: "Overskyet", weather_entity: "Vejrentitet",
    weather_fog: "Tåget", weather_hint: "Sol- / måne- / sky- / regn- / sne- / storm- / tåge- / vindansigter. Stemme, alarm og musik vinder altid.", weather_moon: "Klar nat",
    weather_rain: "Regnfuldt", weather_snow: "Snefuldt", weather_storm: "Stormfuldt",
    weather_sun: "Solrigt", weather_toggle: "Kig på vejret ved inaktiv", weather_wind: "Blæsende",
    your_presets: "Dine forudindstillinger",
  },
  nb: {
    action_more_info: "Mer info", action_navigate: "Gå til dashbordside", action_none: "Gjør ingenting",
    action_path_hint: "Stien brukes bare for «Gå til dashbordside». Den må starte med / og bli innenfor Home Assistant.", alert: "Varsel", alert_entity: "Varselentitet (dørklokke, bevegelse, alarm…)",
    alert_hint: "Viser entitetsnavnet. Lytter/tenker/snakker vinner alltid; varsel slår musikk og inaktiv.", alert_toggle: "Blink rødt når en varselentitet er på", background: "Bakgrunn",
    bg_card: "Kort", bg_transparent: "Gjennomsiktig", blink_speed: "Blinkehastighet",
    builtin_presets: "Innebygde forhåndsinnstillinger", clock_date: "Ta med datoen", clock_hint: "Sangtittelen bruker musikkøynenes mediespiller. Lange titler ruller (med mindre redusert bevegelse er på).",
    clock_toggle: "Vis tiden under øynene", colour_blue: "Blå", colour_green: "Grønn",
    colour_light: "Lys", colour_purple: "Lilla", colour_sepia: "Sepia",
    colour_theme: "Tema", country: "Land", country_auto: "Auto (Home Assistant-land)",
    country_hint: "Auto følger Home Assistant-landet ditt. Høytidstemaer følger dette landets kalender.", country_hint2: "Internasjonalt bruker bare bredt feirede høytider.", days: "dager",
    delete: "Slett", demo_toggle: "Demomodus (sykler tilstander, ignorerer satellitt)", dim_idle: "Demp ved inaktiv",
    double_tap: "Dobbelttrykk", event: "Melding", event_hint: "Utløs denne hendelsen fra en automatisering med message / expression / color-data. Se README-eksemplet.",
    event_lasts: "Meldingen varer", event_toggle: "La automatiseringer legge en melding på øynene", event_type: "Hendelsestype",
    expressions_toggle: "Vis uttrykksbryn (glad / alert / trist)", extra_sat_hint: "Mest aktive satellitt vinner: snakker, så lytter, så tenker.", extra_satellites: "Ekstra satellitter (kommadelt, valgfritt)",
    eye_colour: "Øyenfarge", eye_style: "Øyenstil", follow_toggle: "Øynene følger fingeren / markøren din",
    glow: "Glød", greeting: "Velkommen hjem", greeting_entity: "Person / enhetssporer",
    greeting_hint: "Hilser ved overgangen til hjemme — ikke ved første lasting.", greeting_lasts: "Hilsenen varer", greeting_name: "Velkommen hjem, {name}!",
    greeting_text: "Hilsetekst (valgfritt)", greeting_text_hint: "Tom = «Velkommen hjem, <name>!»", greeting_toggle: "Glade øyne når noen kommer hjem",
    hide_idle: "Skjul ved inaktiv", hol_auto: "Auto — endres automatisk på hver høytid", hol_birthday: "Bursdag",
    hol_canada_day: "Canadas nasjonaldag", hol_celebration: "Feiring", hol_christmas: "Jul",
    hol_easter: "Påske", hol_halloween: "Halloween", hol_manual: "{name} (manuell)",
    hol_new_year: "Nyttår", hol_off: "Av", hol_st_patricks: "St. Patricks dag",
    hol_summer: "Sommersol", hol_thanksgiving: "Thanksgiving", hol_valentines: "Valentinsdagen",
    hol_winter: "Vintersnø", hold: "Hold (langt trykk)", holiday_hint: "Av = normale øyne (standard). Auto = temaet endres automatisk på hver høytid i landet ditt, blir hele høytiden og går deretter tilbake til din egen farge/stil/innstillinger nøyaktig som du satte dem. Eller velg selv én høytid — et manuelt valg blir til du endrer det. Bursdag er bare manuell.",
    holiday_label: "Høytidstema", idle: "Inaktiv", international: "Internasjonalt",
    label_text: "Etikettekst (valgfritt, overstyrer tilstandsetikett)", language: "Språk", language_auto: "Auto (Home Assistant-språk)",
    language_hint: "Auto følger Home Assistant-språket ditt. Velg et språk for å tvinge det.", large: "Stor", lead_days: "Auto: start så mange dager før hver høytid",
    lead_hint: "0 = bare på selve høytiden. 7 = en ukes oppbygging (standard). 30 = en hel måned.", listening: "Lytter", load: "Last",
    look_around: "Se deg rundt ved inaktiv", media_player: "Mediespiller", medium: "Middels",
    minutes_idle: "minutter inaktiv", mouth_hint: "Den snakkende munnen vises allerede under svar; disse legger til resten av ansiktet.", mouth_toggle: "Vis en munn (smil, snakkende, trist, flat)",
    music: "Musikk", music_hint: "Bare mens satellitten er inaktiv — stemme vinner alltid.", music_toggle: "Dans med equalizerstolper mens musikk spiller",
    mute_entity: "Demp-entitet (bryter / binær sensor / input boolean)", mute_hint: "På = dempet. Vises over enhver satellitttilstand.", mute_label_toggle: "Vis etiketten «Dempet»",
    mute_toggle: "Vis dempestrek + merke når mikrofonen er dempet", muted: "Dempet", night_brightness: "Nattlysstyrke",
    night_end: "Natten slutter", night_hint: "Vinduer over midnatt virker, f.eks. 22:00 til 07:00.", night_start: "Natten starter",
    night_toggle: "Demp øynene om natten", no_presets: "Ingen lagrede forhåndsinnstillinger ennå. Sett øynene opp som du vil, gi navn over og lagre.", now_playing_toggle: "Vis sangtittel + artist under avspilling",
    offline: "Offline", peek_every: "Kikk hver", peek_lasts: "Kikket varer",
    pet_toggle: "Kjæl med den: trykk for glad blinking + hjerter", popup_hint: "For veggnettbrett. Overlegget vises bare mens satellitten lytter, tenker eller snakker, pluss denne forsinkelsen.", popup_stay: "Bli oppe etter inaktiv",
    popup_toggle: "Gå i fullskjerm når satellitten våkner", preset_builtin_loaded: "Lastet innebygd «{name}». Juster den, lagre så under eget navn.", preset_cat_desc: "Grønne katteøyne som elsker kjæling",
    preset_cat_name: "Katt", preset_christmas_desc: "Høytidstemaer på Auto, varm rød glød", preset_deleted: "Slettet «{name}».",
    preset_exists: "«{name}» finnes allerede — Lagre erstatter den.", preset_full: "Listen over forhåndsinnstillinger er full ({max}). Slett én, eller lagre over et eksisterende navn.", preset_hal_desc: "Røde øyne som tar over skjermen",
    preset_jarvis_desc: "Robotringer, cyan glød, følger fingeren din", preset_loaded: "Lastet «{name}».", preset_minimal_desc: "Liten, stille, ingen etikett",
    preset_minimal_name: "Minimal", preset_name_first: "Gi forhåndsinnstillingen et navn først.", preset_name_placeholder: "f.eks. Kjøkken natt",
    preset_party_desc: "Tilstandsfarger, musikkdans, bursdagstema", preset_party_name: "Fest", preset_replaced: "Erstattet «{name}».",
    preset_saved: "Lagret «{name}».", preset_sleepy_desc: "Søvnige øyne, nattdemping, sovner, klokke", preset_sleepy_name: "Søvnig natt",
    preset_wall_desc: "Store popup-øyne med klokke, rom og hver ekstra", preset_wall_name: "Veggnettbrett", presets_hint: "Forhåndsinnstillinger lagres i dette kortets innstillinger, så de følger dashbordet ditt. Lagring med et navn du allerede har brukt erstatter den forhåndsinnstillingen. Opptil {max} forhåndsinnstillinger.",
    presets_load_hint: "Ett trykk laster en innebygd. Lasting av enhver forhåndsinnstilling endrer bare utseende og atferd — satellitt- og entitetsvalgene dine, lagrede forhåndsinnstillinger og demomodus forblir som de er. Juster en innebygd, lagre så under eget navn.", presets_save_label: "Lagre gjeldende innstillinger som forhåndsinnstilling", processing: "Tenker",
    responding: "Snakker", satellite: "Stemmesatellitt", satellite_hint: "La tom for automatisk å finne den første assist_satellite.",
    save: "Lagre", sec_alert: "Varseløyne", sec_clock: "Klokke & sangtittel",
    sec_event: "Hendelsesbro", sec_greeting: "Ankomsthilsen", sec_holiday: "Høytidstema",
    sec_label: "Etikett & demo", sec_language_country: "Språk & land", sec_look: "Utseende",
    sec_mouth: "Munn & uttrykk", sec_music: "Musikkøyne", sec_mute: "Demp-overlegg",
    sec_night: "Nattdemping", sec_popup: "Popup-modus", sec_presets: "Forhåndsinnstillinger",
    sec_satellite: "Stemmesatellitt", sec_sleep: "Autosøvn", sec_state_colors: "Farge per tilstand",
    sec_tap: "Trykkhandlinger", sec_timer: "Timerøyne", sec_touch: "Berøring",
    sec_weather: "Værøyne", seconds: "sekunder", show_label: "Vis etikett",
    show_room: "Vis romnavn (aktiv satellitt)", size: "Størrelse", sleep: "Sover",
    size_auto: "Auto (oppdag skjermen)", size_fill: "Fyll kortet",
    size_hint: "Auto oppdager skjermen — telefon, nettbrett, veggpanel eller datamaskin — og velger riktig størrelse, aldri større enn kortets plass.",
    size_detected: "Oppdaget: {device}, {width}×{height}", device_phone: "telefon", device_tablet: "nettbrett",
    device_wall: "veggpanel", device_desktop: "datamaskin",
    sleep_after: "Sov etter", sleep_hint: "Hengende øyelokk, langsom pust, Z. Våkner ved satellittaktivitet, varsel, hendelse eller trykk. Aldri i demomodus.", sleep_toggle: "Sovne etter lang inaktivitet",
    small: "Liten", state_colors_hint: "Av = den ene øyenfargen over (grå offline).", state_colors_toggle: "Bruk en annen farge for hver tilstand",
    style_cat: "Katt", style_robot: "Robotring", style_round: "Rund",
    style_sleepy: "Søvnig", tap: "Trykk", timer_entity: "Timerentitet",
    timer_hint: "La tom for automatisk å finne: en aktiv timer, eller en Timer list-entitet fra stemmesatellitt (Home Assistant 2026.12).", timer_toggle: "Vis nedtellingsring + tid igjen for timere", touch_hint: "Kjæling skjer i tillegg til trykkhandlingen under — trykk- / hold- / dobbelttrykkhandlingene dine kjøres fortsatt.",
    weather: "Vær", weather_cloud: "Overskyet", weather_entity: "Værentitet",
    weather_fog: "Tåkete", weather_hint: "Sol- / måne- / sky- / regn- / snø- / storm- / tåke- / vindansikter. Stemme, varsel og musikk vinner alltid.", weather_moon: "Klar natt",
    weather_rain: "Regnfullt", weather_snow: "Snøfullt", weather_storm: "Stormfullt",
    weather_sun: "Solrikt", weather_toggle: "Kikk på været ved inaktiv", weather_wind: "Blåsende",
    your_presets: "Dine forhåndsinnstillinger",
  },
  fi: {
    action_more_info: "Lisätiedot", action_navigate: "Siirry kojelaudan sivulle", action_none: "Älä tee mitään",
    action_path_hint: "Polkua käytetään vain kohdassa ”Siirry kojelaudan sivulle”. Sen on alettava / ja pysyttävä Home Assistantissa.", alert: "Hälytys", alert_entity: "Hälytysentiteetti (ovikello, liike, hälytys…)",
    alert_hint: "Näyttää entiteetin nimen. Kuuntelee/ajattelee/puhuu voittavat aina; hälytys voittaa musiikin ja lepotilan.", alert_toggle: "Vilkuta punaisena, kun hälytysentiteetti on päällä", background: "Tausta",
    bg_card: "Kortti", bg_transparent: "Läpinäkyvä", blink_speed: "Vilkutusnopeus",
    builtin_presets: "Sisäänrakennetut esiasetukset", clock_date: "Sisällytä päivämäärä", clock_hint: "Kappaleen nimi käyttää musiikkisilmien mediasoitinta. Pitkät nimet vierivät (ellei vähennetty liike ole päällä).",
    clock_toggle: "Näytä aika silmien alla", colour_blue: "Sininen", colour_green: "Vihreä",
    colour_light: "Vaalea", colour_purple: "Violetti", colour_sepia: "Seepia",
    colour_theme: "Teema", country: "Maa", country_auto: "Automaattinen (Home Assistantin maa)",
    country_hint: "Automaattinen seuraa Home Assistant -maatasi. Juhlapyhäteemat seuraavat tämän maan kalenteria.", country_hint2: "Kansainvälinen käyttää vain laajasti juhlittuja juhlapyhiä.", days: "päivää",
    delete: "Poista", demo_toggle: "Demotila (kierrättää tiloja, ohittaa satelliitin)", dim_idle: "Himmennä lepotilassa",
    double_tap: "Kaksoisnapautus", event: "Viesti", event_hint: "Laukaise tämä tapahtuma automaatiosta message / expression / color -tiedoilla. Katso README-esimerkki.",
    event_lasts: "Viesti kestää", event_toggle: "Anna automaatioiden laittaa viesti silmille", event_type: "Tapahtumatyyppi",
    expressions_toggle: "Näytä ilmekulmakarvat (iloinen / valpas / surullinen)", extra_sat_hint: "Aktiivisin satelliitti voittaa: puhuu, sitten kuuntelee, sitten ajattelee.", extra_satellites: "Lisäsatelliitit (pilkuilla erotettu, valinnainen)",
    eye_colour: "Silmien väri", eye_style: "Silmien tyyli", follow_toggle: "Silmät seuraavat sormeasi / kursoria",
    glow: "Hehku", greeting: "Tervetuloa kotiin", greeting_entity: "Henkilö / laiteseuranta",
    greeting_hint: "Tervehtii kotiin siirtyessä — ei ensimmäisellä latauksella.", greeting_lasts: "Tervehdys kestää", greeting_name: "Tervetuloa kotiin, {name}!",
    greeting_text: "Tervehdysteksti (valinnainen)", greeting_text_hint: "Tyhjä = ”Tervetuloa kotiin, <name>!”", greeting_toggle: "Iloiset silmät, kun joku tulee kotiin",
    hide_idle: "Piilota lepotilassa", hol_auto: "Automaattinen — vaihtuu automaattisesti jokaisena juhlapyhänä", hol_birthday: "Syntymäpäivä",
    hol_canada_day: "Kanadan päivä", hol_celebration: "Juhla", hol_christmas: "Joulu",
    hol_easter: "Pääsiäinen", hol_halloween: "Halloween", hol_manual: "{name} (manuaalinen)",
    hol_new_year: "Uusivuosi", hol_off: "Pois", hol_st_patricks: "Pyhän Patrickin päivä",
    hol_summer: "Kesäaurinko", hol_thanksgiving: "Kiitospäivä", hol_valentines: "Ystävänpäivä",
    hol_winter: "Talvilumi", hold: "Pito (pitkä painallus)", holiday_hint: "Pois = normaalit silmät (oletus). Automaattinen = teema vaihtuu automaattisesti jokaisena juhlapyhänä maassasi, pysyy koko juhlapyhän ja palaa sitten omaan väriisi/tyyliisi/asetuksiisi täsmälleen niin kuin asetit ne. Tai valitse itse yksi juhlapyhä — manuaalinen valinta pysyy, kunnes muutat sen. Syntymäpäivä on vain manuaalinen.",
    holiday_label: "Juhlapyhäteema", idle: "Lepotila", international: "Kansainvälinen",
    label_text: "Tunnisteteksti (valinnainen, korvaa tilatunnisteen)", language: "Kieli", language_auto: "Automaattinen (Home Assistantin kieli)",
    language_hint: "Automaattinen seuraa Home Assistant -kieltäsi. Valitse kieli pakottaaksesi sen.", large: "Suuri", lead_days: "Automaattinen: aloita näin monta päivää ennen jokaista juhlapyhää",
    lead_hint: "0 = vain itse juhlapyhänä. 7 = viikon rakentelu (oletus). 30 = koko kuukausi.", listening: "Kuuntelee", load: "Lataa",
    look_around: "Katsele ympärille lepotilassa", media_player: "Mediasoitin", medium: "Keskikokoinen",
    minutes_idle: "minuuttia lepotilassa", mouth_hint: "Puhuva suu näkyy jo vastattaessa; nämä lisäävät loput kasvoista.", mouth_toggle: "Näytä suu (hymy, puhuva, surullinen, tasainen)",
    music: "Musiikki", music_hint: "Vain satelliitin ollessa lepotilassa — ääni voittaa aina.", music_toggle: "Tanssi taajuuskorjainpalkeilla musiikin soidessa",
    mute_entity: "Mykistysentiteetti (kytkin / binäärianturi / syöte-boolean)", mute_hint: "Päällä = mykistetty. Näkyy minkä tahansa satelliittitilan päällä.", mute_label_toggle: "Näytä tunniste ”Mykistetty”",
    mute_toggle: "Näytä mykistysviiva + merkki, kun mikrofoni on mykistetty", muted: "Mykistetty", night_brightness: "Yökirkkaus",
    night_end: "Yö päättyy", night_hint: "Keskiyön yli menevät ikkunat toimivat, esim. 22:00–07:00.", night_start: "Yö alkaa",
    night_toggle: "Himmennä silmät yöllä", no_presets: "Ei vielä tallennettuja esiasetuksia. Aseta silmät haluamallasi tavalla, nimeä yllä ja tallenna.", now_playing_toggle: "Näytä kappaleen nimi + esittäjä toiston aikana",
    offline: "Offline", peek_every: "Kurkkia välein", peek_lasts: "Kurkkiminen kestää",
    pet_toggle: "Silittely: napauta iloista vilkutusta + sydämiä varten", popup_hint: "Seinätableteille. Peittokuva näkyy vain satelliitin kuunnellessa, ajatellessa tai puhuessa, plus tämä viive.", popup_stay: "Pysy ylhäällä lepotilaan siirtymisen jälkeen",
    popup_toggle: "Siirry koko näyttöön satelliitin herätessä", preset_builtin_loaded: "Ladattiin sisäänrakennettu ”{name}”. Säädä sitä, tallenna sitten omalla nimelläsi.", preset_cat_desc: "Vihreät kissansilmät, jotka rakastavat silittelyä",
    preset_cat_name: "Kissa", preset_christmas_desc: "Juhlapyhäteemat automaattisena, lämmin punainen hehku", preset_deleted: "Poistettiin ”{name}”.",
    preset_exists: "”{name}” on jo olemassa — Tallenna korvaa sen.", preset_full: "Esiasetuslista on täynnä ({max}). Poista yksi tai tallenna olemassa olevan nimen päälle.", preset_hal_desc: "Punaiset silmät, jotka ottavat näytön haltuun",
    preset_jarvis_desc: "Robottirenkaat, syaani hehku, seuraa sormeasi", preset_loaded: "Ladattiin ”{name}”.", preset_minimal_desc: "Pieni, hiljainen, ei tunnistetta",
    preset_minimal_name: "Minimaalinen", preset_name_first: "Anna esiasetukselle ensin nimi.", preset_name_placeholder: "esim. Keittiö yö",
    preset_party_desc: "Tilavärit, musiikkitanssi, syntymäpäiväteema", preset_party_name: "Juhlat", preset_replaced: "Korvattiin ”{name}”.",
    preset_saved: "Tallennettiin ”{name}”.", preset_sleepy_desc: "Uniset silmät, yöhimmennys, nukahtaa, kello", preset_sleepy_name: "Uninen yö",
    preset_wall_desc: "Suuret ponnahdussilmät kellolla, huoneella ja kaikilla lisäosilla", preset_wall_name: "Seinätabletti", presets_hint: "Esiasetukset tallennetaan tämän kortin asetuksiin, joten ne kulkevat kojelautasi mukana. Tallentaminen jo käyttämälläsi nimellä korvaa kyseisen esiasetuksen. Enintään {max} esiasetusta.",
    presets_load_hint: "Yksi napautus lataa sisäänrakennetun. Minkä tahansa esiasetuksen lataaminen muuttaa vain ulkonäköä ja käyttäytymistä — satelliitti- ja entiteettivalintasi, tallennetut esiasetukset ja demotila pysyvät ennallaan. Säädä sisäänrakennettua, tallenna sitten omalla nimelläsi.", presets_save_label: "Tallenna nykyiset asetukset esiasetukseksi", processing: "Ajattelee",
    responding: "Puhuu", satellite: "Äänisatelliitti", satellite_hint: "Jätä tyhjäksi löytääksesi automaattisesti ensimmäisen assist_satellite.",
    save: "Tallenna", sec_alert: "Hälytyssilmät", sec_clock: "Kello ja kappaleen nimi",
    sec_event: "Tapahtumasilta", sec_greeting: "Saapumistervehdys", sec_holiday: "Juhlapyhäteema",
    sec_label: "Tunniste ja demo", sec_language_country: "Kieli ja maa", sec_look: "Ulkonäkö",
    sec_mouth: "Suu ja ilmeet", sec_music: "Musiikkisilmät", sec_mute: "Mykistyspeittokuva",
    sec_night: "Yöhimmennys", sec_popup: "Ponnahdustila", sec_presets: "Esiasetukset",
    sec_satellite: "Äänisatelliitti", sec_sleep: "Automaattinen uni", sec_state_colors: "Väri tilaa kohti",
    sec_tap: "Napautustoiminnot", sec_timer: "Ajastinsilmät", sec_touch: "Kosketus",
    sec_weather: "Sääsilmät", seconds: "sekuntia", show_label: "Näytä tunniste",
    show_room: "Näytä huoneen nimi (aktiivinen satelliitti)", size: "Koko", sleep: "Nukkuu",
    size_auto: "Auto (tunnista näyttö)", size_fill: "Täytä kortti",
    size_hint: "Auto tunnistaa näytön — puhelin, tabletti, seinäpaneeli tai tietokone — ja valitsee oikean koon, ei koskaan kortin paikkaa suurempana.",
    size_detected: "Tunnistettu: {device}, {width}×{height}", device_phone: "puhelin", device_tablet: "tabletti",
    device_wall: "seinäpaneeli", device_desktop: "tietokone",
    sleep_after: "Nuku jälkeen", sleep_hint: "Roikkuvat silmäluomet, hidas hengitys, Z. Herää satelliittiaktiivisuuteen, hälytykseen, tapahtumaan tai napautukseen. Ei koskaan demotilassa.", sleep_toggle: "Nukahda pitkän lepotilan jälkeen",
    small: "Pieni", state_colors_hint: "Pois = yllä oleva yksi silmien väri (harmaa offline-tilassa).", state_colors_toggle: "Käytä eri väriä jokaiselle tilalle",
    style_cat: "Kissa", style_robot: "Robottirengas", style_round: "Pyöreä",
    style_sleepy: "Uninen", tap: "Napautus", timer_entity: "Ajastinentiteetti",
    timer_hint: "Jätä tyhjäksi löytääksesi automaattisesti: aktiivisen ajastimen tai äänisatelliitin Timer list -entiteetin (Home Assistant 2026.12).", timer_toggle: "Näytä lähtölaskentarengas + jäljellä oleva aika ajastimille", touch_hint: "Silittely tapahtuu alla olevan napautustoiminnon lisäksi — napautus- / pito- / kaksoisnapautustoimintosi suoritetaan silti.",
    weather: "Sää", weather_cloud: "Pilvinen", weather_entity: "Sääentiteetti",
    weather_fog: "Sumuinen", weather_hint: "Aurinko- / kuu- / pilvi- / sade- / lumi- / myrsky- / sumu- / tuulikasvot. Ääni, hälytys ja musiikki voittavat aina.", weather_moon: "Kirkas yö",
    weather_rain: "Sateinen", weather_snow: "Luminen", weather_storm: "Myrskyinen",
    weather_sun: "Aurinkoinen", weather_toggle: "Kurkkia säätä lepotilassa", weather_wind: "Tuulinen",
    your_presets: "Omat esiasetukset",
  },
  cs: {
    action_more_info: "Více informací", action_navigate: "Přejít na stránku panelu", action_none: "Nic nedělat",
    action_path_hint: "Cesta se používá jen pro „Přejít na stránku panelu“. Musí začínat / a zůstat v Home Assistant.", alert: "Výstraha", alert_entity: "Entita výstrahy (zvonek, pohyb, alarm…)",
    alert_hint: "Zobrazí název entity. Poslech/přemýšlení/mluvení mají stále přednost; výstraha má přednost před hudbou a nečinností.", alert_toggle: "Blikat červeně, když je entita výstrahy zapnutá", background: "Pozadí",
    bg_card: "Karta", bg_transparent: "Průhledné", blink_speed: "Rychlost mrkání",
    builtin_presets: "Vestavěné předvolby", clock_date: "Zahrnout datum", clock_hint: "Název skladby používá přehrávač médií pro hudební oči. Dlouhé názvy rolují (pokud není zapnuté omezení pohybu).",
    clock_toggle: "Zobrazit čas pod očima", colour_blue: "Modrá", colour_green: "Zelená",
    colour_light: "Světlá", colour_purple: "Fialová", colour_sepia: "Sépie",
    colour_theme: "Motiv", country: "Země", country_auto: "Automaticky (země v Home Assistant)",
    country_hint: "Automaticky sleduje zemi v Home Assistant. Sváteční motivy sledují kalendář této země.", country_hint2: "Mezinárodní používá jen široce slavené svátky.", days: "dní",
    delete: "Smazat", demo_toggle: "Demo režim (střídá stavy, ignoruje satelit)", dim_idle: "Ztlumit při nečinnosti",
    double_tap: "Dvojité klepnutí", event: "Zpráva", event_hint: "Spusťte tuto událost z automatizace s daty message / expression / color. Viz příklad v README.",
    event_lasts: "Zpráva trvá", event_toggle: "Dovolit automatizacím zobrazit zprávu na očích", event_type: "Typ události",
    expressions_toggle: "Zobrazit obočí výrazů (šťastné / výstražné / smutné)", extra_sat_hint: "Vyhrává nejaktivnější satelit: mluvení, pak poslech, pak přemýšlení.", extra_satellites: "Další satelity (oddělené čárkou, volitelné)",
    eye_colour: "Barva očí", eye_style: "Styl očí", follow_toggle: "Oči sledují prst / kurzor",
    glow: "Záře", greeting: "Vítejte doma", greeting_entity: "Osoba / sledovač zařízení",
    greeting_hint: "Pozdraví při změně na doma — ne při prvním načtení.", greeting_lasts: "Pozdrav trvá", greeting_name: "Vítejte doma, {name}!",
    greeting_text: "Text pozdravu (volitelný)", greeting_text_hint: "Prázdné = „Vítejte doma, <name>!“", greeting_toggle: "Šťastné oči, když někdo přijde domů",
    hide_idle: "Skrýt při nečinnosti", hol_auto: "Automaticky — mění se automaticky o každém svátku", hol_birthday: "Narozeniny",
    hol_canada_day: "Den Kanady", hol_celebration: "Oslava", hol_christmas: "Vánoce",
    hol_easter: "Velikonoce", hol_halloween: "Halloween", hol_manual: "{name} (ručně)",
    hol_new_year: "Nový rok", hol_off: "Vypnuto", hol_st_patricks: "Den svatého Patrika",
    hol_summer: "Letní slunce", hol_thanksgiving: "Den díkůvzdání", hol_valentines: "Valentýn",
    hol_winter: "Zimní sníh", hold: "Podržení (dlouhé stisknutí)", holiday_hint: "Vypnuto = normální oči (výchozí). Automaticky = motiv se mění automaticky o každém svátku ve vaší zemi, zůstane po celý svátek a pak se vrátí přesně k vaší barvě/stylu/nastavení, jak jste je nastavili. Nebo si vyberte jeden svátek sami — ruční volba zůstane, dokud ji nezměníte. Narozeniny jsou jen ručně.",
    holiday_label: "Sváteční motiv", idle: "Nečinný", international: "Mezinárodní",
    label_text: "Text štítku (volitelný, přepíše štítek stavu)", language: "Jazyk", language_auto: "Automaticky (jazyk Home Assistant)",
    language_hint: "Automaticky sleduje jazyk Home Assistant. Vyberte jazyk pro vynucení.", large: "Velká", lead_days: "Automaticky: začít tolik dní před každým svátkem",
    lead_hint: "0 = jen o samotném svátku. 7 = týden příprav (výchozí). 30 = celý měsíc.", listening: "Poslouchá", load: "Načíst",
    look_around: "Rozhlížet se při nečinnosti", media_player: "Přehrávač médií", medium: "Střední",
    minutes_idle: "minut nečinnosti", mouth_hint: "Mluvící ústa se už zobrazují při odpovídání; toto přidá zbytek obličeje.", mouth_toggle: "Zobrazit ústa (úsměv, mluvení, smutná, rovná)",
    music: "Hudba", music_hint: "Jen když je satelit nečinný — hlas má vždy přednost.", music_toggle: "Tančit s pruhy ekvalizéru, když hraje hudba",
    mute_entity: "Entita ztlumení (spínač / binární senzor / vstupní boolean)", mute_hint: "Zapnuto = ztlumeno. Zobrazuje se přes jakýkoli stav satelitu.", mute_label_toggle: "Zobrazit štítek „Ztlumeno“",
    mute_toggle: "Zobrazit přeškrtnutí a odznak, když je mikrofon ztlumený", muted: "Ztlumeno", night_brightness: "Noční jas",
    night_end: "Noc končí", night_hint: "Přes noc to funguje, např. 22:00 až 07:00.", night_start: "Noc začíná",
    night_toggle: "Ztlumit oči v noci", no_presets: "Zatím žádné uložené předvolby. Nastavte oči, jak se vám líbí, pojmenujte je výše a uložte.", now_playing_toggle: "Zobrazit název skladby + interpreta při přehrávání",
    offline: "Offline", peek_every: "Nakouknout každých", peek_lasts: "Nakouknutí trvá",
    pet_toggle: "Pohladit: klepněte pro šťastné mrknutí + srdíčka", popup_hint: "Pro nástěnné tablety. Překrytí se zobrazuje jen když satelit poslouchá, přemýšlí nebo mluví, plus toto zpoždění.", popup_stay: "Zůstat po přechodu do nečinnosti",
    popup_toggle: "Přejít na celou obrazovku, když se satelit probudí", preset_builtin_loaded: "Načtena vestavěná „{name}“. Upravte ji a uložte pod vlastním názvem.", preset_cat_desc: "Zelené kočičí oči, které milují pohlazení",
    preset_cat_name: "Kočka", preset_christmas_desc: "Sváteční motivy automaticky, teplá červená záře", preset_deleted: "Smazáno „{name}“.",
    preset_exists: "„{name}“ už existuje — Uložit ji nahradí.", preset_full: "Seznam předvoleb je plný ({max}). Smažte jednu, nebo uložte přes existující název.", preset_hal_desc: "Červené oči, které ovládnou obrazovku",
    preset_jarvis_desc: "Robotické kruhy, azurová záře, sleduje prst", preset_loaded: "Načteno „{name}“.", preset_minimal_desc: "Malé, tiché, bez štítku",
    preset_minimal_name: "Minimalistická", preset_name_first: "Nejprve dejte předvolbě název.", preset_name_placeholder: "např. Kuchyně v noci",
    preset_party_desc: "Barvy stavů, hudební tanec, narozeninový motiv", preset_party_name: "Párty", preset_replaced: "Nahrazeno „{name}“.",
    preset_saved: "Uloženo „{name}“.", preset_sleepy_desc: "Ospalé oči, noční ztlumení, usíná, hodiny", preset_sleepy_name: "Ospalá noc",
    preset_wall_desc: "Velké vyskakovací oči s hodinami, místností a každou extra funkcí", preset_wall_name: "Nástěnný tablet", presets_hint: "Předvolby jsou uložené v nastavení této karty, takže cestují s vaším panelem. Uložení s už použitým názvem nahradí tu předvolbu. Až {max} předvoleb.",
    presets_load_hint: "Jedno klepnutí načte vestavěnou. Načtení jakékoli předvolby změní jen vzhled a chování — vaše volby satelitu a entit, uložené předvolby a demo režim zůstanou. Upravte vestavěnou a uložte pod vlastním názvem.", presets_save_label: "Uložit aktuální nastavení jako předvolbu", processing: "Přemýšlí",
    responding: "Mluví", satellite: "Hlasový satelit", satellite_hint: "Nechte prázdné pro automatické nalezení prvního assist_satellite.",
    save: "Uložit", sec_alert: "Výstražné oči", sec_clock: "Hodiny a název skladby",
    sec_event: "Most událostí", sec_greeting: "Pozdrav při příchodu", sec_holiday: "Sváteční motiv",
    sec_label: "Štítek a demo", sec_language_country: "Jazyk a země", sec_look: "Vzhled",
    sec_mouth: "Ústa a výrazy", sec_music: "Hudební oči", sec_mute: "Překrytí ztlumení",
    sec_night: "Noční ztlumení", sec_popup: "Vyskakovací režim", sec_presets: "Předvolby",
    sec_satellite: "Hlasový satelit", sec_sleep: "Automatické uspání", sec_state_colors: "Barva podle stavu",
    sec_tap: "Akce klepnutí", sec_timer: "Oči časovače", sec_touch: "Dotyk",
    sec_weather: "Oči počasí", seconds: "sekund", show_label: "Zobrazit štítek",
    show_room: "Zobrazit název místnosti (aktivní satelit)", size: "Velikost", sleep: "Spí",
    size_auto: "Auto (rozpoznat obrazovku)", size_fill: "Vyplnit kartu",
    size_hint: "Auto rozpozná obrazovku — telefon, tablet, nástěnný panel nebo počítač — a zvolí správnou velikost, nikdy větší než místo karty.",
    size_detected: "Rozpoznáno: {device}, {width}×{height}", device_phone: "telefon", device_tablet: "tablet",
    device_wall: "nástěnný panel", device_desktop: "počítač",
    sleep_after: "Usnout po", sleep_hint: "Klesající víčka, pomalé dýchání, Z. Probudí se při aktivitě satelitu, výstraze, události nebo klepnutí. Nikdy v demo režimu.", sleep_toggle: "Usnout po dlouhé nečinnosti",
    small: "Malá", state_colors_hint: "Vypnuto = jedna barva očí výše (šedá offline).", state_colors_toggle: "Použít jinou barvu pro každý stav",
    style_cat: "Kočka", style_robot: "Robotický kruh", style_round: "Kulaté",
    style_sleepy: "Ospalé", tap: "Klepnutí", timer_entity: "Entita časovače",
    timer_hint: "Nechte prázdné pro automatické nalezení: aktivní časovač, nebo entita Timer list hlasového satelitu (Home Assistant 2026.12).", timer_toggle: "Zobrazit kruh odpočtu + zbývající čas pro časovače", touch_hint: "Hlazení probíhá navíc k akci klepnutí níže — vaše akce klepnutí / podržení / dvojitého klepnutí stále běží.",
    weather: "Počasí", weather_cloud: "Zataženo", weather_entity: "Entita počasí",
    weather_fog: "Mlha", weather_hint: "Obličeje slunce / měsíce / mraku / deště / sněhu / bouřky / mlhy / větru. Hlas, výstraha a hudba mají vždy přednost.", weather_moon: "Jasná noc",
    weather_rain: "Déšť", weather_snow: "Sníh", weather_storm: "Bouřka",
    weather_sun: "Slunečno", weather_toggle: "Nakouknout na počasí při nečinnosti", weather_wind: "Větrno",
    your_presets: "Vaše předvolby",
  },
  uk: {
    action_more_info: "Більше інформації", action_navigate: "Перейти на сторінку панелі", action_none: "Нічого не робити",
    action_path_hint: "Шлях використовується лише для «Перейти на сторінку панелі». Він має починатися з / і залишатися в Home Assistant.", alert: "Тривога", alert_entity: "Сутність тривоги (дзвінок, рух, сигналізація…)",
    alert_hint: "Показує назву сутності. Слухання/міркування/мовлення все одно перемагають; тривога перемагає музику й бездіяльність.", alert_toggle: "Блимати червоним, коли сутність тривоги ввімкнена", background: "Фон",
    bg_card: "Картка", bg_transparent: "Прозорий", blink_speed: "Швидкість кліпання",
    builtin_presets: "Вбудовані пресети", clock_date: "Додати дату", clock_hint: "Назва пісні використовує медіаплеєр музичних очей. Довгі назви прокручуються (якщо не ввімкнено зменшення руху).",
    clock_toggle: "Показувати час під очима", colour_blue: "Синій", colour_green: "Зелений",
    colour_light: "Світлий", colour_purple: "Фіолетовий", colour_sepia: "Сепія",
    colour_theme: "Тема", country: "Країна", country_auto: "Авто (країна Home Assistant)",
    country_hint: "Авто стежить за вашою країною в Home Assistant. Святкові теми стежать за календарем цієї країни.", country_hint2: "Міжнародний використовує лише широко відзначані свята.", days: "днів",
    delete: "Видалити", demo_toggle: "Демо-режим (циклічно змінює стани, ігнорує сателіт)", dim_idle: "Приглушувати в бездіяльності",
    double_tap: "Подвійне торкання", event: "Повідомлення", event_hint: "Запустіть цю подію з автоматизації з даними message / expression / color. Див. приклад у README.",
    event_lasts: "Повідомлення триває", event_toggle: "Дозволити автоматизаціям показувати повідомлення на очах", event_type: "Тип події",
    expressions_toggle: "Показувати брови виразів (радісні / тривожні / сумні)", extra_sat_hint: "Перемагає найактивніший сателіт: мовлення, потім слухання, потім міркування.", extra_satellites: "Додаткові сателіти (через кому, необов’язково)",
    eye_colour: "Колір очей", eye_style: "Стиль очей", follow_toggle: "Очі стежать за пальцем / курсором",
    glow: "Світіння", greeting: "Ласкаво просимо додому", greeting_entity: "Особа / трекер пристрою",
    greeting_hint: "Вітає при переході додому — не при першому завантаженні.", greeting_lasts: "Привітання триває", greeting_name: "Ласкаво просимо додому, {name}!",
    greeting_text: "Текст привітання (необов’язково)", greeting_text_hint: "Порожньо = «Ласкаво просимо додому, <name>!»", greeting_toggle: "Радісні очі, коли хтось приходить додому",
    hide_idle: "Ховати в бездіяльності", hol_auto: "Авто — змінюється автоматично на кожне свято", hol_birthday: "День народження",
    hol_canada_day: "День Канади", hol_celebration: "Святкування", hol_christmas: "Різдво",
    hol_easter: "Великдень", hol_halloween: "Гелловін", hol_manual: "{name} (вручну)",
    hol_new_year: "Новий рік", hol_off: "Вимкнено", hol_st_patricks: "День святого Патрика",
    hol_summer: "Літнє сонце", hol_thanksgiving: "День подяки", hol_valentines: "День святого Валентина",
    hol_winter: "Зимовий сніг", hold: "Утримання (довге натискання)", holiday_hint: "Вимкнено = звичайні очі (за замовчуванням). Авто = тема автоматично змінюється на кожне свято у вашій країні, лишається на все свято, а потім повертається саме до вашого кольору/стилю/налаштувань. Або оберіть одне свято самі — ручний вибір лишається, доки не зміните. День народження — лише вручну.",
    holiday_label: "Святкова тема", idle: "Бездіяльність", international: "Міжнародний",
    label_text: "Текст мітки (необов’язково, замінює мітку стану)", language: "Мова", language_auto: "Авто (мова Home Assistant)",
    language_hint: "Авто стежить за мовою Home Assistant. Оберіть мову, щоб примусово встановити її.", large: "Великий", lead_days: "Авто: починати за стільки днів до кожного свята",
    lead_hint: "0 = лише в саме свято. 7 = тиждень підготовки (за замовчуванням). 30 = цілий місяць.", listening: "Слухає", load: "Завантажити",
    look_around: "Озиратися в бездіяльності", media_player: "Медіаплеєр", medium: "Середній",
    minutes_idle: "хвилин бездіяльності", mouth_hint: "Рот, що говорить, уже показується під час відповіді; це додає решту обличчя.", mouth_toggle: "Показувати рот (усмішка, мовлення, сумний, рівний)",
    music: "Музика", music_hint: "Лише коли сателіт бездіяльний — голос завжди перемагає.", music_toggle: "Танцювати зі смугами еквалайзера, коли грає музика",
    mute_entity: "Сутність вимкнення звуку (перемикач / бінарний сенсор / input boolean)", mute_hint: "Увімкнено = звук вимкнено. Показується поверх будь-якого стану сателіта.", mute_label_toggle: "Показувати мітку «Без звуку»",
    mute_toggle: "Показувати перекреслення й значок, коли мікрофон вимкнено", muted: "Без звуку", night_brightness: "Нічна яскравість",
    night_end: "Ніч закінчується", night_hint: "Нічні періоди працюють, напр. 22:00–07:00.", night_start: "Ніч починається",
    night_toggle: "Приглушувати очі вночі", no_presets: "Ще немає збережених пресетів. Налаштуйте очі як подобається, назвіть вище й збережіть.", now_playing_toggle: "Показувати назву пісні + виконавця під час відтворення",
    offline: "Не в мережі", peek_every: "Зазирати кожні", peek_lasts: "Зазірання триває",
    pet_toggle: "Погладити: торкніться для радісного кліпання + сердечок", popup_hint: "Для настінних планшетів. Накладка показується лише коли сателіт слухає, міркує чи говорить, плюс ця затримка.", popup_stay: "Лишатися після переходу в бездіяльність",
    popup_toggle: "На весь екран, коли сателіт прокидається", preset_builtin_loaded: "Завантажено вбудований «{name}». Налаштуйте його й збережіть під власною назвою.", preset_cat_desc: "Зелені котячі очі, які люблять, щоб їх гладили",
    preset_cat_name: "Кіт", preset_christmas_desc: "Святкові теми в авто, тепле червоне світіння", preset_deleted: "Видалено «{name}».",
    preset_exists: "«{name}» уже існує — Збереження замінить його.", preset_full: "Список пресетів повний ({max}). Видаліть один або збережіть поверх наявної назви.", preset_hal_desc: "Червоні очі, які захоплюють екран",
    preset_jarvis_desc: "Роботичні кільця, блакитне світіння, стежить за пальцем", preset_loaded: "Завантажено «{name}».", preset_minimal_desc: "Малі, тихі, без мітки",
    preset_minimal_name: "Мінімальний", preset_name_first: "Спочатку дайте пресету назву.", preset_name_placeholder: "напр. Кухня вночі",
    preset_party_desc: "Кольори станів, музичний танець, тема дня народження", preset_party_name: "Вечірка", preset_replaced: "Замінено «{name}».",
    preset_saved: "Збережено «{name}».", preset_sleepy_desc: "Сонні очі, нічне приглушення, дрімає, годинник", preset_sleepy_name: "Сонна ніч",
    preset_wall_desc: "Великі спливні очі з годинником, кімнатою й усіма додатковими функціями", preset_wall_name: "Настінний планшет", presets_hint: "Пресети зберігаються в налаштуваннях цієї картки, тож подорожують із вашою панеллю. Збереження з уже використаною назвою замінює той пресет. До {max} пресетів.",
    presets_load_hint: "Одне торкання завантажує вбудований. Завантаження будь-якого пресета змінює лише вигляд і поведінку — ваш вибір сателіта й сутностей, збережені пресети й демо-режим лишаються. Налаштуйте вбудований і збережіть під власною назвою.", presets_save_label: "Зберегти поточні налаштування як пресет", processing: "Міркує",
    responding: "Говорить", satellite: "Голосовий сателіт", satellite_hint: "Лишіть порожнім, щоб автоматично знайти перший assist_satellite.",
    save: "Зберегти", sec_alert: "Тривожні очі", sec_clock: "Годинник і назва пісні",
    sec_event: "Міст подій", sec_greeting: "Привітання з прибуттям", sec_holiday: "Святкова тема",
    sec_label: "Мітка й демо", sec_language_country: "Мова й країна", sec_look: "Вигляд",
    sec_mouth: "Рот і вирази", sec_music: "Музичні очі", sec_mute: "Накладка вимкнення звуку",
    sec_night: "Нічне приглушення", sec_popup: "Спливний режим", sec_presets: "Пресети",
    sec_satellite: "Голосовий сателіт", sec_sleep: "Автодрімота", sec_state_colors: "Колір за станом",
    sec_tap: "Дії торкання", sec_timer: "Очі таймера", sec_touch: "Дотик",
    sec_weather: "Очі погоди", seconds: "секунд", show_label: "Показувати мітку",
    show_room: "Показувати назву кімнати (активний сателіт)", size: "Розмір", sleep: "Спить",
    size_auto: "Авто (визначити екран)", size_fill: "Заповнити картку",
    size_hint: "Авто визначає екран — телефон, планшет, настінна панель чи комп’ютер — і добирає розмір, не більший за місце картки.",
    size_detected: "Визначено: {device}, {width}×{height}", device_phone: "телефон", device_tablet: "планшет",
    device_wall: "настінна панель", device_desktop: "комп’ютер",
    sleep_after: "Спати після", sleep_hint: "Опущені повіки, повільне дихання, Z. Прокидається від активності сателіта, тривоги, події чи торкання. Ніколи в демо-режимі.", sleep_toggle: "Дрімати після довгої бездіяльності",
    small: "Малий", state_colors_hint: "Вимкнено = один колір очей вище (сірий не в мережі).", state_colors_toggle: "Використовувати інший колір для кожного стану",
    style_cat: "Кіт", style_robot: "Роботичне кільце", style_round: "Круглі",
    style_sleepy: "Сонні", tap: "Торкання", timer_entity: "Сутність таймера",
    timer_hint: "Лишіть порожнім для автопошуку: активний таймер або сутність Timer list голосового сателіта (Home Assistant 2026.12).", timer_toggle: "Показувати кільце зворотного відліку + залишок часу для таймерів", touch_hint: "Глаження відбувається на додаток до дії торкання нижче — ваші дії торкання / утримання / подвійного торкання все одно виконуються.",
    weather: "Погода", weather_cloud: "Хмарно", weather_entity: "Сутність погоди",
    weather_fog: "Туманно", weather_hint: "Обличчя сонця / місяця / хмари / дощу / снігу / грози / туману / вітру. Голос, тривога й музика завжди перемагають.", weather_moon: "Ясна ніч",
    weather_rain: "Дощ", weather_snow: "Сніг", weather_storm: "Гроза",
    weather_sun: "Сонячно", weather_toggle: "Зазирати на погоду в бездіяльності", weather_wind: "Вітряно",
    your_presets: "Ваші пресети",
  },
  ja: {
    action_more_info: "詳細情報", action_navigate: "ダッシュボードページへ移動", action_none: "何もしない",
    action_path_hint: "パスは「ダッシュボードページへ移動」でのみ使われます。/ で始まり、Home Assistant 内である必要があります。", alert: "警報", alert_entity: "警報エンティティ（ドアベル、モーション、アラーム…）",
    alert_hint: "エンティティ名を表示します。聞き取り／考え中／話し中が優先され、警報は音楽と待機より優先されます。", alert_toggle: "警報エンティティがオンのとき赤く点滅", background: "背景",
    bg_card: "カード", bg_transparent: "透明", blink_speed: "まばたきの速さ",
    builtin_presets: "組み込みプリセット", clock_date: "日付を含める", clock_hint: "曲名には音楽の目のメディアプレーヤーを使います。長いタイトルはスクロールします（動きを減らす設定がオンの場合を除く）。",
    clock_toggle: "目の下に時刻を表示", colour_blue: "青", colour_green: "緑",
    colour_light: "ライト", colour_purple: "紫", colour_sepia: "セピア",
    colour_theme: "テーマ", country: "国", country_auto: "自動（Home Assistant の国）",
    country_hint: "自動では Home Assistant の国に従います。祝日テーマはその国の暦に従います。", country_hint2: "国際では広く祝われる祝日のみを使います。", days: "日",
    delete: "削除", demo_toggle: "デモモード（状態を循環し、サテライトを無視）", dim_idle: "待機時に暗くする",
    double_tap: "ダブルタップ", event: "メッセージ", event_hint: "オートメーションから message / expression / color データ付きでこのイベントを発火します。README の例を参照。",
    event_lasts: "メッセージの表示時間", event_toggle: "オートメーションで目にメッセージを表示できるようにする", event_type: "イベントタイプ",
    expressions_toggle: "表情の眉を表示（うれしい／警戒／悲しい）", extra_sat_hint: "最もアクティブなサテライトが優先：話し中、次に聞き取り、次に考え中。", extra_satellites: "追加のサテライト（カンマ区切り、任意）",
    eye_colour: "目の色", eye_style: "目のスタイル", follow_toggle: "目が指／カーソルを追う",
    glow: "光彩", greeting: "お帰りなさい", greeting_entity: "人物／デバイストラッカー",
    greeting_hint: "帰宅への変化時に挨拶します — 初回読み込み時ではありません。", greeting_lasts: "挨拶の表示時間", greeting_name: "お帰りなさい、{name}！",
    greeting_text: "挨拶文（任意）", greeting_text_hint: "空欄 =「お帰りなさい、<name>！」", greeting_toggle: "誰かが帰宅したらうれしい目",
    hide_idle: "待機時に隠す", hol_auto: "自動 — 祝日ごとに自動で切り替え", hol_birthday: "誕生日",
    hol_canada_day: "カナダの日", hol_celebration: "お祝い", hol_christmas: "クリスマス",
    hol_easter: "イースター", hol_halloween: "ハロウィン", hol_manual: "{name}（手動）",
    hol_new_year: "元日", hol_off: "オフ", hol_st_patricks: "聖パトリックの日",
    hol_summer: "夏の太陽", hol_thanksgiving: "感謝祭", hol_valentines: "バレンタインデー",
    hol_winter: "冬の雪", hold: "長押し", holiday_hint: "オフ = 通常の目（デフォルト）。自動 = お住まいの国の祝日ごとにテーマが自動で変わり、祝日の間ずっと続き、その後あなたの色／スタイル／設定に正確に戻ります。または祝日を1つ自分で選べます — 手動の選択は変更するまで続きます。誕生日は手動のみです。",
    holiday_label: "祝日テーマ", idle: "待機中", international: "国際",
    label_text: "ラベル文（任意、状態ラベルを上書き）", language: "言語", language_auto: "自動（Home Assistant の言語）",
    language_hint: "自動では Home Assistant の言語に従います。言語を選ぶと固定されます。", large: "大", lead_days: "自動：各祝日の何日前から始めるか",
    lead_hint: "0 = 祝日当日のみ。7 = 1週間の盛り上げ（デフォルト）。30 = まる1か月。", listening: "聞き取り中", load: "読み込む",
    look_around: "待機時に見回す", media_player: "メディアプレーヤー", medium: "中",
    minutes_idle: "分待機", mouth_hint: "話す口は応答中にすでに表示されます。これで顔の残りが加わります。", mouth_toggle: "口を表示（笑顔、話す、悲しい、真一文字）",
    music: "音楽", music_hint: "サテライトが待機中のときのみ — 音声が常に優先されます。", music_toggle: "音楽再生中にイコライザーバーで踊る",
    mute_entity: "ミュートエンティティ（スイッチ／バイナリセンサー／入力ブール値）", mute_hint: "オン = ミュート中。サテライトのどの状態よりも上に表示されます。", mute_label_toggle: "「ミュート中」ラベルを表示",
    mute_toggle: "マイクがミュートのとき斜線＋バッジを表示", muted: "ミュート中", night_brightness: "夜の明るさ",
    night_end: "夜の終了", night_hint: "夜をまたぐ時間も使えます（例：22:00～07:00）。", night_start: "夜の開始",
    night_toggle: "夜に目を暗くする", no_presets: "保存済みプリセットはまだありません。目を好みに設定し、上で名前を付けて保存してください。", now_playing_toggle: "再生中に曲名＋アーティストを表示",
    offline: "オフライン", peek_every: "のぞく間隔", peek_lasts: "のぞく時間",
    pet_toggle: "なでる：タップでうれしいまばたき＋ハート", popup_hint: "壁掛けタブレット用。オーバーレイはサテライトが聞き取り中・考え中・話し中の間と、この遅延の間だけ表示されます。", popup_stay: "待機になってから表示し続ける時間",
    popup_toggle: "サテライトが起きたら全画面にする", preset_builtin_loaded: "組み込み「{name}」を読み込みました。調整して、自分の名前で保存してください。", preset_cat_desc: "なでられるのが大好きな緑の猫の目",
    preset_cat_name: "猫", preset_christmas_desc: "祝日テーマ自動、暖かい赤い光彩", preset_deleted: "「{name}」を削除しました。",
    preset_exists: "「{name}」はすでにあります — 保存すると置き換わります。", preset_full: "プリセット一覧がいっぱいです（{max}）。1つ削除するか、既存の名前で上書き保存してください。", preset_hal_desc: "画面を乗っ取る赤い目",
    preset_jarvis_desc: "ロボットの輪、シアンの光彩、指を追う", preset_loaded: "「{name}」を読み込みました。", preset_minimal_desc: "小さく静か、ラベルなし",
    preset_minimal_name: "ミニマル", preset_name_first: "まずプリセットに名前を付けてください。", preset_name_placeholder: "例：夜のキッチン",
    preset_party_desc: "状態カラー、音楽ダンス、誕生日テーマ", preset_party_name: "パーティー", preset_replaced: "「{name}」を置き換えました。",
    preset_saved: "「{name}」を保存しました。", preset_sleepy_desc: "眠そうな目、夜の減光、うとうと、時計", preset_sleepy_name: "眠い夜",
    preset_wall_desc: "時計・部屋・すべての追加機能付きの大きなポップアップの目", preset_wall_name: "壁掛けタブレット", presets_hint: "プリセットはこのカードの設定内に保存されるため、ダッシュボードと一緒に移動します。すでに使った名前で保存するとそのプリセットが置き換わります。最大 {max} 件。",
    presets_load_hint: "ワンタップで組み込みを読み込みます。どのプリセットを読み込んでも変わるのは見た目と動作だけです — サテライトとエンティティの選択、保存済みプリセット、デモモードはそのままです。組み込みを調整して、自分の名前で保存してください。", presets_save_label: "現在の設定をプリセットとして保存", processing: "考え中",
    responding: "話し中", satellite: "音声サテライト", satellite_hint: "空欄にすると最初の assist_satellite を自動で探します。",
    save: "保存", sec_alert: "警報の目", sec_clock: "時計と曲名",
    sec_event: "イベントブリッジ", sec_greeting: "帰宅の挨拶", sec_holiday: "祝日テーマ",
    sec_label: "ラベルとデモ", sec_language_country: "言語と国", sec_look: "見た目",
    sec_mouth: "口と表情", sec_music: "音楽の目", sec_mute: "ミュートオーバーレイ",
    sec_night: "夜の減光", sec_popup: "ポップアップモード", sec_presets: "プリセット",
    sec_satellite: "音声サテライト", sec_sleep: "自動スリープ", sec_state_colors: "状態ごとの色",
    sec_tap: "タップアクション", sec_timer: "タイマーの目", sec_touch: "タッチ",
    sec_weather: "天気の目", seconds: "秒", show_label: "ラベルを表示",
    show_room: "部屋名を表示（アクティブなサテライト）", size: "サイズ", sleep: "睡眠中",
    size_auto: "自動（画面を検出）", size_fill: "カードいっぱい",
    size_hint: "自動は画面（スマホ、タブレット、壁パネル、デスクトップ）を検出してちょうどいい大きさにします。カードの場所より大きくはなりません。",
    size_detected: "検出: {device}、{width}×{height}", device_phone: "スマホ", device_tablet: "タブレット",
    device_wall: "壁パネル", device_desktop: "デスクトップ",
    sleep_after: "この時間後に眠る", sleep_hint: "たれたまぶた、ゆっくりした呼吸、Z。サテライトの活動・警報・イベント・タップで起きます。デモモードでは決して眠りません。", sleep_toggle: "長い待機のあとうとうとする",
    small: "小", state_colors_hint: "オフ = 上の1色の目（オフライン時はグレー）。", state_colors_toggle: "状態ごとに違う色を使う",
    style_cat: "猫", style_robot: "ロボットの輪", style_round: "丸い",
    style_sleepy: "眠そう", tap: "タップ", timer_entity: "タイマーエンティティ",
    timer_hint: "空欄で自動検索：アクティブなタイマー、または音声サテライトの Timer list エンティティ（Home Assistant 2026.12）。", timer_toggle: "タイマーのカウントダウンリング＋残り時間を表示", touch_hint: "なでる動作は下のタップアクションに加えて行われます — タップ／長押し／ダブルタップのアクションはそのまま実行されます。",
    weather: "天気", weather_cloud: "曇り", weather_entity: "天気エンティティ",
    weather_fog: "霧", weather_hint: "太陽／月／雲／雨／雪／嵐／霧／風の顔。音声・警報・音楽が常に優先されます。", weather_moon: "晴れた夜",
    weather_rain: "雨", weather_snow: "雪", weather_storm: "嵐",
    weather_sun: "晴れ", weather_toggle: "待機中に天気をのぞく", weather_wind: "風が強い",
    your_presets: "あなたのプリセット",
  },
  zh: {
    action_more_info: "更多信息", action_navigate: "前往仪表板页面", action_none: "不做任何操作",
    action_path_hint: "路径仅用于“前往仪表板页面”。必须以 / 开头并位于 Home Assistant 内。", alert: "警报", alert_entity: "警报实体（门铃、移动、报警…）",
    alert_hint: "显示实体名称。聆听/思考/说话仍然优先；警报优先于音乐和空闲。", alert_toggle: "警报实体开启时闪烁红色", background: "背景",
    bg_card: "卡片", bg_transparent: "透明", blink_speed: "眨眼速度",
    builtin_presets: "内置预设", clock_date: "包含日期", clock_hint: "歌曲标题使用音乐眼睛的媒体播放器。长标题会滚动（除非开启减少动态效果）。",
    clock_toggle: "在眼睛下方显示时间", colour_blue: "蓝色", colour_green: "绿色",
    colour_light: "浅色", colour_purple: "紫色", colour_sepia: "棕褐色",
    colour_theme: "主题", country: "国家", country_auto: "自动（Home Assistant 国家）",
    country_hint: "自动跟随您的 Home Assistant 国家。节日主题跟随该国日历。", country_hint2: "国际仅使用广为庆祝的节日。", days: "天",
    delete: "删除", demo_toggle: "演示模式（循环状态，忽略卫星）", dim_idle: "空闲时变暗",
    double_tap: "双击", event: "消息", event_hint: "从自动化中以 message / expression / color 数据触发此事件。见 README 示例。",
    event_lasts: "消息持续时间", event_toggle: "允许自动化在眼睛上显示消息", event_type: "事件类型",
    expressions_toggle: "显示表情眉毛（开心 / 警觉 / 难过）", extra_sat_hint: "最活跃的卫星优先：说话，然后聆听，然后思考。", extra_satellites: "额外卫星（逗号分隔，可选）",
    eye_colour: "眼睛颜色", eye_style: "眼睛样式", follow_toggle: "眼睛跟随手指 / 光标",
    glow: "光晕", greeting: "欢迎回家", greeting_entity: "人员 / 设备跟踪器",
    greeting_hint: "在变为在家时问候 — 首次加载时不会。", greeting_lasts: "问候持续时间", greeting_name: "欢迎回家，{name}！",
    greeting_text: "问候文本（可选）", greeting_text_hint: "空 = “欢迎回家，<name>！”", greeting_toggle: "有人回家时露出开心眼睛",
    hide_idle: "空闲时隐藏", hol_auto: "自动 — 每个节日自动切换", hol_birthday: "生日",
    hol_canada_day: "加拿大日", hol_celebration: "庆祝", hol_christmas: "圣诞节",
    hol_easter: "复活节", hol_halloween: "万圣节", hol_manual: "{name}（手动）",
    hol_new_year: "元旦", hol_off: "关闭", hol_st_patricks: "圣帕特里克节",
    hol_summer: "夏日阳光", hol_thanksgiving: "感恩节", hol_valentines: "情人节",
    hol_winter: "冬雪", hold: "长按", holiday_hint: "关闭 = 普通眼睛（默认）。自动 = 主题在您所在国家的每个节日自动切换，持续整个节日，然后完全恢复您自己的颜色/样式/设置。或自己选择一个节日 — 手动选择会保持不变，直到您更改。生日仅限手动。",
    holiday_label: "节日主题", idle: "空闲", international: "国际",
    label_text: "标签文本（可选，覆盖状态标签）", language: "语言", language_auto: "自动（Home Assistant 语言）",
    language_hint: "自动跟随您的 Home Assistant 语言。选择语言可强制使用。", large: "大", lead_days: "自动：在每个节日前多少天开始",
    lead_hint: "0 = 仅节日当天。7 = 一周预热（默认）。30 = 整整一个月。", listening: "聆听中", load: "加载",
    look_around: "空闲时四处张望", media_player: "媒体播放器", medium: "中",
    minutes_idle: "分钟空闲", mouth_hint: "回应时已经会显示说话的嘴；这些会补上脸的其余部分。", mouth_toggle: "显示嘴巴（微笑、说话、难过、平直）",
    music: "音乐", music_hint: "仅当卫星空闲时 — 语音始终优先。", music_toggle: "播放音乐时随均衡器条跳舞",
    mute_entity: "静音实体（开关 / 二进制传感器 / input boolean）", mute_hint: "开启 = 已静音。显示在任何卫星状态之上。", mute_label_toggle: "显示“已静音”标签",
    mute_toggle: "麦克风静音时显示斜线 + 徽标", muted: "已静音", night_brightness: "夜间亮度",
    night_end: "夜间结束", night_hint: "支持跨夜时段，例如 22:00 至 07:00。", night_start: "夜间开始",
    night_toggle: "夜间让眼睛变暗", no_presets: "尚无保存的预设。把眼睛调成您喜欢的样子，在上方命名并保存。", now_playing_toggle: "播放时显示歌曲标题 + 艺人",
    offline: "离线", peek_every: "每隔多久瞄一眼", peek_lasts: "瞄一眼持续时间",
    pet_toggle: "摸摸它：点按露出开心眨眼 + 爱心", popup_hint: "适用于壁挂平板。覆盖层仅在卫星聆听、思考或说话时加上此延迟期间显示。", popup_stay: "变为空闲后继续显示",
    popup_toggle: "卫星唤醒时全屏显示", preset_builtin_loaded: "已加载内置“{name}”。调整后以您自己的名称保存。", preset_cat_desc: "喜欢被摸的绿色猫眼",
    preset_cat_name: "猫", preset_christmas_desc: "节日主题自动，温暖的红色光晕", preset_deleted: "已删除“{name}”。",
    preset_exists: "“{name}”已存在 — 保存将替换它。", preset_full: "预设列表已满（{max}）。请删除一个，或以现有名称覆盖保存。", preset_hal_desc: "接管屏幕的红眼睛",
    preset_jarvis_desc: "机器人圆环，青色光晕，跟随手指", preset_loaded: "已加载“{name}”。", preset_minimal_desc: "小巧、安静、无标签",
    preset_minimal_name: "极简", preset_name_first: "请先给预设命名。", preset_name_placeholder: "例如：夜间厨房",
    preset_party_desc: "状态颜色、音乐舞蹈、生日主题", preset_party_name: "派对", preset_replaced: "已替换“{name}”。",
    preset_saved: "已保存“{name}”。", preset_sleepy_desc: "困倦的眼睛、夜间变暗、打瞌睡、时钟", preset_sleepy_name: "困倦之夜",
    preset_wall_desc: "带时钟、房间和所有额外功能的大弹出眼睛", preset_wall_name: "壁挂平板", presets_hint: "预设保存在此卡片的设置中，因此会随仪表板一起移动。以已用过的名称保存会替换该预设。最多 {max} 个预设。",
    presets_load_hint: "一点即可加载内置预设。加载任何预设仅改变外观和行为 — 您的卫星和实体选择、已保存预设和演示模式保持不变。调整内置预设后以您自己的名称保存。", presets_save_label: "将当前设置保存为预设", processing: "思考中",
    responding: "说话中", satellite: "语音卫星", satellite_hint: "留空可自动查找第一个 assist_satellite。",
    save: "保存", sec_alert: "警报眼睛", sec_clock: "时钟与歌曲标题",
    sec_event: "事件桥", sec_greeting: "到家问候", sec_holiday: "节日主题",
    sec_label: "标签与演示", sec_language_country: "语言与国家", sec_look: "外观",
    sec_mouth: "嘴巴与表情", sec_music: "音乐眼睛", sec_mute: "静音覆盖层",
    sec_night: "夜间变暗", sec_popup: "弹出模式", sec_presets: "预设",
    sec_satellite: "语音卫星", sec_sleep: "自动睡眠", sec_state_colors: "各状态颜色",
    sec_tap: "点按操作", sec_timer: "计时器眼睛", sec_touch: "触摸",
    sec_weather: "天气眼睛", seconds: "秒", show_label: "显示标签",
    show_room: "显示房间名称（活跃卫星）", size: "大小", sleep: "睡眠中",
    size_auto: "自动（检测屏幕）", size_fill: "填满卡片",
    size_hint: "自动会检测屏幕——手机、平板、墙面面板或桌面——并选合适的大小，绝不会超过卡片在仪表盘上的位置。",
    size_detected: "已检测：{device}，{width}×{height}", device_phone: "手机", device_tablet: "平板",
    device_wall: "墙面面板", device_desktop: "桌面",
    sleep_after: "多久后睡觉", sleep_hint: "眼皮下垂、缓慢呼吸、Z。在卫星活动、警报、事件或点按时醒来。演示模式下绝不睡觉。", sleep_toggle: "长时间空闲后打瞌睡",
    small: "小", state_colors_hint: "关闭 = 上方单一眼睛颜色（离线时为灰色）。", state_colors_toggle: "每个状态使用不同颜色",
    style_cat: "猫", style_robot: "机器人圆环", style_round: "圆形",
    style_sleepy: "困倦", tap: "点按", timer_entity: "计时器实体",
    timer_hint: "留空可自动查找：活跃的计时器，或语音卫星的 Timer list 实体（Home Assistant 2026.12）。", timer_toggle: "显示计时器的倒计时圆环 + 剩余时间", touch_hint: "摸摸是在下方点按操作之外进行的 — 您的点按 / 长按 / 双击操作仍会运行。",
    weather: "天气", weather_cloud: "多云", weather_entity: "天气实体",
    weather_fog: "有雾", weather_hint: "太阳 / 月亮 / 云 / 雨 / 雪 / 风暴 / 雾 / 风的面孔。语音、警报和音乐始终优先。", weather_moon: "晴朗夜晚",
    weather_rain: "下雨", weather_snow: "下雪", weather_storm: "风暴",
    weather_sun: "晴天", weather_toggle: "空闲时瞄一眼天气", weather_wind: "有风",
    your_presets: "您的预设",
  },
};

// Supported UI languages. 'auto' (the default) follows the Home
// Assistant language; anything unsupported falls back to English.
const ASSIST_EYES_LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'fr', name: 'Français' },
  { code: 'de', name: 'Deutsch' },
  { code: 'es', name: 'Español' },
  { code: 'pt', name: 'Português' },
  { code: 'it', name: 'Italiano' },
  { code: 'nl', name: 'Nederlands' },
  { code: 'pl', name: 'Polski' },
  { code: 'sv', name: 'Svenska' },
  { code: 'da', name: 'Dansk' },
  { code: 'nb', name: 'Norsk' },
  { code: 'fi', name: 'Suomi' },
  { code: 'cs', name: 'Čeština' },
  { code: 'uk', name: 'Українська' },
  { code: 'ja', name: '日本語' },
  { code: 'zh', name: '简体中文' },
];
const ASSIST_EYES_LANGUAGE_CODES = ASSIST_EYES_LANGUAGES.map((l) => l.code);
// BCP-47 locale per language, for the clock date.
const ASSIST_EYES_LOCALES = {
  en: 'en-US', fr: 'fr-FR', de: 'de-DE', es: 'es-ES', pt: 'pt-PT',
  it: 'it-IT', nl: 'nl-NL', pl: 'pl-PL', sv: 'sv-SE', da: 'da-DK',
  nb: 'nb-NO', fi: 'fi-FI', cs: 'cs-CZ', uk: 'uk-UA', ja: 'ja-JP',
  zh: 'zh-CN',
};

// Countries with their own holiday calendar (see the holiday section).
// 'INTL' = widely celebrated holidays only. '' (auto with no country
// info anywhere) keeps the pre-country worldwide set, so existing
// configs behave exactly as before.
const ASSIST_EYES_COUNTRIES = [
  'CA', 'US', 'GB', 'IE', 'AU', 'NZ', 'DE', 'FR', 'ES', 'IT', 'NL',
  'BE', 'PL', 'SE', 'DK', 'NO', 'FI', 'PT', 'BR', 'MX', 'JP', 'IN',
  'ZA', 'CZ', 'UA', 'INTL',
];
const ASSIST_EYES_COUNTRY_NAMES = {
  CA: 'Canada', US: 'United States', GB: 'United Kingdom', IE: 'Ireland',
  AU: 'Australia', NZ: 'New Zealand', DE: 'Germany', FR: 'France',
  ES: 'Spain', IT: 'Italy', NL: 'Netherlands', BE: 'Belgium',
  PL: 'Poland', SE: 'Sweden', DK: 'Denmark', NO: 'Norway',
  FI: 'Finland', PT: 'Portugal', BR: 'Brazil', MX: 'Mexico',
  JP: 'Japan', IN: 'India', ZA: 'South Africa', CZ: 'Czechia',
  UA: 'Ukraine', INTL: 'International',
};

// 'fr-CA' / 'pt_BR' / 'zh-Hans' -> supported code or ''.
function assistEyesNormalizeLanguageCode(value) {
  if (typeof value !== 'string') return '';
  const tag = value.trim().toLowerCase().replace(/_/g, '-');
  if (!tag) return '';
  let base = tag.split('-')[0];
  if (base === 'no' || base === 'nn') base = 'nb';
  if (base === 'in') base = 'id';
  return ASSIST_EYES_LANGUAGE_CODES.includes(base) ? base : '';
}

function assistEyesHassLanguageTag(hass) {
  if (!hass || typeof hass !== 'object') return '';
  if (typeof hass.language === 'string' && hass.language) return hass.language;
  if (hass.locale && typeof hass.locale.language === 'string') {
    return hass.locale.language;
  }
  if (hass.config && typeof hass.config.language === 'string') {
    return hass.config.language;
  }
  return '';
}

// The language actually shown: manual pick, else Home Assistant's,
// else English. Never blank, never unsupported.
function assistEyesResolveLanguage(config, hass) {
  const cfg = config && typeof config === 'object' ? config : {};
  const manual = assistEyesNormalizeLanguageCode(cfg.language);
  if (cfg.language && cfg.language !== 'auto' && manual) return manual;
  return assistEyesNormalizeLanguageCode(assistEyesHassLanguageTag(hass)) || 'en';
}

// Translate one key. Missing/unknown keys fall back to English, then
// to the key itself — a label is never blank.
function assistEyesTranslate(lang, key, vars) {
  const table = ASSIST_EYES_I18N[lang] || ASSIST_EYES_I18N.en;
  let text = table[key] || ASSIST_EYES_I18N.en[key] || key;
  if (vars) {
    Object.keys(vars).forEach((name) => {
      text = text.split('{' + name + '}').join(String(vars[name]));
    });
  }
  return text;
}

function assistEyesNormalizeCountryCode(value) {
  if (typeof value !== 'string') return '';
  const code = value.trim().toUpperCase();
  return ASSIST_EYES_COUNTRIES.includes(code) ? code : '';
}

// The country whose holiday calendar Auto follows: manual pick, else
// Home Assistant's country, else the region in the language tag
// (fr-CA -> CA), else '' = the pre-country worldwide set.
function assistEyesResolveCountry(config, hass) {
  const cfg = config && typeof config === 'object' ? config : {};
  if (cfg.country && cfg.country !== 'auto') {
    const manual = assistEyesNormalizeCountryCode(cfg.country);
    if (manual) return manual;
  }
  const fromHass =
    hass && hass.config ? assistEyesNormalizeCountryCode(hass.config.country) : '';
  if (fromHass) return fromHass;
  const tag = assistEyesHassLanguageTag(hass).replace(/_/g, '-');
  const parts = tag.split('-');
  for (let i = 1; i < parts.length; i += 1) {
    const region = assistEyesNormalizeCountryCode(parts[i]);
    if (region && region !== 'INTL') return region;
  }
  return '';
}

const ASSIST_EYES_PRESETS = [
  { name: 'Blue', value: '#38bdf8' },
  { name: 'Purple', value: '#a78bfa' },
  { name: 'Light', value: '#e5e7eb' },
  { name: 'Sepia', value: '#d6a35c' },
  { name: 'Green', value: '#4ade80' },
  { name: 'Theme', value: 'var(--primary-color)' },
];

const ASSIST_EYES_STYLES = ['round', 'robot', 'cat', 'sleepy'];

const ASSIST_EYES_ALERT_COLOR = '#ef4444';
const ASSIST_EYES_OFFLINE_COLOR = '#aeb9c6';

const ASSIST_EYES_DEFAULTS = {
  entity: '',
  entities: [],
  color: '#38bdf8',
  glow: 12,
  size: 'auto',
  background: 'card',
  hide_when_idle: false,
  dim_when_idle: true,
  show_label: true,
  label: '',
  demo: false,
  tap_action: { action: 'more-info' },
  // v0.2.0 — every extra is off by default, so a v0.1.0 config renders
  // exactly as before. look_around defaults on because v0.1.0 always did it.
  eye_style: 'round',
  blink_speed: 1,
  look_around: true,
  state_colors: false,
  color_idle: '#38bdf8',
  color_listening: '#4ade80',
  color_processing: '#fbbf24',
  color_responding: '#38bdf8',
  color_offline: ASSIST_EYES_OFFLINE_COLOR,
  timer_eyes: false,
  timer_entity: '',
  music_eyes: false,
  media_player_entity: '',
  alert_eyes: false,
  alert_entity: '',
  popup_mode: false,
  popup_hide_delay: 5,
  night_dim: false,
  night_start: '22:00',
  night_end: '07:00',
  night_dim_level: 40,
  hold_action: { action: 'none' },
  double_tap_action: { action: 'none' },
  show_room_name: false,
  // v0.2.0 world-search extras — also all off by default.
  mute_overlay: false,
  mute_entity: '',
  mute_show_label: true,
  weather_eyes: false,
  weather_entity: '',
  weather_peek_interval: 60,
  weather_peek_seconds: 6,
  auto_sleep: false,
  auto_sleep_minutes: 5,
  arrival_greeting: false,
  greeting_entity: '',
  greeting_seconds: 10,
  greeting_text: '',
  show_mouth: false,
  show_expressions: false,
  show_clock: false,
  clock_show_date: false,
  show_now_playing: false,
  event_bridge: false,
  event_type: 'assist_eyes_message',
  event_seconds: 8,
  seasonal_theme: 'off',
  holiday_lead_days: 7,
  follow_pointer: false,
  pet_eyes: false,
  // Language + country: 'auto' follows Home Assistant (language /
  // country), or pick one yourself. Defaults keep old configs as-is.
  language: 'auto',
  country: 'auto',
  // Saved settings presets: { name: { ...look/behaviour settings } }.
  // Stored in the card config so they travel with the dashboard.
  presets: {},
};

// Holiday / season themes. 'off' and 'auto' are modes, the rest are
// manual picks; auto picks one of them by date (see seasonalThemeForDate).
const ASSIST_EYES_SEASONAL_THEMES = [
  'off', 'auto', 'christmas', 'new_year', 'valentines', 'st_patricks',
  'easter', 'halloween', 'canada_day', 'thanksgiving', 'birthday',
  'winter', 'summer', 'celebration',
];

// Eye tint per theme. Applied over the main colour only: alert red, an
// event colour and colour-per-state all still win, and offline stays grey.
const ASSIST_EYES_SEASONAL_COLORS = {
  christmas: '#f87171',
  new_year: '#facc15',
  valentines: '#f472b6',
  st_patricks: '#4ade80',
  easter: '#c4b5fd',
  halloween: '#fb923c',
  canada_day: '#ef4444',
  thanksgiving: '#d97706',
  birthday: '#38bdf8',
  winter: '#bae6fd',
  summer: '#fbbf24',
  celebration: '#facc15',
};

/* ---------------- Settings presets ---------------- */

// Entity picks are never saved into a preset and never changed by
// loading one: a preset is the look + behaviour, your satellite and
// helper entities stay exactly as picked. The saved-presets list and
// demo mode are likewise kept on load.
const ASSIST_EYES_ENTITY_KEYS = [
  'entity', 'entities', 'timer_entity', 'media_player_entity',
  'alert_entity', 'mute_entity', 'weather_entity', 'greeting_entity',
];
const ASSIST_EYES_PRESET_SETTING_KEYS = [
  'color', 'glow', 'size', 'background', 'hide_when_idle', 'dim_when_idle',
  'show_label', 'label', 'tap_action', 'hold_action', 'double_tap_action',
  'eye_style', 'blink_speed', 'look_around',
  'state_colors', 'color_idle', 'color_listening', 'color_processing',
  'color_responding', 'color_offline',
  'timer_eyes', 'music_eyes', 'alert_eyes',
  'popup_mode', 'popup_hide_delay',
  'night_dim', 'night_start', 'night_end', 'night_dim_level',
  'show_room_name', 'mute_overlay', 'mute_show_label',
  'weather_eyes', 'weather_peek_interval', 'weather_peek_seconds',
  'auto_sleep', 'auto_sleep_minutes',
  'arrival_greeting', 'greeting_seconds', 'greeting_text',
  'show_mouth', 'show_expressions', 'show_clock', 'clock_show_date',
  'show_now_playing', 'event_bridge', 'event_type', 'event_seconds',
  'seasonal_theme', 'holiday_lead_days', 'follow_pointer', 'pet_eyes',
];
const ASSIST_EYES_PRESET_MAX = 24;
const ASSIST_EYES_PRESET_NAME_MAX = 40;

// Built-in starting points. One tap loads one; tweak it, then save it
// under your own name. Anything not listed goes back to its default,
// so a built-in always looks the way it is described.
const ASSIST_EYES_BUILTIN_PRESETS = [
  {
    name: 'Jarvis',
    description: 'Robot rings, cyan glow, follows your finger',
    settings: {
      eye_style: 'robot', color: '#22d3ee', glow: 24, blink_speed: 1,
      state_colors: true, color_idle: '#22d3ee', color_listening: '#34d399',
      color_processing: '#fbbf24', color_responding: '#38bdf8',
      color_offline: '#64748b',
      show_mouth: true, show_expressions: true, follow_pointer: true,
      dim_when_idle: false,
    },
  },
  {
    name: 'HAL',
    description: 'Red eyes that take over the screen',
    settings: {
      eye_style: 'round', color: '#ef4444', glow: 28, size: 'large',
      blink_speed: 0.5, look_around: false, dim_when_idle: false,
      show_label: false, popup_mode: true, popup_hide_delay: 8,
    },
  },
  {
    name: 'Cat',
    description: 'Green cat eyes that love a pet',
    settings: {
      eye_style: 'cat', color: '#4ade80', glow: 14, blink_speed: 1.4,
      look_around: true, follow_pointer: true, pet_eyes: true,
      show_mouth: true, show_expressions: true,
    },
  },
  {
    name: 'Sleepy Night',
    description: 'Sleepy eyes, night dim, dozes off, clock',
    settings: {
      eye_style: 'sleepy', color: '#93c5fd', glow: 6, blink_speed: 0.6,
      night_dim: true, night_start: '22:00', night_end: '07:00',
      night_dim_level: 25, auto_sleep: true, auto_sleep_minutes: 5,
      show_clock: true, dim_when_idle: true,
    },
  },
  {
    name: 'Party',
    description: 'State colours, music dance, birthday theme',
    settings: {
      eye_style: 'round', color: '#f472b6', glow: 26, blink_speed: 1.6,
      state_colors: true, color_idle: '#f472b6', color_listening: '#4ade80',
      color_processing: '#facc15', color_responding: '#38bdf8',
      color_offline: '#aeb9c6',
      music_eyes: true, show_now_playing: true, pet_eyes: true,
      show_mouth: true, show_expressions: true, seasonal_theme: 'birthday',
      dim_when_idle: false,
    },
  },
  {
    name: 'Minimal',
    description: 'Small, quiet, no label',
    settings: {
      eye_style: 'round', color: '#e5e7eb', glow: 4, size: 'small',
      background: 'transparent', blink_speed: 0.8,
      show_label: false, dim_when_idle: true,
    },
  },
  {
    name: 'Wall Tablet',
    description: 'Big pop-up eyes with clock, room and every extra',
    settings: {
      eye_style: 'round', color: '#38bdf8', glow: 18, size: 'large',
      popup_mode: true, popup_hide_delay: 8,
      show_clock: true, clock_show_date: true, show_room_name: true,
      timer_eyes: true, music_eyes: true, show_now_playing: true,
      alert_eyes: true, mute_overlay: true, weather_eyes: true,
      arrival_greeting: true, event_bridge: true,
      show_mouth: true, show_expressions: true,
      follow_pointer: true, pet_eyes: true, seasonal_theme: 'auto',
      dim_when_idle: false,
    },
  },
  {
    name: 'Christmas',
    description: 'Holiday themes on Auto, warm red glow',
    settings: {
      eye_style: 'round', color: '#f87171', glow: 18,
      seasonal_theme: 'auto', holiday_lead_days: 14,
      show_mouth: true, show_expressions: true, pet_eyes: true,
    },
  },
];

const ASSIST_EYES_EXPRESSIONS = ['normal', 'happy', 'alert', 'sleepy', 'sad', 'talking'];

const ASSIST_EYES_SIZES = {
  auto: { stage: 188, cardSize: 4, rows: 4 },
  small: { stage: 132, cardSize: 3, rows: 3 },
  medium: { stage: 188, cardSize: 4, rows: 4 },
  large: { stage: 264, cardSize: 6, rows: 6 },
  fill: { stage: 264, cardSize: 8, rows: 8 },
};

/* ---------------- Screen detection + auto sizing ---------------- */
// Auto size DETECTS THE SCREEN itself — screen/inner size, pixel ratio,
// pointer type — classifies the device, and picks the size for that
// screen. The card container still caps it, so it never overflows its
// dashboard slot. Manual sizes override detection entirely.
//
// Thresholds (CSS pixels, short side = smaller of width/height):
//   phone   short side <= 480 (any pointer)
//   wall    touch (coarse pointer) and long side >= 1600
//   tablet  touch, everything else
//   desktop fine pointer / mouse, everything else
function assistEyesClassifyScreen(env) {
  const e = env && typeof env === 'object' ? env : {};
  const num = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0);
  const width = Math.round(num(e.innerWidth) || num(e.screenWidth) || 1024);
  const height = Math.round(num(e.innerHeight) || num(e.screenHeight) || 768);
  const shortSide = Math.min(width, height);
  const longSide = Math.max(width, height);
  const coarse = !!e.coarsePointer;
  let deviceClass;
  if (shortSide <= 480) deviceClass = 'phone';
  else if (coarse && longSide >= 1600) deviceClass = 'wall';
  else if (coarse) deviceClass = 'tablet';
  else deviceClass = 'desktop';
  return {
    deviceClass,
    width,
    height,
    shortSide,
    longSide,
    orientation: width >= height ? 'landscape' : 'portrait',
    devicePixelRatio: num(e.devicePixelRatio) || 1,
    coarsePointer: coarse,
  };
}

// Target size per detected device. Phone matches the old Medium look
// (500px stage cap, normal text) so existing dashboards do not shrink.
const ASSIST_EYES_AUTO_TARGETS = {
  phone: { stageMaxWidth: 500, textScale: 1, cardSize: 4, rows: 4 },
  tablet: { stageMaxWidth: 680, textScale: 1.15, cardSize: 6, rows: 6 },
  wall: { stageMaxWidth: 920, textScale: 1.5, cardSize: 8, rows: 8 },
  desktop: { stageMaxWidth: 680, textScale: 1.15, cardSize: 6, rows: 6 },
};

function assistEyesAutoSize(env, containerWidth) {
  const screen = assistEyesClassifyScreen(env);
  const target = ASSIST_EYES_AUTO_TARGETS[screen.deviceClass];
  const cap = Number.isFinite(Number(containerWidth)) && Number(containerWidth) > 0
    ? Number(containerWidth)
    : Infinity;
  return {
    ...screen,
    stageMaxWidth: Math.min(target.stageMaxWidth, cap),
    targetStageMaxWidth: target.stageMaxWidth,
    textScale: target.textScale,
    cardSize: target.cardSize,
    rows: target.rows,
  };
}

// Sections-view grid options for a size setting (+ detected screen for
// auto). Columns are HA's 12-wide section grid.
function assistEyesGridOptions(size, env) {
  const rows = size === 'auto'
    ? assistEyesAutoSize(env).rows
    : (ASSIST_EYES_SIZES[size] || ASSIST_EYES_SIZES.auto).rows;
  return {
    columns: 12,
    rows,
    min_columns: 4,
    max_columns: 12,
    min_rows: 3,
    max_rows: 10,
  };
}

function assistEyesCardSize(size, env) {
  if (size === 'auto') return assistEyesAutoSize(env).cardSize;
  return (ASSIST_EYES_SIZES[size] || ASSIST_EYES_SIZES.auto).cardSize;
}

// Read the real screen in the browser. Returns a plain env object for
// the pure functions above; safe (defaults) outside a browser.
function assistEyesDetectScreen() {
  if (typeof window === 'undefined') return {};
  const vv = window.visualViewport;
  const coarse = typeof window.matchMedia === 'function'
    ? window.matchMedia('(pointer: coarse)').matches ||
      window.matchMedia('(hover: none)').matches
    : false;
  return {
    screenWidth: window.screen ? window.screen.width : 0,
    screenHeight: window.screen ? window.screen.height : 0,
    innerWidth: vv && vv.width ? vv.width : window.innerWidth,
    innerHeight: vv && vv.height ? vv.height : window.innerHeight,
    devicePixelRatio: window.devicePixelRatio || 1,
    coarsePointer: coarse,
  };
}

// CSS named colours (CSS Color 4) + transparent/currentcolor. Used as the
// keyword whitelist where CSS.supports is unavailable (e.g. Node tests), so
// a made-up keyword like "notacolor" falls back instead of vanishing.
const ASSIST_EYES_NAMED_COLORS = new Set(
  ('aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond ' +
   'blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue ' +
   'cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey ' +
   'darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon ' +
   'darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet ' +
   'deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen ' +
   'fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew ' +
   'hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon ' +
   'lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey ' +
   'lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey ' +
   'lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine ' +
   'mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen ' +
   'mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite ' +
   'navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen ' +
   'paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple ' +
   'rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell ' +
   'sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan ' +
   'teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen ' +
   'transparent currentcolor').split(' ')
);

function assistEyesIsValidColor(value) {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  if (!v || v.length > 64) return false;
  if (/^#[0-9a-fA-F]{3}$/.test(v)) return true;
  if (/^#[0-9a-fA-F]{4}$/.test(v)) return true;
  if (/^#[0-9a-fA-F]{6}$/.test(v)) return true;
  if (/^#[0-9a-fA-F]{8}$/.test(v)) return true;
  if (/^var\(--[a-zA-Z0-9-]+\)$/.test(v)) return true;
  if (/^(rgb|rgba|hsl|hsla)\([0-9.,%\s/]+\)$/.test(v)) return true;
  // Anything else must be a real colour the browser understands (named
  // colours, oklch(), color-mix(), ...). CSS.supports rejects made-up
  // keywords and injection attempts alike.
  if (typeof CSS !== 'undefined' && CSS && typeof CSS.supports === 'function') {
    try {
      return CSS.supports('color', v);
    } catch (e) {
      return false;
    }
  }
  return ASSIST_EYES_NAMED_COLORS.has(v.toLowerCase());
}

function assistEyesClampNumber(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function assistEyesClampGlow(value) {
  return Math.round(
    assistEyesClampNumber(value, 0, 40, ASSIST_EYES_DEFAULTS.glow)
  );
}

function assistEyesBool(value, fallback) {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return fallback;
}

function assistEyesIsEntityId(value) {
  return typeof value === 'string' && /^[a-z_]+\.[a-z0-9_]+$/i.test(value.trim());
}

function assistEyesNormalizeEntityId(value) {
  return assistEyesIsEntityId(value) ? value.trim() : '';
}

function assistEyesNormalizeEntities(value) {
  const out = [];
  const push = (item) => {
    if (typeof item !== 'string') return;
    const id = item.trim();
    if (assistEyesIsEntityId(id) && !out.includes(id)) out.push(id);
  };
  if (Array.isArray(value)) value.forEach(push);
  else if (typeof value === 'string') value.split(',').forEach(push);
  return out;
}

// Only same-origin absolute paths may be navigated to. Rejects
// javascript:/data:/external URLs and protocol-relative //host paths.
function assistEyesIsSafeNavigationPath(value) {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  if (!v.startsWith('/')) return false;
  if (v.startsWith('//') || v.startsWith('/\\')) return false;
  if (/[\s\\\u0000-\u001f\u007f]/.test(v)) return false;
  return true;
}

// Normalizes one tap/hold/double-tap action. `fallback` is what a missing
// or invalid action becomes: more-info for tap (v0.1.0 behaviour), none
// for hold and double-tap.
function assistEyesNormalizeAction(value, fallback) {
  const fb = fallback === 'none' ? { action: 'none' } : { action: 'more-info' };
  if (typeof value === 'string') {
    return ['more-info', 'none'].includes(value) ? { action: value } : fb;
  }
  if (value && typeof value === 'object' && typeof value.action === 'string') {
    if (['more-info', 'none'].includes(value.action)) {
      return { action: value.action };
    }
    if (value.action === 'navigate') {
      // A navigate action with an unsafe/missing path does nothing rather
      // than falling through to a surprise more-info dialog.
      return assistEyesIsSafeNavigationPath(value.navigation_path)
        ? { action: 'navigate', navigation_path: value.navigation_path.trim() }
        : { action: 'none' };
    }
  }
  return fb;
}

function assistEyesNormalizeTapAction(value) {
  return assistEyesNormalizeAction(value, 'more-info');
}

// "22:00" style 24h time -> minutes since midnight, or null if invalid.
function assistEyesParseTime(value) {
  if (typeof value !== 'string') return null;
  const m = value.trim().match(/^([01]?\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

function assistEyesNormalizeTime(value, fallback) {
  const mins = assistEyesParseTime(value);
  if (mins === null) return fallback;
  const h = String(Math.floor(mins / 60)).padStart(2, '0');
  const m = String(mins % 60).padStart(2, '0');
  return h + ':' + m;
}

// Is `nowMinutes` inside the night window? Handles windows that wrap past
// midnight (22:00 -> 07:00). Start == end means no window (never night).
function assistEyesIsNight(nowMinutes, start, end) {
  const s = assistEyesParseTime(start);
  const e = assistEyesParseTime(end);
  const now = Number(nowMinutes);
  if (s === null || e === null || !Number.isFinite(now) || s === e) return false;
  const n = ((Math.floor(now) % 1440) + 1440) % 1440;
  if (s < e) return n >= s && n < e;
  return n >= s || n < e;
}

// Preset names: plain text only, collapsed spaces, capped length.
// Returns '' for a name with nothing usable in it.
function assistEyesSanitizePresetName(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[<>&"'`\\]/g, '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, ASSIST_EYES_PRESET_NAME_MAX)
    .trim();
}

// One preset's settings -> a full, valid look/behaviour snapshot.
// Only whitelisted setting keys are read (entity picks, the presets
// list, demo and anything unknown are ignored), missing keys take
// their defaults, and invalid values fall back like normal config.
// Returns null when there is no settings object at all.
function assistEyesNormalizePresetSettings(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const picked = {};
  ASSIST_EYES_PRESET_SETTING_KEYS.forEach((key) => {
    if (Object.prototype.hasOwnProperty.call(raw, key)) picked[key] = raw[key];
  });
  const normalized = assistEyesNormalizeConfig(picked);
  const out = {};
  ASSIST_EYES_PRESET_SETTING_KEYS.forEach((key) => {
    out[key] = normalized[key];
  });
  return out;
}

// The saved-presets map from config. Invalid entries are dropped,
// names sanitized, duplicates (any casing) overwrite, count capped.
// Never throws, whatever the YAML holds.
function assistEyesNormalizePresets(raw) {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  Object.keys(raw).forEach((rawName) => {
    const name = assistEyesSanitizePresetName(rawName);
    if (!name) return;
    const settings = assistEyesNormalizePresetSettings(raw[rawName]);
    if (!settings) return;
    const existing = Object.keys(out).find(
      (k) => k.toLowerCase() === name.toLowerCase()
    );
    if (!existing && Object.keys(out).length >= ASSIST_EYES_PRESET_MAX) return;
    if (existing && existing !== name) delete out[existing];
    out[name] = settings;
  });
  return out;
}

// The look/behaviour snapshot of a config, ready to store as a preset.
function assistEyesExtractPresetSettings(config) {
  const cfg = assistEyesNormalizeConfig(config);
  const out = {};
  ASSIST_EYES_PRESET_SETTING_KEYS.forEach((key) => {
    out[key] = cfg[key];
  });
  return out;
}

// Save current settings under `name`. Returns the new config, or null
// when the name is unusable or the preset cap is already reached with
// a new name. Saving under an existing name replaces that preset.
function assistEyesSavePreset(config, name) {
  const clean = assistEyesSanitizePresetName(name);
  if (!clean) return null;
  const cfg = assistEyesNormalizeConfig(config);
  const presets = Object.assign({}, cfg.presets);
  const existing = Object.keys(presets).find(
    (k) => k.toLowerCase() === clean.toLowerCase()
  );
  if (!existing && Object.keys(presets).length >= ASSIST_EYES_PRESET_MAX) {
    return null;
  }
  if (existing && existing !== clean) delete presets[existing];
  presets[clean] = assistEyesExtractPresetSettings(config);
  const base = config && typeof config === 'object' ? Object.assign({}, config) : {};
  base.presets = presets;
  return base;
}

function assistEyesDeletePreset(config, name) {
  const clean = assistEyesSanitizePresetName(name);
  const cfg = assistEyesNormalizeConfig(config);
  const presets = Object.assign({}, cfg.presets);
  const existing = Object.keys(presets).find(
    (k) => k.toLowerCase() === clean.toLowerCase()
  );
  if (existing) delete presets[existing];
  const base = config && typeof config === 'object' ? Object.assign({}, config) : {};
  base.presets = presets;
  return base;
}

// Load preset settings onto a config. Look/behaviour comes from the
// preset (defaults where the preset says nothing); entity picks, the
// saved-presets list and demo mode are kept from the current config.
function assistEyesApplyPreset(config, settings) {
  const normalized = assistEyesNormalizePresetSettings(settings);
  if (!normalized) return null;
  const cfg = assistEyesNormalizeConfig(config);
  const base = config && typeof config === 'object' ? Object.assign({}, config) : {};
  ASSIST_EYES_PRESET_SETTING_KEYS.forEach((key) => {
    base[key] = normalized[key];
  });
  ASSIST_EYES_ENTITY_KEYS.forEach((key) => {
    if (cfg[key] === '' || (Array.isArray(cfg[key]) && cfg[key].length === 0)) {
      delete base[key];
    } else {
      base[key] = cfg[key];
    }
  });
  base.presets = cfg.presets;
  base.demo = cfg.demo;
  if (!base.type) base.type = 'custom:assist-eyes-card';
  return base;
}

function assistEyesNormalizeConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const cfg = Object.assign({}, ASSIST_EYES_DEFAULTS, src);
  const d = ASSIST_EYES_DEFAULTS;
  cfg.entity = typeof src.entity === 'string' ? src.entity.trim() : '';
  cfg.entities = assistEyesNormalizeEntities(src.entities);
  cfg.color = assistEyesIsValidColor(src.color) ? src.color.trim() : d.color;
  cfg.glow = assistEyesClampGlow(src.glow === undefined ? d.glow : src.glow);
  cfg.size = Object.prototype.hasOwnProperty.call(ASSIST_EYES_SIZES, src.size)
    ? src.size
    : d.size;
  cfg.background = src.background === 'transparent' ? 'transparent' : 'card';
  cfg.hide_when_idle = assistEyesBool(src.hide_when_idle, d.hide_when_idle);
  cfg.dim_when_idle = assistEyesBool(src.dim_when_idle, d.dim_when_idle);
  cfg.show_label = assistEyesBool(src.show_label, d.show_label);
  cfg.label = typeof src.label === 'string' ? src.label.slice(0, 80) : '';
  cfg.demo = assistEyesBool(src.demo, d.demo);
  cfg.tap_action = assistEyesNormalizeAction(src.tap_action, 'more-info');
  cfg.hold_action = assistEyesNormalizeAction(src.hold_action, 'none');
  cfg.double_tap_action = assistEyesNormalizeAction(src.double_tap_action, 'none');

  cfg.eye_style = ASSIST_EYES_STYLES.includes(src.eye_style) ? src.eye_style : d.eye_style;
  cfg.blink_speed = Math.round(
    assistEyesClampNumber(src.blink_speed, 0.25, 3, d.blink_speed) * 100
  ) / 100;
  cfg.look_around = assistEyesBool(src.look_around, d.look_around);

  cfg.state_colors = assistEyesBool(src.state_colors, d.state_colors);
  ['idle', 'listening', 'processing', 'responding', 'offline'].forEach((s) => {
    const key = 'color_' + s;
    cfg[key] = assistEyesIsValidColor(src[key]) ? src[key].trim() : d[key];
  });

  cfg.timer_eyes = assistEyesBool(src.timer_eyes, d.timer_eyes);
  cfg.timer_entity = assistEyesNormalizeEntityId(src.timer_entity);
  cfg.music_eyes = assistEyesBool(src.music_eyes, d.music_eyes);
  cfg.media_player_entity = assistEyesNormalizeEntityId(src.media_player_entity);
  cfg.alert_eyes = assistEyesBool(src.alert_eyes, d.alert_eyes);
  cfg.alert_entity = assistEyesNormalizeEntityId(src.alert_entity);

  cfg.popup_mode = assistEyesBool(src.popup_mode, d.popup_mode);
  cfg.popup_hide_delay = Math.round(
    assistEyesClampNumber(src.popup_hide_delay, 0, 120, d.popup_hide_delay)
  );

  cfg.night_dim = assistEyesBool(src.night_dim, d.night_dim);
  cfg.night_start = assistEyesNormalizeTime(src.night_start, d.night_start);
  cfg.night_end = assistEyesNormalizeTime(src.night_end, d.night_end);
  cfg.night_dim_level = Math.round(
    assistEyesClampNumber(src.night_dim_level, 5, 100, d.night_dim_level)
  );

  cfg.show_room_name = assistEyesBool(src.show_room_name, d.show_room_name);

  cfg.mute_overlay = assistEyesBool(src.mute_overlay, d.mute_overlay);
  cfg.mute_entity = assistEyesNormalizeEntityId(src.mute_entity);
  cfg.mute_show_label = assistEyesBool(src.mute_show_label, d.mute_show_label);

  cfg.weather_eyes = assistEyesBool(src.weather_eyes, d.weather_eyes);
  cfg.weather_entity = assistEyesNormalizeEntityId(src.weather_entity);
  cfg.weather_peek_interval = Math.round(
    assistEyesClampNumber(src.weather_peek_interval, 10, 3600, d.weather_peek_interval)
  );
  cfg.weather_peek_seconds = Math.round(
    assistEyesClampNumber(src.weather_peek_seconds, 2, 30, d.weather_peek_seconds)
  );

  cfg.auto_sleep = assistEyesBool(src.auto_sleep, d.auto_sleep);
  // Fractional minutes are allowed (0.05 = 3s) so demos/tests can show it.
  cfg.auto_sleep_minutes =
    Math.round(assistEyesClampNumber(src.auto_sleep_minutes, 0.05, 240, d.auto_sleep_minutes) * 100) / 100;

  cfg.arrival_greeting = assistEyesBool(src.arrival_greeting, d.arrival_greeting);
  cfg.greeting_entity = assistEyesNormalizeEntityId(src.greeting_entity);
  cfg.greeting_seconds = Math.round(
    assistEyesClampNumber(src.greeting_seconds, 3, 60, d.greeting_seconds)
  );
  cfg.greeting_text = typeof src.greeting_text === 'string' ? src.greeting_text.slice(0, 80) : '';

  cfg.show_mouth = assistEyesBool(src.show_mouth, d.show_mouth);
  cfg.show_expressions = assistEyesBool(src.show_expressions, d.show_expressions);
  cfg.show_clock = assistEyesBool(src.show_clock, d.show_clock);
  cfg.clock_show_date = assistEyesBool(src.clock_show_date, d.clock_show_date);
  cfg.show_now_playing = assistEyesBool(src.show_now_playing, d.show_now_playing);

  cfg.event_bridge = assistEyesBool(src.event_bridge, d.event_bridge);
  cfg.event_type =
    typeof src.event_type === 'string' &&
    /^[a-z0-9_.-]{1,64}$/i.test(src.event_type.trim())
      ? src.event_type.trim()
      : d.event_type;
  cfg.event_seconds = Math.round(
    assistEyesClampNumber(src.event_seconds, 2, 60, d.event_seconds)
  );

  cfg.seasonal_theme = ASSIST_EYES_SEASONAL_THEMES.includes(src.seasonal_theme)
    ? src.seasonal_theme
    : d.seasonal_theme;
  cfg.holiday_lead_days = Math.round(
    assistEyesClampNumber(src.holiday_lead_days, 0, 30, d.holiday_lead_days)
  );
  cfg.follow_pointer = assistEyesBool(src.follow_pointer, d.follow_pointer);
  cfg.pet_eyes = assistEyesBool(src.pet_eyes, d.pet_eyes);
  cfg.language =
    src.language && src.language !== 'auto' &&
    assistEyesNormalizeLanguageCode(src.language)
      ? assistEyesNormalizeLanguageCode(src.language)
      : 'auto';
  cfg.country =
    src.country && src.country !== 'auto' &&
    assistEyesNormalizeCountryCode(src.country)
      ? assistEyesNormalizeCountryCode(src.country)
      : 'auto';
  cfg.presets = assistEyesNormalizePresets(src.presets);
  return cfg;
}

function assistEyesNormalizeState(value) {
  if (typeof value !== 'string') return 'unavailable';
  const s = value.trim().toLowerCase();
  return ['idle', 'listening', 'processing', 'responding'].includes(s) ? s : 'unavailable';
}

function assistEyesPickState(states) {
  let best = 'unavailable';
  (Array.isArray(states) ? states : []).forEach((s) => {
    const state = assistEyesNormalizeState(s);
    if (ASSIST_EYES_PRIORITY[state] > ASSIST_EYES_PRIORITY[best]) best = state;
  });
  return best;
}

function assistEyesStatesOf(hass) {
  return hass && hass.states && typeof hass.states === 'object' ? hass.states : {};
}

function assistEyesFindSatellite(hass) {
  const ids = Object.keys(assistEyesStatesOf(hass))
    .filter((id) => id.startsWith('assist_satellite.'))
    .sort();
  return ids.length ? ids[0] : '';
}

function assistEyesResolveEntities(config, hass) {
  const cfg = assistEyesNormalizeConfig(config);
  const ids = [];
  if (cfg.entity) ids.push(cfg.entity);
  cfg.entities.forEach((id) => {
    if (!ids.includes(id)) ids.push(id);
  });
  if (!ids.length) {
    const found = assistEyesFindSatellite(hass);
    if (found) ids.push(found);
  }
  return ids;
}

function assistEyesResolveState(config, hass) {
  const ids = assistEyesResolveEntities(config, hass);
  const states = assistEyesStatesOf(hass);
  let best = 'unavailable';
  let bestId = ids.length ? ids[0] : '';
  ids.forEach((id) => {
    const state = assistEyesNormalizeState(states[id] ? states[id].state : undefined);
    if (ASSIST_EYES_PRIORITY[state] > ASSIST_EYES_PRIORITY[best]) {
      best = state;
      bestId = id;
    }
  });
  return {
    // The satellite that is actually providing the winning state (used for
    // the room name and the more-info tap target).
    entityId: bestId,
    entityIds: ids,
    state: ids.length ? best : 'unavailable',
  };
}

function assistEyesFriendlyName(entityId, hass) {
  const states = assistEyesStatesOf(hass);
  const obj = entityId ? states[entityId] : null;
  const name =
    obj && obj.attributes && typeof obj.attributes.friendly_name === 'string'
      ? obj.attributes.friendly_name.trim()
      : '';
  if (name) return name.slice(0, 80);
  if (!entityId || !entityId.includes('.')) return '';
  return entityId
    .split('.')[1]
    .split('_')
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(' ');
}

function assistEyesLabelFor(config, state, hass) {
  const cfg = assistEyesNormalizeConfig(config);
  if (cfg.label) return cfg.label;
  const lang = assistEyesResolveLanguage(cfg, hass);
  const key = ASSIST_EYES_LABELS[state] ? state : assistEyesNormalizeState(state);
  return assistEyesTranslate(lang, key === 'unavailable' ? 'offline' : key);
}

// hide_when_idle collapses the whole card (host element included) so no
// blank cell is left in the dashboard grid.
function assistEyesIsHidden(config, state) {
  const cfg = assistEyesNormalizeConfig(config);
  return cfg.hide_when_idle && assistEyesNormalizeState(state) === 'idle';
}

/* ---------------- Timer parsing ---------------- */

// Durations arrive as seconds (number), "0:05:00" / "5:00" strings, or
// ISO timestamps for finish times. Anything unrecognised -> null, and the
// timer simply does not show. No shape is assumed to exist.
function assistEyesParseDurationSeconds(value) {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return value;
  if (typeof value !== 'string') return null;
  const v = value.trim();
  if (/^\d+(\.\d+)?$/.test(v)) return Number(v);
  const m = v.match(/^(?:(\d+):)?([0-5]?\d):([0-5]\d)(?:\.\d+)?$/);
  if (m) return Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  return null;
}

function assistEyesParseTimestampMs(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    // Seconds-since-epoch vs milliseconds: both turn up in the wild.
    return value > 1e12 ? value : value * 1000;
  }
  if (typeof value !== 'string' || !value.trim()) return null;
  const ms = Date.parse(value.trim());
  return Number.isFinite(ms) ? ms : null;
}

// One timer-ish record (a timer.* entity's attributes, or one entry of a
// Timer list entity's `timers` attribute) -> normalized timer or null.
function assistEyesParseTimerRecord(record, stateValue, nowMs) {
  if (!record || typeof record !== 'object') return null;
  const state = String(
    stateValue !== undefined ? stateValue : record.state || ''
  ).toLowerCase();
  if (['idle', 'off', 'unavailable', 'unknown', 'finished', 'cancelled', 'canceled'].includes(state)) {
    return null;
  }
  const paused = state === 'paused' || record.paused === true;

  const finishMs = assistEyesParseTimestampMs(
    record.finishes_at || record.finish_time || record.end_time || record.ends_at || record.expiry
  );
  let remaining = null;
  if (finishMs !== null && !paused) remaining = (finishMs - nowMs) / 1000;
  if (remaining === null) {
    remaining = assistEyesParseDurationSeconds(
      record.remaining !== undefined
        ? record.remaining
        : record.seconds_left !== undefined
          ? record.seconds_left
          : record.remaining_seconds !== undefined
            ? record.remaining_seconds
            : record.time_left
    );
  }
  if (remaining === null || remaining <= 0) return null;

  let total = assistEyesParseDurationSeconds(
    record.duration !== undefined
      ? record.duration
      : record.total_seconds !== undefined
        ? record.total_seconds
        : record.duration_seconds !== undefined
          ? record.duration_seconds
          : record.total
  );
  if (total !== null && total < remaining) total = remaining;

  const name =
    typeof record.name === 'string' && record.name.trim()
      ? record.name.trim().slice(0, 80)
      : typeof record.friendly_name === 'string' && record.friendly_name.trim()
        ? record.friendly_name.trim().slice(0, 80)
        : '';

  return {
    active: true,
    paused,
    name,
    remainingSeconds: remaining,
    totalSeconds: total,
    fraction: total ? Math.min(1, Math.max(0, remaining / total)) : null,
  };
}

// A whole entity -> its soonest active timer, or null. Handles a plain
// timer.* entity, a Timer list entity carrying a `timers` attribute array
// (HA 2026.12 voice satellites), and a numeric-seconds sensor.
function assistEyesParseTimerEntity(entityObj, nowMs) {
  if (!entityObj || typeof entityObj !== 'object') return null;
  const now = Number.isFinite(nowMs) ? nowMs : Date.now();
  const attrs =
    entityObj.attributes && typeof entityObj.attributes === 'object'
      ? entityObj.attributes
      : {};

  if (Array.isArray(attrs.timers)) {
    let best = null;
    attrs.timers.forEach((entry) => {
      const t = assistEyesParseTimerRecord(entry, undefined, now);
      if (t && (!best || t.remainingSeconds < best.remainingSeconds)) best = t;
    });
    if (best) return best;
  }

  const fromAttrs = assistEyesParseTimerRecord(attrs, entityObj.state, now);
  if (fromAttrs) return fromAttrs;

  // Numeric state = seconds left (only reached for an entity the user
  // picked as the timer entity, or an auto-found timer-ish entity).
  const numeric = assistEyesParseDurationSeconds(entityObj.state);
  if (numeric !== null && numeric > 0) {
    return {
      active: true,
      paused: false,
      name: assistEyesFriendlyName(entityObj.entity_id || '', {
        states: { [entityObj.entity_id]: entityObj },
      }),
      remainingSeconds: numeric,
      totalSeconds: null,
      fraction: null,
    };
  }
  return null;
}

// Auto-find a timer source when the user did not pick one: an active
// timer.* entity first, then any entity carrying a non-empty `timers`
// list (the HA 2026.12 Timer list shape), then a timer-named entity that
// is currently active. Returns '' when there is nothing to show.
function assistEyesFindTimerEntity(hass, nowMs) {
  const states = assistEyesStatesOf(hass);
  const ids = Object.keys(states).sort();
  const now = Number.isFinite(nowMs) ? nowMs : Date.now();

  for (const id of ids) {
    if (id.startsWith('timer.') && assistEyesParseTimerEntity(states[id], now)) return id;
  }
  for (const id of ids) {
    const attrs = states[id] && states[id].attributes;
    if (attrs && Array.isArray(attrs.timers) && attrs.timers.length &&
        assistEyesParseTimerEntity(states[id], now)) {
      return id;
    }
  }
  for (const id of ids) {
    if (/(^|\.)[^.]*timer/.test(id) && assistEyesParseTimerEntity(states[id], now)) return id;
  }
  return '';
}

function assistEyesResolveTimer(config, hass, nowMs) {
  const cfg = assistEyesNormalizeConfig(config);
  if (!cfg.timer_eyes) return null;
  const now = Number.isFinite(nowMs) ? nowMs : Date.now();
  const states = assistEyesStatesOf(hass);
  const id = cfg.timer_entity || assistEyesFindTimerEntity(hass, now);
  if (!id || !states[id]) return null;
  const timer = assistEyesParseTimerEntity(states[id], now);
  return timer ? Object.assign({ entityId: id }, timer) : null;
}

function assistEyesFormatDuration(seconds) {
  const total = Math.max(0, Math.ceil(Number(seconds) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, '0');
  if (h > 0) return h + ':' + String(m).padStart(2, '0') + ':' + ss;
  return m + ':' + ss;
}

/* ---------------- Music / alert ---------------- */

function assistEyesIsMusicPlaying(config, hass) {
  const cfg = assistEyesNormalizeConfig(config);
  if (!cfg.music_eyes || !cfg.media_player_entity) return false;
  const obj = assistEyesStatesOf(hass)[cfg.media_player_entity];
  return !!obj && String(obj.state).toLowerCase() === 'playing';
}

const ASSIST_EYES_ALERT_STATES = [
  'on', 'active', 'triggered', 'alarm', 'detected', 'true', 'open', 'motion', 'ringing',
];

function assistEyesIsAlertActive(config, hass) {
  const cfg = assistEyesNormalizeConfig(config);
  if (!cfg.alert_eyes || !cfg.alert_entity) return false;
  const obj = assistEyesStatesOf(hass)[cfg.alert_entity];
  if (!obj) return false;
  const state = String(obj.state).trim().toLowerCase();
  if (ASSIST_EYES_ALERT_STATES.includes(state)) return true;
  // A numeric sensor counts as alerting while it reads above zero.
  const n = Number(state);
  return state !== '' && Number.isFinite(n) && n > 0;
}

/* ---------------- Mute / weather / sleep / greeting ---------------- */

function assistEyesIsMuted(config, hass) {
  const cfg = assistEyesNormalizeConfig(config);
  if (!cfg.mute_overlay || !cfg.mute_entity) return false;
  const obj = assistEyesStatesOf(hass)[cfg.mute_entity];
  if (!obj) return false;
  return ['on', 'true', 'muted'].includes(String(obj.state).trim().toLowerCase());
}

// Home Assistant weather conditions -> eye face. Unknown/exceptional
// conditions map to null = normal eyes, never a guessed face.
const ASSIST_EYES_WEATHER_FACES = {
  sunny: 'sun',
  'clear-night': 'moon',
  partlycloudy: 'cloud',
  cloudy: 'cloud',
  fog: 'fog',
  rainy: 'rain',
  pouring: 'rain',
  snowy: 'snow',
  'snowy-rainy': 'snow',
  hail: 'snow',
  lightning: 'storm',
  'lightning-rainy': 'storm',
  windy: 'wind',
  'windy-variant': 'wind',
};

const ASSIST_EYES_WEATHER_LABELS = {
  sun: 'Sunny', moon: 'Clear night', cloud: 'Cloudy', fog: 'Foggy',
  rain: 'Rainy', snow: 'Snowy', storm: 'Stormy', wind: 'Windy',
};

const ASSIST_EYES_WEATHER_COLORS = {
  sun: '#fbbf24', moon: '#e5e7eb', cloud: '#cbd5e1', fog: '#cbd5e1',
  rain: '#60a5fa', snow: '#e0f2fe', storm: '#c4b5fd', wind: '#a5f3fc',
};

function assistEyesWeatherFace(condition) {
  if (typeof condition !== 'string') return null;
  return ASSIST_EYES_WEATHER_FACES[condition.trim().toLowerCase()] || null;
}

function assistEyesResolveWeather(config, hass) {
  const cfg = assistEyesNormalizeConfig(config);
  if (!cfg.weather_eyes || !cfg.weather_entity) return null;
  const obj = assistEyesStatesOf(hass)[cfg.weather_entity];
  if (!obj) return null;
  const condition = String(obj.state || '').trim().toLowerCase();
  const face = assistEyesWeatherFace(condition);
  if (!face) return null;
  return {
    condition,
    face,
    label: assistEyesTranslate(
      assistEyesResolveLanguage(cfg, hass), 'weather_' + face),
    color: ASSIST_EYES_WEATHER_COLORS[face] || '',
  };
}

// Is a periodic weather peek due to start now?
function assistEyesWeatherPeekDue(config, nowMs, nextPeekMs, peekUntilMs) {
  const cfg = assistEyesNormalizeConfig(config);
  if (!cfg.weather_eyes) return false;
  if (peekUntilMs && nowMs < peekUntilMs) return false;
  return !!nextPeekMs && nowMs >= nextPeekMs;
}

// Auto-sleep idle clock. Weather peeks are just the idle eyes glancing
// at the weather, so a peek must NOT restart the clock (with peeks
// every minute and sleep at five, sleep would never trigger). The
// clock counts from the last busy / alert / music / event / greeting
// moment; event and greeting also wake a sleeping card because their
// mode resets the clock here (and on arrival). Tap resets it directly.
function assistEyesNextIdleSince(idleSinceMs, mode, state, nowMs) {
  if (state === 'idle' && (mode === 'idle' || mode === 'weather' || mode === 'sleep')) {
    return Number.isFinite(idleSinceMs) ? idleSinceMs : nowMs;
  }
  return null;
}

// Auto-sleep: due after `auto_sleep_minutes` of plain idle. idleSinceMs
// is when plain idle began (null = not plain idle right now).
function assistEyesIsSleepDue(config, idleSinceMs, nowMs) {
  const cfg = assistEyesNormalizeConfig(config);
  if (!cfg.auto_sleep || idleSinceMs === null || idleSinceMs === undefined ||
      !Number.isFinite(idleSinceMs) || !Number.isFinite(nowMs)) return false;
  return nowMs - idleSinceMs >= cfg.auto_sleep_minutes * 60000;
}

// Arrival = a known not-home state becoming 'home'. First load (no
// previous state) and unknown/unavailable never greet.
function assistEyesIsArrival(previousState, nextState) {
  if (typeof previousState !== 'string' || typeof nextState !== 'string') return false;
  const prev = previousState.trim().toLowerCase();
  const next = nextState.trim().toLowerCase();
  if (next !== 'home') return false;
  return prev !== '' && prev !== 'home' && prev !== 'unknown' && prev !== 'unavailable';
}

function assistEyesGreetingLabel(config, hass) {
  const cfg = assistEyesNormalizeConfig(config);
  if (cfg.greeting_text) return cfg.greeting_text;
  const lang = assistEyesResolveLanguage(cfg, hass);
  const name = assistEyesFriendlyName(cfg.greeting_entity, hass);
  return name
    ? assistEyesTranslate(lang, 'greeting_name', { name })
    : assistEyesTranslate(lang, 'greeting') + '!';
}

/* ---------------- Event bridge / clock / now playing ---------------- */

// Sanitize one event-bridge payload. Text is only ever put on screen via
// textContent, and the colour/expression are whitelisted here.
function assistEyesParseEventMessage(data) {
  const src = data && typeof data === 'object' ? data : {};
  const raw = typeof src.message === 'string' ? src.message
    : typeof src.text === 'string' ? src.text : '';
  const expression = ASSIST_EYES_EXPRESSIONS.includes(
    String(src.expression || '').trim().toLowerCase()
  )
    ? String(src.expression).trim().toLowerCase()
    : 'normal';
  return {
    message: raw.trim().slice(0, 120),
    expression,
    color: assistEyesIsValidColor(src.color) ? src.color.trim() : '',
  };
}

const ASSIST_EYES_DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ASSIST_EYES_MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function assistEyesFormatClock(nowMs, showDate, locale) {
  const d = new Date(Number.isFinite(nowMs) ? nowMs : Date.now());
  // A chosen language formats the date/time its own way (24h where
  // that is normal, local month/day names). No locale = the original
  // English format, unchanged.
  if (locale && typeof Intl !== 'undefined' && Intl.DateTimeFormat) {
    try {
      const time = new Intl.DateTimeFormat(locale, {
        hour: 'numeric', minute: '2-digit',
      }).format(d);
      if (!showDate) return time;
      const date = new Intl.DateTimeFormat(locale, {
        weekday: 'short', month: 'short', day: 'numeric',
      }).format(d);
      return date + ' · ' + time;
    } catch (e) { /* fall through to the English format */ }
  }
  let h = d.getHours();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  const time = h + ':' + String(d.getMinutes()).padStart(2, '0') + ' ' + ampm;
  if (!showDate) return time;
  return ASSIST_EYES_DAY_NAMES[d.getDay()] + ', ' +
    ASSIST_EYES_MONTH_NAMES[d.getMonth()] + ' ' + d.getDate() + ' · ' + time;
}

function assistEyesNowPlaying(config, hass) {
  const cfg = assistEyesNormalizeConfig(config);
  if (!cfg.show_now_playing || !cfg.media_player_entity) return '';
  const obj = assistEyesStatesOf(hass)[cfg.media_player_entity];
  if (!obj || String(obj.state).toLowerCase() !== 'playing') return '';
  const attrs = obj.attributes && typeof obj.attributes === 'object' ? obj.attributes : {};
  const title = typeof attrs.media_title === 'string' ? attrs.media_title.trim() : '';
  const artist = typeof attrs.media_artist === 'string' ? attrs.media_artist.trim() : '';
  if (!title && !artist) return '';
  return (title && artist ? title + ' — ' + artist : title || artist).slice(0, 160);
}

// Pupil offset toward a pointer position, clamped so pupils stay in eyes.
function assistEyesPointerOffset(rect, clientX, clientY) {
  if (!rect || !rect.width || !rect.height) return { x: 0, y: 0 };
  const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
  const ny = ((clientY - rect.top) / rect.height) * 2 - 1;
  const clamp = (v, max) => Math.max(-max, Math.min(max, v));
  return {
    x: Math.round(clamp(nx, 1) * 14 * 10) / 10,
    y: Math.round(clamp(ny, 1) * 9 * 10) / 10,
  };
}

/* ---------------- Holiday / season themes ---------------- */

// Easter Sunday (Gregorian computus). Returns {month: 1-12, day}.
function assistEyesEasterSunday(year) {
  const y = Math.floor(Number(year));
  const a = y % 19;
  const b = Math.floor(y / 100);
  const c = y % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { month, day };
}

// Day-of-month of the n-th weekday (0=Sun..6=Sat) of a month (1-12).
function assistEyesNthWeekday(year, month, weekday, n) {
  const first = new Date(year, month - 1, 1);
  const offset = (weekday - first.getDay() + 7) % 7;
  return 1 + offset + (n - 1) * 7;
}

// Orthodox Easter Sunday (Julian computus + 13 days, valid 1900-2099).
// Returns a Date at local midnight.
function assistEyesOrthodoxEaster(year) {
  const y = Math.floor(Number(year));
  const a = y % 4;
  const b = y % 7;
  const c = y % 19;
  const d = (19 * c + 15) % 30;
  const e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31);
  const day = ((d + e + 114) % 31) + 1;
  return new Date(y, month - 1, day + 13);
}

// National / celebration days per country: [month, day, eye tint].
// Shown with the generic celebration art (party hat + confetti).
const ASSIST_EYES_NATIONAL_DAYS = {
  US: [[7, 4, '#60a5fa']],            // Independence Day
  GB: [[4, 23, '#f87171'], [11, 5, '#fb923c']], // St George's Day, Bonfire Night
  AU: [[1, 26, '#facc15']],           // Australia Day
  NZ: [[2, 6, '#4ade80']],            // Waitangi Day
  DE: [[10, 3, '#facc15']],           // German Unity Day
  FR: [[7, 14, '#60a5fa']],           // Bastille Day
  ES: [[10, 12, '#f87171']],          // National Day
  IT: [[6, 2, '#4ade80']],            // Republic Day
  NL: [[4, 27, '#fb923c']],           // King's Day
  BE: [[7, 21, '#facc15']],           // National Day
  PL: [[5, 3, '#f87171'], [11, 11, '#f87171']], // Constitution, Independence
  SE: [[6, 6, '#facc15']],            // National Day
  DK: [[6, 5, '#f87171']],            // Constitution Day
  NO: [[5, 17, '#f87171']],           // Constitution Day
  FI: [[12, 6, '#60a5fa']],           // Independence Day
  PT: [[6, 10, '#4ade80']],           // Portugal Day
  BR: [[9, 7, '#4ade80']],            // Independence Day
  MX: [[9, 16, '#4ade80']],           // Independence Day
  JP: [[2, 3, '#f472b6'], [2, 11, '#f87171'], [7, 7, '#c4b5fd']],
  //   Setsubun, National Foundation Day, Tanabata
  IN: [[1, 26, '#fb923c'], [8, 15, '#fb923c']], // Republic, Independence
  ZA: [[4, 27, '#4ade80'], [9, 24, '#facc15']], // Freedom, Heritage
  CZ: [[10, 28, '#60a5fa']],          // Czechoslovak Independence
  UA: [[8, 24, '#facc15']],           // Independence Day
};
const ASSIST_EYES_HALLOWEEN_COUNTRIES = [
  'INTL', 'CA', 'US', 'GB', 'IE', 'AU', 'NZ', 'DE', 'FR', 'ES', 'IT',
  'NL', 'BE', 'PL', 'SE', 'DK', 'NO', 'FI', 'PT', 'BR', 'MX', 'JP',
  'CZ', 'UA',
];
const ASSIST_EYES_PATRICK_COUNTRIES = ['IE', 'GB', 'US', 'CA', 'AU', 'NZ'];
const ASSIST_EYES_CARNIVAL_COUNTRIES = ['DE', 'NL', 'BE', 'BR', 'IT', 'ES', 'PT', 'FR'];
const ASSIST_EYES_EPIPHANY_COUNTRIES = ['ES', 'IT', 'DE', 'PL', 'SE', 'FI', 'CZ'];
const ASSIST_EYES_LUCIA_COUNTRIES = ['SE', 'NO', 'FI', 'DK'];
const ASSIST_EYES_SOUTHERN_COUNTRIES = ['AU', 'NZ', 'ZA', 'BR'];

// Calendar-day ordinal for a local year/month/day. Mapping the local
// date components through Date.UTC gives a plain integer day number, so
// adding/subtracting days (lead days, Easter offsets, season ends) is
// exact calendar arithmetic — raw millisecond math (start - lead *
// 86400000) shifts by an hour across DST changes and dropped the last
// day of windows that crossed one (e.g. carnival = Easter-47 in
// America/St_Johns). Never compare these ordinals to epoch ms.
function assistEyesDayOrdinal(year, month, day) {
  return Date.UTC(year, month - 1, day) / 86400000;
}

// Holiday windows for one year + country. Each entry:
// [theme, startDay, endDay, leadApplies, tint, rank] (day ordinals,
// see assistEyesDayOrdinal) — lower rank wins
// when lead days make windows overlap. Country '' is the pre-country
// worldwide set (existing configs unchanged); 'INTL' is the widely
// celebrated set only. Movable feasts are computed (Easter computus,
// nth-weekday, carnival = Easter-47, midsummer weekday rules).
// Lunar/religious dates that cannot be computed reliably (Diwali,
// Holi, Ramadan/Eid, Lunar New Year, Matariki) are deliberately not
// guessed — see README.
function assistEyesHolidayWindows(year, country) {
  const y = year;
  const at = assistEyesDayOrdinal;
  const legacy = country === '';
  const intl = country === 'INTL';
  const windows = [];
  const add = (theme, start, end, lead, tint, rank) =>
    windows.push([theme, start, end, lead, tint || '', rank]);

  // Widely celebrated core.
  add('christmas', at(y, 12, 24), at(y, 12, 26), true, '', 0);
  add('new_year', at(y, 12, 31), at(y + 1, 1, country === 'JP' ? 3 : 1), true, '', 1);
  add('valentines', at(y, 2, 14), at(y, 2, 14), true, '', 2);
  const easterDay = country === 'UA'
    ? (() => {
        const e = assistEyesOrthodoxEaster(y);
        return at(e.getFullYear(), e.getMonth() + 1, e.getDate());
      })()
    : (() => { const e = assistEyesEasterSunday(y); return at(y, e.month, e.day); })();
  add('easter', easterDay - 2, easterDay + 1, true, '', 4);

  if (legacy || ASSIST_EYES_PATRICK_COUNTRIES.includes(country)) {
    add('st_patricks', at(y, 3, 17), at(y, 3, 17), true, '', 3);
  }
  if (legacy || country === 'CA') {
    add('canada_day', at(y, 7, 1), at(y, 7, 1), true, '', 5);
  }
  if (legacy || ASSIST_EYES_HALLOWEEN_COUNTRIES.includes(country)) {
    add('halloween', at(y, 10, 31), at(y, 10, 31), true, '', 6);
  }
  if (country === 'MX') {
    // Day of the Dead, same art, right after Halloween.
    add('halloween', at(y, 11, 1), at(y, 11, 2), true, '', 6);
  }
  if (legacy || country === 'CA') {
    const ca = assistEyesNthWeekday(y, 10, 1, 2);
    add('thanksgiving', at(y, 10, ca - 2), at(y, 10, ca), true, '', 7);
  }
  if (legacy || country === 'US') {
    const us = assistEyesNthWeekday(y, 11, 4, 4);
    add('thanksgiving', at(y, 11, us), at(y, 11, us + 3), true, '', 7);
  }

  if (!legacy && !intl) {
    (ASSIST_EYES_NATIONAL_DAYS[country] || []).forEach(([m, day, tint]) => {
      add('celebration', at(y, m, day), at(y, m, day), true, tint, 8);
    });
    if (ASSIST_EYES_CARNIVAL_COUNTRIES.includes(country)) {
      // Carnival Monday-Tuesday (Shrove Tuesday = Easter - 47 days).
      add('celebration', easterDay - 48, easterDay - 47, true, '#c4b5fd', 8);
    }
    if (ASSIST_EYES_EPIPHANY_COUNTRIES.includes(country)) {
      // Epiphany / Three Kings: Christmas art, but never beats New Year.
      add('christmas', at(y, 1, 6), at(y, 1, 6), true, '', 9);
    }
    if (country === 'NL') add('christmas', at(y, 12, 5), at(y, 12, 5), true, '', 9);
    if (country === 'BE' || country === 'CZ') {
      add('christmas', at(y, 12, 6), at(y, 12, 6), true, '', 9);
    }
    if (ASSIST_EYES_LUCIA_COUNTRIES.includes(country)) {
      add('christmas', at(y, 12, 13), at(y, 12, 13), true, '', 9);
    }
    if (country === 'SE') {
      // Midsummer Eve: Friday between Jun 19-25.
      let day = 19;
      while (new Date(y, 5, day).getDay() !== 5) day += 1;
      add('summer', at(y, 6, day), at(y, 6, day + 1), true, '', 8);
    }
    if (country === 'FI') {
      // Midsummer Day: Saturday between Jun 20-26.
      let day = 20;
      while (new Date(y, 5, day).getDay() !== 6) day += 1;
      add('summer', at(y, 6, day - 1), at(y, 6, day), true, '', 8);
    }
  }

  // Seasons (no lead days). Southern hemisphere seasons are swapped.
  if (ASSIST_EYES_SOUTHERN_COUNTRIES.includes(country)) {
    add('summer', at(y, 12, 1), at(y + 1, 3, 1) - 1, false, '', 10);
    add('winter', at(y, 6, 21), at(y, 8, 31), false, '', 11);
  } else {
    add('summer', at(y, 6, 21), at(y, 8, 31), false, '', 10);
    add('winter', at(y, 12, 1), at(y + 1, 3, 1) - 1, false, '', 11);
  }
  return windows;
}

// Auto theme for a date. Each holiday has a base window (the holiday
// itself); `leadDays` (0-30, default 7) extends the start earlier, so
// the theme stays on for the whole holiday plus however many lead days
// the user picked. `country` picks the calendar ('' = the original
// worldwide set, so old configs and old callers behave as before).
// Birthday is manual only. Returns {theme, color} — color is a
// per-holiday tint (e.g. King's Day orange) or '' for the theme tint.
// Core lookup by local calendar date parts {year, month, day}.
function assistEyesSeasonalInfoForParts(parts, leadDays, country) {
  if (!parts || !Number.isFinite(parts.year) ||
      !Number.isFinite(parts.month) || !Number.isFinite(parts.day)) {
    return { theme: '', color: '' };
  }
  const lead = Math.round(assistEyesClampNumber(leadDays, 0, 30, 7));
  const code = country === undefined || country === null
    ? ''
    : assistEyesNormalizeCountryCode(country) || (country === '' ? '' : 'INTL');
  const today = assistEyesDayOrdinal(parts.year, parts.month, parts.day);
  let best = null;
  for (const y of [parts.year - 1, parts.year, parts.year + 1]) {
    for (const [theme, start, end, leadApplies, tint, rank] of
      assistEyesHolidayWindows(y, code)) {
      const from = leadApplies ? start - lead : start;
      if (today >= from && today <= end && (!best || rank < best.rank)) {
        best = { theme, color: tint, rank };
      }
    }
  }
  return best ? { theme: best.theme, color: best.color } : { theme: '', color: '' };
}

function assistEyesSeasonalInfoForDate(date, leadDays, country) {
  const d = date instanceof Date ? date : new Date(date);
  if (!Number.isFinite(d.getTime())) return { theme: '', color: '' };
  return assistEyesSeasonalInfoForParts(
    { year: d.getFullYear(), month: d.getMonth() + 1, day: d.getDate() },
    leadDays, country);
}

function assistEyesSeasonalThemeForDate(date, leadDays, country) {
  return assistEyesSeasonalInfoForDate(date, leadDays, country).theme;
}

function assistEyesResolveSeasonalInfo(config, nowMs, hass) {
  const cfg = assistEyesNormalizeConfig(config);
  if (cfg.seasonal_theme === 'off') return { theme: '', color: '' };
  if (cfg.seasonal_theme === 'auto') {
    return assistEyesSeasonalInfoForDate(
      new Date(Number.isFinite(nowMs) ? nowMs : Date.now()),
      cfg.holiday_lead_days,
      assistEyesResolveCountry(cfg, hass)
    );
  }
  // Manual pick: stays until the user changes it.
  return { theme: cfg.seasonal_theme, color: '' };
}

function assistEyesResolveSeasonal(config, nowMs, hass) {
  return assistEyesResolveSeasonalInfo(config, nowMs, hass).theme;
}

/* ---------------- Display resolution ---------------- */

// One place decides what the eyes show. Priority:
//   listening / processing / responding  (voice assistant busy)
//   > alert                              (doorbell, motion, alarm...)
//   > event message                      (automation event bridge)
//   > arrival greeting                   (person just came home)
//   > music                              (only while satellite is idle)
//   > weather peek                       (brief, while idle)
//   > auto-sleep                         (long plain idle)
//   > idle / offline
// The timer ring + countdown and the mute overlay sit on top of any of
// these. Runtime bits the card tracks itself (a live event message,
// greeting, weather peek, sleeping) arrive via `options`.
function assistEyesResolveDisplay(config, hass, options) {
  const cfg = assistEyesNormalizeConfig(config);
  const opts = options && typeof options === 'object' ? options : {};
  const nowMs = Number.isFinite(opts.nowMs) ? opts.nowMs : Date.now();

  let state;
  let entityId;
  if (opts.demoState) {
    state = assistEyesNormalizeState(opts.demoState);
    entityId = cfg.entity || assistEyesFindSatellite(hass);
  } else {
    const resolved = assistEyesResolveState(cfg, hass);
    state = resolved.state;
    entityId = resolved.entityId;
  }

  const busy = ASSIST_EYES_ACTIVE_STATES.includes(state);
  const alert = !busy && assistEyesIsAlertActive(cfg, hass);
  const eventMsg =
    !busy && !alert && cfg.event_bridge && opts.event && opts.event.until > nowMs
      ? opts.event
      : null;
  const greeting =
    !busy && !alert && !eventMsg && cfg.arrival_greeting &&
    opts.greeting && opts.greeting.until > nowMs
      ? opts.greeting
      : null;
  const music =
    !busy && !alert && !eventMsg && !greeting && state === 'idle' &&
    assistEyesIsMusicPlaying(cfg, hass);
  const weatherInfo = assistEyesResolveWeather(cfg, hass);
  const weather =
    !busy && !alert && !eventMsg && !greeting && !music && state === 'idle' &&
    opts.weatherPeek && weatherInfo
      ? weatherInfo
      : null;
  const sleeping =
    !busy && !alert && !eventMsg && !greeting && !music && !weather &&
    state === 'idle' && cfg.auto_sleep && !!opts.sleeping && !cfg.demo;
  const mode = busy ? state
    : alert ? 'alert'
    : eventMsg ? 'event'
    : greeting ? 'greeting'
    : music ? 'music'
    : weather ? 'weather'
    : sleeping ? 'sleep'
    : state;

  const muted = assistEyesIsMuted(cfg, hass);
  const language = assistEyesResolveLanguage(cfg, hass);
  const country = assistEyesResolveCountry(cfg, hass);
  const seasonalInfo = assistEyesResolveSeasonalInfo(cfg, nowMs, hass);
  const seasonal = seasonalInfo.theme;
  const t = (key, vars) => assistEyesTranslate(language, key, vars);

  let label;
  // Event and greeting messages beat even a custom label, or the feature
  // would be invisible. Mute label shows unless something more important
  // is on screen (busy / alert / event / greeting).
  if (eventMsg) label = eventMsg.message || t('event');
  else if (greeting) label = greeting.label || t('greeting');
  else if (cfg.label) label = cfg.label;
  else if (alert) label = assistEyesFriendlyName(cfg.alert_entity, hass) || t('alert');
  else if (weather) label = weather.label;
  else if (muted && cfg.mute_show_label && !busy) label = t('muted');
  else label = t(mode === 'unavailable' ? 'offline' : mode);

  let color;
  if (alert || (eventMsg && eventMsg.expression === 'alert' && !eventMsg.color)) {
    color = ASSIST_EYES_ALERT_COLOR;
  } else if (eventMsg && eventMsg.color) color = eventMsg.color;
  else if (cfg.state_colors) {
    color = ['music', 'event', 'greeting', 'weather', 'sleep'].includes(mode)
      ? cfg.color
      : cfg['color_' + (mode === 'unavailable' ? 'offline' : mode)];
  } else if (mode === 'unavailable') color = ASSIST_EYES_OFFLINE_COLOR;
  else if (greeting) color = '#4ade80';
  else if (weather && weather.color) color = weather.color;
  else if (seasonal && (seasonalInfo.color || ASSIST_EYES_SEASONAL_COLORS[seasonal])) {
    color = seasonalInfo.color || ASSIST_EYES_SEASONAL_COLORS[seasonal];
  } else color = cfg.color;

  const expression = eventMsg ? eventMsg.expression
    : greeting ? 'happy'
    : alert ? 'alert'
    : sleeping ? 'sleepy'
    : state === 'responding' ? 'talking'
    : state === 'unavailable' ? 'sad'
    : 'normal';

  const nowDate = new Date(nowMs);
  const night =
    cfg.night_dim &&
    assistEyesIsNight(nowDate.getHours() * 60 + nowDate.getMinutes(), cfg.night_start, cfg.night_end);

  return {
    state,
    mode,
    entityId,
    label,
    color,
    alert,
    music,
    muted,
    weather,
    sleeping,
    seasonal,
    expression,
    event: eventMsg,
    greeting,
    clock: cfg.show_clock
      ? assistEyesFormatClock(nowMs, cfg.clock_show_date,
          language === 'en' ? '' : ASSIST_EYES_LOCALES[language])
      : '',
    language,
    country,
    nowPlaying: assistEyesNowPlaying(cfg, hass),
    timer: assistEyesResolveTimer(cfg, hass, nowMs),
    roomName: cfg.show_room_name ? assistEyesFriendlyName(entityId, hass) : '',
    night,
    nightOpacity: night ? cfg.night_dim_level / 100 : 1,
  };
}

const AssistEyesLogic = {
  version: ASSIST_EYES_VERSION,
  states: ASSIST_EYES_STATES,
  priority: ASSIST_EYES_PRIORITY,
  activeStates: ASSIST_EYES_ACTIVE_STATES,
  labels: ASSIST_EYES_LABELS,
  presets: ASSIST_EYES_PRESETS,
  builtinPresets: ASSIST_EYES_BUILTIN_PRESETS,
  presetMax: ASSIST_EYES_PRESET_MAX,
  presetNameMax: ASSIST_EYES_PRESET_NAME_MAX,
  presetSettingKeys: ASSIST_EYES_PRESET_SETTING_KEYS,
  presetEntityKeys: ASSIST_EYES_ENTITY_KEYS,
  sanitizePresetName: assistEyesSanitizePresetName,
  normalizePresetSettings: assistEyesNormalizePresetSettings,
  normalizePresets: assistEyesNormalizePresets,
  extractPresetSettings: assistEyesExtractPresetSettings,
  savePreset: assistEyesSavePreset,
  deletePreset: assistEyesDeletePreset,
  applyPreset: assistEyesApplyPreset,
  styles: ASSIST_EYES_STYLES,
  defaults: ASSIST_EYES_DEFAULTS,
  sizes: ASSIST_EYES_SIZES,
  classifyScreen: assistEyesClassifyScreen,
  autoSize: assistEyesAutoSize,
  gridOptions: assistEyesGridOptions,
  cardSizeFor: assistEyesCardSize,
  detectScreen: assistEyesDetectScreen,
  isValidColor: assistEyesIsValidColor,
  clampGlow: assistEyesClampGlow,
  normalizeConfig: assistEyesNormalizeConfig,
  normalizeState: assistEyesNormalizeState,
  pickState: assistEyesPickState,
  findSatellite: assistEyesFindSatellite,
  resolveEntities: assistEyesResolveEntities,
  resolveState: assistEyesResolveState,
  friendlyName: assistEyesFriendlyName,
  labelFor: assistEyesLabelFor,
  isSafeNavigationPath: assistEyesIsSafeNavigationPath,
  normalizeAction: assistEyesNormalizeAction,
  normalizeTapAction: assistEyesNormalizeTapAction,
  isHidden: assistEyesIsHidden,
  parseTime: assistEyesParseTime,
  isNight: assistEyesIsNight,
  parseDurationSeconds: assistEyesParseDurationSeconds,
  parseTimerEntity: assistEyesParseTimerEntity,
  findTimerEntity: assistEyesFindTimerEntity,
  resolveTimer: assistEyesResolveTimer,
  formatDuration: assistEyesFormatDuration,
  isMusicPlaying: assistEyesIsMusicPlaying,
  isAlertActive: assistEyesIsAlertActive,
  seasonalThemes: ASSIST_EYES_SEASONAL_THEMES,
  seasonalColors: ASSIST_EYES_SEASONAL_COLORS,
  languages: ASSIST_EYES_LANGUAGES,
  languageCodes: ASSIST_EYES_LANGUAGE_CODES,
  i18n: ASSIST_EYES_I18N,
  countries: ASSIST_EYES_COUNTRIES,
  countryNames: ASSIST_EYES_COUNTRY_NAMES,
  normalizeLanguageCode: assistEyesNormalizeLanguageCode,
  resolveLanguage: assistEyesResolveLanguage,
  translate: assistEyesTranslate,
  normalizeCountryCode: assistEyesNormalizeCountryCode,
  resolveCountry: assistEyesResolveCountry,
  orthodoxEaster: assistEyesOrthodoxEaster,
  holidayWindows: assistEyesHolidayWindows,
  seasonalInfoForDate: assistEyesSeasonalInfoForDate,
  resolveSeasonalInfo: assistEyesResolveSeasonalInfo,
  expressions: ASSIST_EYES_EXPRESSIONS,
  isMuted: assistEyesIsMuted,
  weatherFace: assistEyesWeatherFace,
  resolveWeather: assistEyesResolveWeather,
  weatherPeekDue: assistEyesWeatherPeekDue,
  isSleepDue: assistEyesIsSleepDue,
  nextIdleSince: assistEyesNextIdleSince,
  isArrival: assistEyesIsArrival,
  greetingLabel: assistEyesGreetingLabel,
  parseEventMessage: assistEyesParseEventMessage,
  formatClock: assistEyesFormatClock,
  nowPlaying: assistEyesNowPlaying,
  pointerOffset: assistEyesPointerOffset,
  easterSunday: assistEyesEasterSunday,
  nthWeekday: assistEyesNthWeekday,
  seasonalThemeForDate: assistEyesSeasonalThemeForDate,
  resolveSeasonal: assistEyesResolveSeasonal,
  resolveDisplay: assistEyesResolveDisplay,
};

if (typeof globalThis !== 'undefined') globalThis.AssistEyesLogic = AssistEyesLogic;
if (typeof module !== 'undefined' && module.exports) module.exports = AssistEyesLogic;

/* ------------------------------------------------------------------ */
/* Card + editor (browser only)                                        */
/* ------------------------------------------------------------------ */

const ASSIST_EYES_HAS_DOM =
  typeof window !== 'undefined' &&
  typeof document !== 'undefined' &&
  typeof customElements !== 'undefined' &&
  typeof HTMLElement !== 'undefined';

if (ASSIST_EYES_HAS_DOM) {
  const CARD_CSS = `
    :host { display: block; height: 100%; }
    ha-card {
      display: block; height: 100%; box-sizing: border-box;
      background: var(--ha-card-background, var(--card-background-color, #ffffff));
      border-radius: var(--ha-card-border-radius, 12px);
      box-shadow: var(--ha-card-box-shadow, none);
      border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--divider-color, rgba(0,0,0,.12)));
      color: var(--primary-text-color, #212121);
      overflow: hidden; cursor: pointer;
      -webkit-tap-highlight-color: transparent;
    }
    ha-card.transparent { background: transparent; border: none; box-shadow: none; }
    ha-card.hidden { display: none; }
    /* Pop-up mode: the card itself becomes the full-screen overlay. It is
       only ever in this state while the satellite is busy (plus the
       auto-hide delay), so it never traps clicks when hidden. */
    ha-card.popup {
      position: fixed; inset: 0; z-index: 9999; height: auto;
      background: rgba(5, 8, 14, .95); border: none; border-radius: 0;
      box-shadow: none; color: #e5e7eb;
    }
    ha-card.popup .label { color: #cbd5e1; font-size: 24px; min-height: 30px; }
    ha-card.popup .timer-text { font-size: 30px; }
    ha-card.popup .room { color: #94a3b8; font-size: 17px; }
    .wrap { display: flex; flex-direction: column; align-items: center; justify-content: center;
            padding: 12px 8px 10px; box-sizing: border-box; height: 100%;
            transition: opacity .6s ease; }
    .stage { --eye-user: #38bdf8; --eye: var(--eye-user); --glow: 12px;
             --blink-duration: 5.4s; width: 100%; max-width: 560px; min-width: 0; }
    .stage[data-state="unavailable"] { --eye: #aeb9c6; }
    svg { display: block; width: 100%; height: auto; }
    .eyes { filter: drop-shadow(0 0 var(--glow) var(--eye)); transition: opacity .4s ease; }
    .stage.dim[data-state="idle"][data-mode="idle"] .eyes { opacity: .6; }
    .eye, .blink, .pupil, .ring, .dot, .eyes, .mouth, .eq-bar, .timer-ring {
      transform-box: fill-box; transform-origin: center;
    }
    .eye-shape, .cat-shape, .robot-core { fill: var(--eye); }
    .robot-ring { fill: none; stroke: var(--eye); stroke-width: 11; }
    .pupil-shape, .cat-slit { fill: rgba(8, 15, 30, .55); }
    .highlight { fill: rgba(255,255,255,.9); }
    .ring { fill: none; stroke: var(--eye); stroke-width: 3; opacity: 0; }
    .dot { fill: var(--eye); opacity: 0;
           filter: drop-shadow(0 0 7px var(--eye)); }
    .mouth { fill: none; stroke: var(--eye); stroke-width: 7; stroke-linecap: round; opacity: 0;
             transition: opacity .25s ease; }
    .lid { fill: none; stroke: var(--eye); stroke-width: 8; stroke-linecap: round; opacity: 0; }
    .zzz { fill: var(--eye); font-size: 34px; font-weight: 700; opacity: 0;
           font-family: inherit; }
    .eq-bar { fill: var(--eye); opacity: 0; transition: opacity .3s ease;
              filter: drop-shadow(0 0 6px var(--eye)); }
    .timer-ring { fill: none; stroke: var(--eye); stroke-width: 7; stroke-linecap: round;
                  opacity: 0; 
                  transition: stroke-dasharray .35s linear, opacity .3s ease;
                  filter: drop-shadow(0 0 8px var(--eye)); }
    .timer-ring.on { opacity: .95; }
    .timer-ring.spin { animation: ae-ring-spin 2.4s linear infinite; }
    .label { margin-top: 2px; font-size: calc(15px * var(--ae-text-scale, 1)); overflow-wrap: anywhere; font-weight: 500; letter-spacing: .02em;
             color: var(--secondary-text-color, #727272); text-align: center; min-height: 20px; }
    .label.off { display: none; }
    .label.alert { color: #ef4444; font-weight: 700; }
    .timer-text { font-size: calc(20px * var(--ae-text-scale, 1)); overflow-wrap: anywhere; font-weight: 700; text-align: center;
                  font-variant-numeric: tabular-nums; min-height: 0; }
    .timer-text:empty { display: none; }
    .room { font-size: calc(13px * var(--ae-text-scale, 1)); overflow-wrap: anywhere; color: var(--secondary-text-color, #727272);
            text-align: center; }
    .room:empty { display: none; }

    /* Eye styles. Round is the v0.1.0 look; the others swap shapes. */
    .robot-part, .cat-part, .sleepy-part { display: none; }
    .stage[data-style="robot"] .round-part { display: none; }
    .stage[data-style="robot"] .robot-part { display: block; }
    .stage[data-style="cat"] .round-part { display: none; }
    .stage[data-style="cat"] .cat-part { display: block; }
    .stage[data-style="sleepy"] .eye { transform: scaleY(.58); }
    .stage[data-style="sleepy"] .sleepy-part { display: block; }
    .stage[data-style="sleepy"][data-state="idle"] .lid,
    .stage[data-style="sleepy"][data-state="unavailable"] .lid { opacity: .95; }
    .stage[data-style="sleepy"][data-state="idle"] .zzz { opacity: .85;
      animation: ae-zzz 3.2s ease-in-out infinite; }

    /* idle: slow blink + look around (look-around can be turned off) */
    .stage[data-state="idle"] .blink { animation: ae-blink var(--blink-duration) ease-in-out infinite; }
    .stage[data-state="idle"] .pupil { animation: ae-wander 9s ease-in-out infinite; }
    .stage.no-look .pupil { animation: none !important; }
    /* listening: wide eyes + pulse rings */
    .stage[data-state="listening"] .eye { transform: scale(1.14); }
    .stage[data-state="listening"] .ring1 { animation: ae-pulse 1.6s ease-out infinite; }
    .stage[data-state="listening"] .ring2 { animation: ae-pulse 1.6s ease-out .55s infinite; }
    /* processing: pupils scan + thinking dots */
    .stage[data-state="processing"] .pupil { animation: ae-scan 1.1s ease-in-out infinite alternate; }
    /* Negative delays: all three dots are mid-cycle from the first frame,
       so no still frame ever shows a single stray dot. */
    .stage[data-state="processing"] .dot { opacity: .5;
      animation: ae-dot 1.2s ease-in-out -1.2s infinite; }
    .stage[data-state="processing"] .dot2 { animation-delay: -1.02s; }
    .stage[data-state="processing"] .dot3 { animation-delay: -.84s; }
    /* responding: bounce + squint + mouth */
    .stage[data-state="responding"] .eyes { animation: ae-bounce .56s ease-in-out infinite; }
    .stage[data-state="responding"] .eye { animation: ae-talk .56s ease-in-out infinite; }
    .stage[data-state="responding"] .mouth { opacity: .9; }
    /* unavailable: closed grey eyes — bold solid lids, readable on dark */
    .stage[data-state="unavailable"] .eye { transform: scaleY(.2); }
    .stage[data-state="unavailable"] .eyes { filter: none; opacity: 1; }
    .stage[data-state="unavailable"] .pupil { opacity: 0; }
    /* music: dance + equalizer bars (satellite idle only, by priority) */
    .stage[data-mode="music"] .eyes { animation: ae-dance .5s ease-in-out infinite alternate; }
    .stage[data-mode="music"] .eq-bar { opacity: .95;
      animation: ae-eq .45s ease-in-out infinite alternate; }
    .stage[data-mode="music"] .eq2 { animation-duration: .38s; animation-delay: -.12s; }
    .stage[data-mode="music"] .eq3 { animation-duration: .52s; animation-delay: -.24s; }
    .stage[data-mode="music"] .eq4 { animation-duration: .41s; animation-delay: -.06s; }
    .stage[data-mode="music"] .eq5 { animation-duration: .48s; animation-delay: -.18s; }
    /* alert: flash red + pulse rings */
    .stage[data-mode="alert"] .eyes { animation: ae-alert .6s ease-in-out infinite; }
    .stage[data-mode="alert"] .ring1 { animation: ae-pulse 1s ease-out infinite; }
    .stage[data-mode="alert"] .ring2 { animation: ae-pulse 1s ease-out .35s infinite; }

    .eye { transition: transform .3s ease; }
    .paused *, .paused { animation-play-state: paused !important; }

    /* Clock + now playing lines under the eyes */
    .clock { font-size: calc(19px * var(--ae-text-scale, 1)); font-weight: 600; text-align: center;
             font-variant-numeric: tabular-nums; }
    .clock:empty { display: none; }
    .now-playing { max-width: 100%; overflow: hidden; white-space: nowrap;
                   font-size: calc(14px * var(--ae-text-scale, 1)); color: var(--secondary-text-color, #727272);
                   text-align: center; }
    .now-playing:empty { display: none; }
    .now-playing .np-inner { display: inline-block; }
    .now-playing.scrolling { text-align: left;
      mask-image: linear-gradient(90deg, transparent, #000 6%, #000 94%, transparent); }
    .now-playing.scrolling .np-inner { padding-left: 100%;
      animation: ae-marquee 14s linear infinite; }
    ha-card.popup .clock { font-size: 30px; }
    ha-card.popup .now-playing { font-size: 19px; color: #cbd5e1; }

    /* Mute overlay: slash across the eyes + badge, any state */
    .mute-part { display: none; }
    .stage[data-muted="true"] .mute-part { display: block; }
    .mute-slash { stroke: #ef4444; stroke-width: 13; stroke-linecap: round;
      filter: drop-shadow(0 0 8px rgba(239,68,68,.8)); }
    .mute-badge { fill: #ef4444; }
    .mute-badge-icon { fill: #fff; }

    /* Weather peek faces (accents around the eyes) */
    .weather-part { display: none; }
    .stage[data-mode="weather"][data-weather="sun"] .weather-sun,
    .stage[data-mode="weather"][data-weather="moon"] .weather-moon,
    .stage[data-mode="weather"][data-weather="cloud"] .weather-cloud,
    .stage[data-mode="weather"][data-weather="fog"] .weather-fog,
    .stage[data-mode="weather"][data-weather="rain"] .weather-rain,
    .stage[data-mode="weather"][data-weather="snow"] .weather-snow,
    .stage[data-mode="weather"][data-weather="storm"] .weather-storm,
    .stage[data-mode="weather"][data-weather="wind"] .weather-wind { display: block; }
    .weather-sun { fill: #fbbf24; stroke: #fbbf24; }
    .weather-sun .rays { stroke-width: 6; stroke-linecap: round; fill: none; }
    .weather-moon { fill: #e5e7eb; }
    .weather-cloud { fill: #cbd5e1; opacity: .92; }
    .weather-fog { stroke: #cbd5e1; stroke-width: 7; stroke-linecap: round; fill: none; }
    .weather-rain { stroke: #60a5fa; stroke-width: 6; stroke-linecap: round; fill: none; }
    .weather-snow { stroke: #e0f2fe; stroke-width: 4; stroke-linecap: round; fill: none; }
    .weather-storm { fill: #c4b5fd; }
    .weather-wind { stroke: #a5f3fc; stroke-width: 6; stroke-linecap: round; fill: none; }

    /* Auto-sleep: droopy lids, slow breathing, Z */
    .stage[data-mode="sleep"] .eye { transform: scaleY(.34); }
    .stage[data-mode="sleep"] .sleepy-part { display: block; }
    .stage[data-mode="sleep"] .lid { opacity: .95; }
    .stage[data-mode="sleep"] .zzz { opacity: .85;
      animation: ae-zzz 3.2s ease-in-out infinite; }
    .stage[data-mode="sleep"] .eyes { animation: ae-breathe 4.5s ease-in-out infinite; }
    .stage[data-mode="sleep"] .pupil { opacity: 0; }

    /* Greeting / event happy + alert expressions */
    .stage[data-mode="greeting"] .eyes,
    .stage[data-expression="happy"] .eyes { animation: ae-bounce .56s ease-in-out infinite; }
    .stage[data-mode="event"][data-expression="alert"] .eyes {
      animation: ae-alert .6s ease-in-out infinite; }
    .stage[data-mode="event"][data-expression="sleepy"] .eye { transform: scaleY(.4); }

    /* Mouth variants. Responding always showed a mouth (v0.1.0);
       show_mouth adds it in the other states. */
    .mouth-talk, .mouth-sad, .mouth-flat { opacity: 0; }
    .stage.mouth-on[data-expression="happy"] .mouth,
    .stage.mouth-on[data-mode="greeting"] .mouth,
    .stage.mouth-on[data-state="idle"] .mouth,
    .stage.mouth-on[data-mode="music"] .mouth,
    .stage.mouth-on[data-mode="weather"] .mouth { opacity: .9; }
    .stage.mouth-on[data-state="responding"] .mouth { opacity: 0; }
    .stage.mouth-on[data-state="responding"] .mouth-talk { opacity: .95; fill: var(--eye);
      stroke: none; animation: ae-talk-mouth .32s ease-in-out infinite alternate; }
    .stage.mouth-on[data-state="unavailable"] .mouth-sad { opacity: .9; }
    .stage.mouth-on[data-mode="alert"] .mouth-flat,
    .stage.mouth-on[data-expression="alert"] .mouth-flat { opacity: .95; }

    /* Expression brows */
    .brow { display: none; fill: none; stroke: var(--eye); stroke-width: 8;
            stroke-linecap: round; }
    .stage.expressions-on[data-expression="happy"] .brow-happy,
    .stage.expressions-on[data-mode="greeting"] .brow-happy,
    .stage.expressions-on[data-expression="alert"] .brow-alert,
    .stage.expressions-on[data-mode="alert"] .brow-alert,
    .stage.expressions-on[data-expression="sad"] .brow-sad,
    .stage.expressions-on[data-state="unavailable"] .brow-sad { display: block; }

    /* Seasonal / holiday accents */
    .season-part { display: none; }
    .stage[data-season="christmas"] .season-christmas,
    .stage[data-season="new_year"] .season-new_year,
    .stage[data-season="valentines"] .season-valentines,
    .stage[data-season="st_patricks"] .season-st_patricks,
    .stage[data-season="easter"] .season-easter,
    .stage[data-season="halloween"] .season-halloween,
    .stage[data-season="canada_day"] .season-canada_day,
    .stage[data-season="thanksgiving"] .season-thanksgiving,
    .stage[data-season="birthday"] .season-birthday,
    .stage[data-season="winter"] .season-winter,
    .stage[data-season="summer"] .season-summer,
    .stage[data-season="celebration"] .season-new_year { display: block; }
    .season-snow-dots { fill: #e0f2fe; }
    .season-heart { fill: #f472b6; }
    .season-confetti { stroke-width: 5; stroke-linecap: round; fill: none; }
    .season-shadow { fill: rgba(2, 6, 17, .28); }
    .season-anim { transform-box: fill-box; transform-origin: center; }
    .season-fall-a { animation: ae-season-fall 5.5s linear infinite; }
    .season-fall-b { animation: ae-season-fall 7s linear -2.4s infinite; }
    .season-fall-c { animation: ae-season-fall 6.2s linear -4.1s infinite; }
    .season-sway { transform-origin: 50% 90%;
      animation: ae-season-sway 3.8s ease-in-out infinite alternate; }
    .season-bob { animation: ae-season-bob 3.2s ease-in-out infinite alternate; }
    .season-twinkle { animation: ae-season-twinkle 1.8s ease-in-out infinite alternate; }
    .season-twinkle-late { animation: ae-season-twinkle 1.8s ease-in-out -.9s infinite alternate; }
    .season-spin-slow { animation: ae-season-rotate 26s linear infinite; }
    .season-flicker { transform-origin: 50% 100%;
      animation: ae-season-flicker .7s ease-in-out infinite alternate; }

    /* Pet it: happy blink + hearts */
    .hearts { display: none; }
    .stage.pet .hearts { display: block; animation: ae-hearts 1.6s ease-out forwards; }
    .stage.pet .blink { animation: ae-pet-blink .5s ease-in-out 2; }
    .heart { fill: #f472b6; }

    /* Follow pointer: pupils track while idle-ish */
    .stage.following[data-state="idle"] .pupil {
      animation: none !important;
      transform: translate(var(--follow-x, 0px), var(--follow-y, 0px));
      transition: transform .12s ease-out;
    }

    @keyframes ae-blink {
      0%, 91%, 100% { transform: scaleY(1); }
      94% { transform: scaleY(.08); }
      97% { transform: scaleY(1); }
    }
    @keyframes ae-wander {
      0%, 18%, 100% { transform: translate(0, 0); }
      28%, 42% { transform: translate(-10px, 2px); }
      55%, 70% { transform: translate(10px, -2px); }
      82%, 92% { transform: translate(0, 6px); }
    }
    @keyframes ae-pulse {
      0% { transform: scale(.62); opacity: .55; }
      100% { transform: scale(1.3); opacity: 0; }
    }
    @keyframes ae-scan {
      from { transform: translateX(-10px); }
      to { transform: translateX(10px); }
    }
    @keyframes ae-dot {
      0%, 100% { transform: translateY(3px) scale(.82); opacity: .5; }
      40% { transform: translateY(-8px) scale(1.18); opacity: 1; }
    }
    @keyframes ae-bounce {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-9px); }
    }
    @keyframes ae-talk {
      0%, 100% { transform: scaleY(.82); }
      50% { transform: scaleY(1.02); }
    }
    @keyframes ae-dance {
      from { transform: translateY(0) rotate(-1.6deg); }
      to { transform: translateY(-8px) rotate(1.6deg); }
    }
    @keyframes ae-eq {
      from { transform: scaleY(.35); }
      to { transform: scaleY(1); }
    }
    @keyframes ae-alert {
      0%, 100% { opacity: 1; transform: scale(1.05); }
      50% { opacity: .45; transform: scale(.97); }
    }
    /* Unknown-total timer ring: the short arc travels around the
       ellipse by animating the dash offset (rotating the ellipse
       itself would wobble its shape). 800 ~= the ring perimeter. */
    @keyframes ae-ring-spin {
      from { stroke-dashoffset: 0; }
      to { stroke-dashoffset: -800; }
    }
    @keyframes ae-zzz {
      0%, 100% { opacity: .35; }
      50% { opacity: .95; }
    }
    @keyframes ae-breathe {
      0%, 100% { transform: translateY(0) scale(1); }
      50% { transform: translateY(4px) scale(.985); }
    }
    @keyframes ae-talk-mouth {
      from { transform: scaleY(.45); }
      to { transform: scaleY(1.15); }
    }
    @keyframes ae-hearts {
      0% { opacity: 0; transform: translateY(10px) scale(.8); }
      25% { opacity: 1; }
      100% { opacity: 0; transform: translateY(-26px) scale(1.1); }
    }
    @keyframes ae-pet-blink {
      0%, 100% { transform: scaleY(1); }
      45% { transform: scaleY(.18); }
    }
    @keyframes ae-marquee {
      from { transform: translateX(0); }
      to { transform: translateX(-100%); }
    }
    @keyframes ae-season-fall {
      0% { transform: translate(0, -16px) rotate(0deg); opacity: 0; }
      14% { opacity: 1; }
      82% { opacity: 1; }
      100% { transform: translate(-10px, 58px) rotate(55deg); opacity: 0; }
    }
    @keyframes ae-season-sway {
      from { transform: rotate(-3deg); }
      to { transform: rotate(3deg); }
    }
    @keyframes ae-season-bob {
      from { transform: translateY(0); }
      to { transform: translateY(-6px); }
    }
    @keyframes ae-season-twinkle {
      from { opacity: .35; transform: scale(.82); }
      to { opacity: 1; transform: scale(1.12); }
    }
    @keyframes ae-season-rotate {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    @keyframes ae-season-flicker {
      from { transform: scaleY(.86) rotate(-2deg); }
      to { transform: scaleY(1.12) rotate(2deg); }
    }
    @media (prefers-reduced-motion: reduce) {
      .stage *, .stage { animation: none !important; transition: none !important; }
      .stage[data-state="processing"] .dot { opacity: .9; }
      .stage[data-mode="music"] .eq-bar { opacity: .9; }
      .stage[data-mode="alert"] .eyes { opacity: 1; }
      .now-playing.scrolling .np-inner { animation: none !important; padding-left: 0; }
      .now-playing.scrolling { text-align: center; mask-image: none; }
    }
  `;

  // Ellipse around both eyes (a circle cannot fit the pair). Perimeter via
  // Ramanujan's approximation; the dash starts at the top of the ellipse.
  const TIMER_RING_RX = 152;
  const TIMER_RING_RY = 100;
  const TIMER_RING_C = Math.PI * (3 * (TIMER_RING_RX + TIMER_RING_RY) -
    Math.sqrt((3 * TIMER_RING_RX + TIMER_RING_RY) * (TIMER_RING_RX + 3 * TIMER_RING_RY)));

  const EYE_SVG = `
    <svg viewBox="0 -34 420 258" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="ae-grad-red" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#f87171"></stop>
          <stop offset=".55" stop-color="#dc2626"></stop>
          <stop offset="1" stop-color="#991b1b"></stop>
        </linearGradient>
        <linearGradient id="ae-grad-green" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#4ade80"></stop>
          <stop offset=".55" stop-color="#16a34a"></stop>
          <stop offset="1" stop-color="#14532d"></stop>
        </linearGradient>
        <linearGradient id="ae-grad-purple" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#c4b5fd"></stop>
          <stop offset=".55" stop-color="#7c3aed"></stop>
          <stop offset="1" stop-color="#4c1d95"></stop>
        </linearGradient>
        <linearGradient id="ae-grad-pink" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fbcfe8"></stop>
          <stop offset=".55" stop-color="#ec4899"></stop>
          <stop offset="1" stop-color="#be185d"></stop>
        </linearGradient>
        <linearGradient id="ae-grad-orange" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fdba74"></stop>
          <stop offset=".55" stop-color="#f97316"></stop>
          <stop offset="1" stop-color="#c2410c"></stop>
        </linearGradient>
        <linearGradient id="ae-grad-gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fde68a"></stop>
          <stop offset=".55" stop-color="#f59e0b"></stop>
          <stop offset="1" stop-color="#b45309"></stop>
        </linearGradient>
        <linearGradient id="ae-grad-blue" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#7dd3fc"></stop>
          <stop offset=".55" stop-color="#0284c7"></stop>
          <stop offset="1" stop-color="#075985"></stop>
        </linearGradient>
        <linearGradient id="ae-grad-dark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#475569"></stop>
          <stop offset=".55" stop-color="#1e293b"></stop>
          <stop offset="1" stop-color="#020617"></stop>
        </linearGradient>
        <radialGradient id="ae-grad-pom" cx=".35" cy=".3" r=".9">
          <stop offset="0" stop-color="#ffffff"></stop>
          <stop offset="1" stop-color="#cbd5e1"></stop>
        </radialGradient>
        <!-- Holiday artwork: Twemoji graphics (c) Twitter, Inc and
             other contributors, licensed CC-BY 4.0
             (https://creativecommons.org/licenses/by/4.0/), via
             https://github.com/jdecked/twemoji - embedded and
             repositioned. -->
        <g id="ae-tw-tree"><path fill="#662113" d="M22.088 32.83c0 1.997-1.619 2.712-3.616 2.712s-3.616-.715-3.616-2.712l.904-8.136c0-1.996.715-1.808 2.712-1.808 1.997 0 2.712-.188 2.712 1.808l.904 8.136z"/><path fill="#5C913B" d="M30.59 27.675c-6.294-5.392-8.843-13.112-12.118-13.112s-5.824 7.721-12.118 13.112c-2.645 2.266-1.385 3.577 2.241 3.314 3.232-.233 6.255-.966 9.877-.966s6.646.733 9.876.966c3.627.263 4.886-1.049 2.242-3.314z"/><path fill="#3E721D" d="M28.546 25.538c-4.837-4.435-7.555-10.787-10.074-10.787-2.517 0-5.236 6.352-10.073 10.787-3.844 3.524 5.037 4.315 10.073 0 5.034 4.316 13.917 3.524 10.074 0z"/><path fill="#5C913B" d="M28.546 21.945c-4.837-4.143-7.555-10.077-10.074-10.077-2.517 0-5.236 5.934-10.073 10.077-3.844 3.292 5.037 4.031 10.073 0 5.034 4.032 13.917 3.292 10.074 0z"/><path fill="#3E721D" d="M26.336 19.003c-3.775-3.235-5.897-7.868-7.864-7.868-1.965 0-4.088 4.632-7.864 7.868-3 2.57 3.932 3.147 7.864 0 3.93 3.146 10.865 2.57 7.864 0z"/><path fill="#5C913B" d="M26.336 16.311c-3.775-3.235-5.897-7.867-7.864-7.867-1.965 0-4.088 4.632-7.864 7.867-3 2.571 3.932 3.147 7.864 0 3.93 3.147 10.865 2.571 7.864 0z"/><path fill="#3E721D" d="M24.818 13.92c-3.047-2.61-4.76-6.349-6.347-6.349-1.586 0-3.299 3.739-6.347 6.349-2.422 2.075 3.174 2.54 6.347 0 3.174 2.54 8.77 2.075 6.347 0z"/><path fill="#5C913B" d="M24.818 11.894c-3.047-2.61-4.76-6.349-6.347-6.349-1.586 0-3.299 3.739-6.347 6.349-2.422 2.075 3.174 2.54 6.347 0 3.174 2.54 8.77 2.075 6.347 0z"/><path fill="#3E721D" d="M23.301 8.911C20.983 6.925 19.68 4.08 18.472 4.08c-1.207 0-2.511 2.845-4.83 4.831-1.843 1.579 2.415 1.933 4.83 0 2.414 1.933 6.673 1.579 4.829 0z"/><path fill="#5C913B" d="M23.301 7.832C20.983 5.845 19.68 3 18.472 3c-1.207 0-2.511 2.845-4.83 4.832-1.843 1.579 2.415 1.933 4.83 0 2.414 1.932 6.673 1.578 4.829 0z"/><circle fill="#FFCC4D" cx="16.5" cy="12.042" r="1.5"/><circle fill="#FFCC4D" cx="20" cy="25" r="2"/><circle fill="#DD2E44" cx="22.5" cy="15.5" r="2.5"/><circle fill="#DD2E44" cx="10" cy="26" r="2"/><circle fill="#A6D388" cx="14" cy="19" r="2"/><circle fill="#A6D388" cx="26" cy="23" r="2"/><path fill="#FFAC33" d="M19.379 1.679c.143.275.512.549.817.609l1.379.269c.305.06.377.29.159.512l-.983 1.004c-.217.222-.365.657-.326.965l.17 1.394c.038.309-.159.448-.438.31L18.9 6.117c-.279-.138-.738-.144-1.02-.013l-1.274.594c-.282.13-.476-.014-.43-.322l.205-1.39c.045-.307-.091-.745-.302-.973l-.959-1.027c-.212-.227-.135-.457.172-.508l1.385-.234c.307-.051.681-.316.832-.588L18.19.427c.151-.272.394-.269.537.006l.652 1.246z"/></g>
        <g id="ae-tw-star"><path fill="#FFAC33" d="M27.287 34.627c-.404 0-.806-.124-1.152-.371L18 28.422l-8.135 5.834c-.693.496-1.623.496-2.312-.008-.689-.499-.979-1.385-.721-2.194l3.034-9.792-8.062-5.681c-.685-.505-.97-1.393-.708-2.203.264-.808 1.016-1.357 1.866-1.363L12.947 13l3.179-9.549c.268-.809 1.023-1.353 1.874-1.353.851 0 1.606.545 1.875 1.353L23 13l10.036.015c.853.006 1.606.556 1.867 1.363.263.81-.022 1.698-.708 2.203l-8.062 5.681 3.034 9.792c.26.809-.033 1.695-.72 2.194-.347.254-.753.379-1.16.379z"/></g>
        <g id="ae-tw-santa"><path fill="#FFDC5D" d="M5 21c0 2.209-1.119 4-2.5 4S0 23.209 0 21s1.119-4 2.5-4S5 18.791 5 21z"/><path fill="#FFDC5D" d="M3 18.562C3 10.037 8.373 3.125 15 3.125s12 6.912 12 15.438C27 27.088 21.627 34 15 34S3 27.088 3 18.562z"/><path fill="#DD2E44" d="M20 0c-.249 0-.478.007-.713.012C19.19.01 19.097 0 19 0 9 0 2 4.582 2 9s6.373 4 13 4c4.442 0 7.648 0 9.966-.086L25 13l6 15h2s.343-3.055 1-7c1-6 .533-21-14-21z"/><path fill="#FFDC5D" d="M30 21c0 2.209-1.119 4-2.5 4S25 23.209 25 21s1.119-4 2.5-4 2.5 1.791 2.5 4z"/><path fill="#662113" d="M10 21c-.552 0-1-.447-1-1v-2c0-.552.448-1 1-1s1 .448 1 1v2c0 .553-.448 1-1 1zm10 0c-.553 0-1-.447-1-1v-2c0-.552.447-1 1-1s1 .448 1 1v2c0 .553-.447 1-1 1z"/><path fill="#B7755E" d="M16 26h-2c-.552 0-1-.447-1-1s.448-1 1-1h2c.552 0 1 .447 1 1s-.448 1-1 1z"/><path fill="#E6E7E8" d="M27 25c0-2-2.293-.707-3 0-1 1-3 3-5 2-2.828-1.414-4-1-4-1s-1.171-.414-4 1c-2 1-4-1-5-2-.707-.707-3-2-3 0s1 2 1 2c-1 2 1 3 1 3 0 3 3 3 3 3 0 3 4 2 4 2 1 1 3 1 3 1s2 0 3-1c0 0 4 1 4-2 0 0 3 0 3-3 0 0 2-1 1-3 0 0 1 0 1-2z"/><path fill="#FFDC5D" d="M15 28c7 0 4 2 0 2s-7-2 0-2z"/><ellipse fill="#D1D3D4" cx="3" cy="14" rx="2" ry="4"/><ellipse fill="#D1D3D4" cx="26" cy="14" rx="2" ry="4"/><circle fill="#F1F2F2" cx="32" cy="29" r="4"/><path fill="#F1F2F2" d="M29 12c0 1.104-.896 2-2 2H2c-1.104 0-2-.896-2-2v-1c0-1.104.896-2 2-2h25c1.104 0 2 .896 2 2v1z"/></g>
        <g id="ae-tw-gift"><path fill="#FDD888" d="M33 31c0 2.2-1.8 4-4 4H7c-2.2 0-4-1.8-4-4V14c0-2.2 1.8-4 4-4h22c2.2 0 4 1.8 4 4v17z"/><path fill="#FDD888" d="M36 11c0 2.2-1.8 4-4 4H4c-2.2 0-4-1.8-4-4s1.8-4 4-4h28c2.2 0 4 1.8 4 4z"/><path fill="#FCAB40" d="M3 15h30v2H3z"/><path fill="#DA2F47" d="M19 3h-2c-1.657 0-3 1.343-3 3v29h8V6c0-1.656-1.343-3-3-3z"/><path fill="#DA2F47" d="M16 7c1.1 0 1.263-.516.361-1.147L9.639 1.147c-.902-.631-2.085-.366-2.631.589L4.992 5.264C4.446 6.219 4.9 7 6 7h10zm4 0c-1.1 0-1.263-.516-.361-1.147l6.723-4.706c.901-.631 2.085-.366 2.631.589l2.016 3.527C31.554 6.219 31.1 7 30 7H20z"/></g>
        <g id="ae-tw-sparkles"><path fill="#FFAC33" d="M34.347 16.893l-8.899-3.294-3.323-10.891c-.128-.42-.517-.708-.956-.708-.439 0-.828.288-.956.708l-3.322 10.891-8.9 3.294c-.393.146-.653.519-.653.938 0 .418.26.793.653.938l8.895 3.293 3.324 11.223c.126.424.516.715.959.715.442 0 .833-.291.959-.716l3.324-11.223 8.896-3.293c.391-.144.652-.518.652-.937 0-.418-.261-.792-.653-.938z"/><path fill="#FFCC4D" d="M14.347 27.894l-2.314-.856-.9-3.3c-.118-.436-.513-.738-.964-.738-.451 0-.846.302-.965.737l-.9 3.3-2.313.856c-.393.145-.653.52-.653.938 0 .418.26.793.653.938l2.301.853.907 3.622c.112.444.511.756.97.756.459 0 .858-.312.97-.757l.907-3.622 2.301-.853c.393-.144.653-.519.653-.937 0-.418-.26-.793-.653-.937zM10.009 6.231l-2.364-.875-.876-2.365c-.145-.393-.519-.653-.938-.653-.418 0-.792.26-.938.653l-.875 2.365-2.365.875c-.393.146-.653.52-.653.938 0 .418.26.793.653.938l2.365.875.875 2.365c.146.393.52.653.938.653.418 0 .792-.26.938-.653l.875-2.365 2.365-.875c.393-.146.653-.52.653-.938 0-.418-.26-.792-.653-.938z"/></g>
        <g id="ae-tw-confetti-ball"><path fill="#292F33" d="M26 9c-3.591 0-6.27-1.648-7.989-4.905C16.385 7.314 13.993 9 11 9c-.552 0-1-.448-1-1s.448-1 1-1c2.729 0 4.765-1.957 6.051-5.816C17.188.775 17.569.5 18 .5s.812.275.949.684C20.271 5.151 22.512 7 26 7c.553 0 1 .448 1 1s-.447 1-1 1z"/><path fill="#FFAC33" d="M14.711 9.654c3.364 3.366.498 5.954-2.868 9.319-3.365 3.365-5.954 6.232-9.319 2.868-3.366-3.366-3.366-8.822 0-12.187 3.366-3.366 8.821-3.366 12.187 0z"/><path fill="#BE1931" d="M15.542 10.972c1.584 1.585.248 5.486-2.983 8.717-3.231 3.231-7.132 4.568-8.717 2.982-1.584-1.584-.248-5.486 2.982-8.717 3.232-3.23 7.134-4.566 8.718-2.982z"/><path fill="#FFAC33" d="M21.289 9.654c-3.363 3.366-.498 5.954 2.868 9.319 3.365 3.365 5.954 6.232 9.319 2.868 3.365-3.366 3.365-8.822 0-12.187-3.365-3.366-8.82-3.366-12.187 0z"/><path fill="#BE1931" d="M20.459 10.972c-1.585 1.585-.249 5.486 2.982 8.717 3.23 3.231 7.133 4.568 8.717 2.982 1.584-1.584.248-5.486-2.983-8.717-3.23-3.23-7.133-4.566-8.716-2.982z"/><path fill="#AA8DD8" d="M22.41 18.221c.199-.16.459-.244.734-.215.867.094 1.598.396 2.109.873.541.505.807 1.183.734 1.862-.129 1.191-1.324 2.285-3.363 2.065-.793-.085-1.146.17-1.158.291-.014.121.277.446 1.07.532.867.094 1.598.396 2.109.873.541.505.809 1.183.734 1.862-.129 1.192-1.324 2.285-3.361 2.066-.578-.062-.883.057-1.012.134-.103.063-.144.124-.148.158-.012.12.275.445 1.07.531.549.06.947.553.887 1.102-.059.549-.551.946-1.102.887-2.037-.219-2.973-1.542-2.844-2.735.129-1.192 1.324-2.285 3.363-2.065.578.063.881-.057 1.01-.134.104-.062.145-.123.148-.157.014-.121-.275-.446-1.07-.532-2.037-.22-2.973-1.542-2.844-2.735.129-1.192 1.324-2.286 3.361-2.064.578.062.883-.058 1.012-.135.103-.062.144-.123.148-.157.012-.121-.277-.446-1.07-.532-.549-.059-.947-.553-.887-1.102.032-.276.171-.512.37-.673z"/><path fill="#77B255" d="M15.266 35.828c-1.973.557-3.334-.322-3.658-1.477-.324-1.154.378-2.615 2.35-3.17.77-.216 1.001-.584.97-.701-.034-.119-.425-.312-1.193-.096-1.972.556-3.333-.324-3.657-1.479-.326-1.155.378-2.614 2.351-3.169.769-.217 1.001-.586.967-.703-.033-.116-.423-.311-1.192-.095-.53.149-1.084-.159-1.233-.69-.148-.533.161-1.084.693-1.234 1.971-.555 3.333.322 3.659 1.479.324 1.154-.379 2.613-2.352 3.17-.77.216-1.001.584-.967.701.032.117.422.312 1.19.096 1.974-.556 3.334.322 3.659 1.479.325 1.153-.378 2.612-2.352 3.169-.768.215-.999.586-.967.701.034.118.423.312 1.192.097.532-.151 1.083.159 1.233.69.149.531-.161 1.084-.693 1.232z"/><circle fill="#5C913B" cx="2.5" cy="27.5" r="1.5"/><circle fill="#9266CC" cx="7" cy="31" r="2"/><circle fill="#9266CC" cx="30" cy="27" r="2"/><circle fill="#5C913B" cx="25.5" cy="31.5" r="1.5"/><circle fill="#5C913B" cx="17.5" cy="19.5" r="1.5"/><circle fill="#FFCC4D" cx="7" cy="23" r="2"/><circle fill="#FFCC4D" cx="27.5" cy="16.5" r="1.5"/><circle fill="#FFCC4D" cx="12.5" cy="14.5" r="1.5"/></g>
        <g id="ae-tw-popper"><path fill="#DD2E44" d="M11.626 7.488c-.112.112-.197.247-.268.395l-.008-.008L.134 33.141l.011.011c-.208.403.14 1.223.853 1.937.713.713 1.533 1.061 1.936.853l.01.01L28.21 24.735l-.008-.009c.147-.07.282-.155.395-.269 1.562-1.562-.971-6.627-5.656-11.313-4.687-4.686-9.752-7.218-11.315-5.656z"/><path fill="#EA596E" d="M13 12L.416 32.506l-.282.635.011.011c-.208.403.14 1.223.853 1.937.232.232.473.408.709.557L17 17l-4-5z"/><path fill="#A0041E" d="M23.012 13.066c4.67 4.672 7.263 9.652 5.789 11.124-1.473 1.474-6.453-1.118-11.126-5.788-4.671-4.672-7.263-9.654-5.79-11.127 1.474-1.473 6.454 1.119 11.127 5.791z"/><path fill="#AA8DD8" d="M18.59 13.609c-.199.161-.459.245-.734.215-.868-.094-1.598-.396-2.109-.873-.541-.505-.808-1.183-.735-1.862.128-1.192 1.324-2.286 3.363-2.066.793.085 1.147-.17 1.159-.292.014-.121-.277-.446-1.07-.532-.868-.094-1.598-.396-2.11-.873-.541-.505-.809-1.183-.735-1.862.13-1.192 1.325-2.286 3.362-2.065.578.062.883-.057 1.012-.134.103-.063.144-.123.148-.158.012-.121-.275-.446-1.07-.532-.549-.06-.947-.552-.886-1.102.059-.549.55-.946 1.101-.886 2.037.219 2.973 1.542 2.844 2.735-.13 1.194-1.325 2.286-3.364 2.067-.578-.063-.88.057-1.01.134-.103.062-.145.123-.149.157-.013.122.276.446 1.071.532 2.037.22 2.973 1.542 2.844 2.735-.129 1.192-1.324 2.286-3.362 2.065-.578-.062-.882.058-1.012.134-.104.064-.144.124-.148.158-.013.121.276.446 1.07.532.548.06.947.553.886 1.102-.028.274-.167.511-.366.671z"/><path fill="#77B255" d="M30.661 22.857c1.973-.557 3.334.323 3.658 1.478.324 1.154-.378 2.615-2.35 3.17-.77.216-1.001.584-.97.701.034.118.425.312 1.193.095 1.972-.555 3.333.325 3.657 1.479.326 1.155-.378 2.614-2.351 3.17-.769.216-1.001.585-.967.702.033.117.423.311 1.192.095.53-.149 1.084.16 1.233.691.148.532-.161 1.084-.693 1.234-1.971.555-3.333-.323-3.659-1.479-.324-1.154.379-2.613 2.353-3.169.77-.217 1.001-.584.967-.702-.032-.117-.422-.312-1.19-.096-1.974.556-3.334-.322-3.659-1.479-.325-1.154.378-2.613 2.351-3.17.768-.215.999-.585.967-.701-.034-.118-.423-.312-1.192-.096-.532.15-1.083-.16-1.233-.691-.149-.53.161-1.082.693-1.232z"/><path fill="#AA8DD8" d="M23.001 20.16c-.294 0-.584-.129-.782-.375-.345-.432-.274-1.061.156-1.406.218-.175 5.418-4.259 12.767-3.208.547.078.927.584.849 1.131-.078.546-.58.93-1.132.848-6.493-.922-11.187 2.754-11.233 2.791-.186.148-.406.219-.625.219z"/><path fill="#77B255" d="M5.754 16c-.095 0-.192-.014-.288-.042-.529-.159-.829-.716-.67-1.245 1.133-3.773 2.16-9.794.898-11.364-.141-.178-.354-.353-.842-.316-.938.072-.849 2.051-.848 2.071.042.551-.372 1.031-.922 1.072-.559.034-1.031-.372-1.072-.923-.103-1.379.326-4.035 2.692-4.214 1.056-.08 1.933.287 2.552 1.057 2.371 2.951-.036 11.506-.542 13.192-.13.433-.528.712-.958.712z"/><circle fill="#5C913B" cx="25.5" cy="9.5" r="1.5"/><circle fill="#9266CC" cx="2" cy="18" r="2"/><circle fill="#5C913B" cx="32.5" cy="19.5" r="1.5"/><circle fill="#5C913B" cx="23.5" cy="31.5" r="1.5"/><circle fill="#FFCC4D" cx="28" cy="4" r="2"/><circle fill="#FFCC4D" cx="32.5" cy="8.5" r="1.5"/><circle fill="#FFCC4D" cx="29.5" cy="12.5" r="1.5"/><circle fill="#FFCC4D" cx="7.5" cy="23.5" r="1.5"/></g>
        <g id="ae-tw-heart"><path fill="#DD2E44" d="M35.885 11.833c0-5.45-4.418-9.868-9.867-9.868-3.308 0-6.227 1.633-8.018 4.129-1.791-2.496-4.71-4.129-8.017-4.129-5.45 0-9.868 4.417-9.868 9.868 0 .772.098 1.52.266 2.241C1.751 22.587 11.216 31.568 18 34.034c6.783-2.466 16.249-11.447 17.617-19.959.17-.721.268-1.469.268-2.242z"/></g>
        <g id="ae-tw-hearts"><path fill="#DD2E44" d="M24.77 19.715c0-3.757-3.045-6.801-6.801-6.801-2.28 0-4.292 1.125-5.526 2.845-1.234-1.72-3.247-2.845-5.526-2.845-3.756 0-6.801 3.044-6.801 6.801 0 .531.067 1.049.183 1.545.945 5.867 7.468 12.059 12.144 13.758 4.675-1.699 11.2-7.891 12.142-13.756.117-.498.185-1.016.185-1.547zM35.885 5.693c0-2.602-2.109-4.711-4.711-4.711-1.579 0-2.973.78-3.828 1.972-.855-1.191-2.249-1.972-3.827-1.972-2.602 0-4.711 2.109-4.711 4.711 0 .369.047.727.127 1.07.654 4.064 5.173 8.353 8.411 9.529 3.238-1.177 7.758-5.465 8.412-9.528.08-.344.127-.702.127-1.071z"/></g>
        <g id="ae-tw-clover"><path fill="#77B255" d="M32.551 18.852c-2.093-1.848-6.686-3.264-10.178-3.84 3.492-.577 8.085-1.993 10.178-3.839 2.014-1.776 2.963-2.948 2.141-4.722-.566-1.219-2.854-1.333-4.166-2.491C29.214 2.802 29.083.783 27.7.285c-2.01-.726-3.336.114-5.347 1.889-2.094 1.847-3.698 5.899-4.353 8.98-.653-3.082-2.258-7.134-4.351-8.981C11.634.397 10.308-.441 8.297.285c-1.383.5-1.512 2.518-2.823 3.675S1.872 5.234 1.308 6.454c-.823 1.774.129 2.943 2.14 4.718 2.094 1.847 6.688 3.263 10.181 3.84-3.493.577-8.087 1.993-10.181 3.84-2.013 1.775-2.963 2.945-2.139 4.721.565 1.219 2.854 1.334 4.166 2.49 1.311 1.158 1.444 3.178 2.827 3.676 2.009.727 3.336-.115 5.348-1.889 1.651-1.457 2.997-4.288 3.814-6.933-.262 4.535.528 10.591 3.852 14.262 1.344 1.483 2.407.551 2.822.187.416-.365 1.605-1.414.186-2.822-3.91-3.883-5.266-7.917-5.628-11.14.827 2.498 2.107 5.077 3.657 6.446 2.012 1.775 3.339 2.615 5.351 1.889 1.382-.5 1.512-2.52 2.822-3.676 1.312-1.158 3.602-1.273 4.166-2.494.822-1.774-.13-2.944-2.141-4.717z"/></g>
        <g id="ae-tw-shamrock"><path fill="#77B255" d="M32.34 19.208c.198-1.475 2.669-2.208 2.669-4.542C35.009 12.333 29.25 8.25 21 16c3.812-5.312 6.542-14.509 2.203-14.509-1.47 0-2.579 1.342-4.328 1.342C16.5 2.833 16.208 0 14 0c-2.583 0-5 6.25 1 15-1.5-1.625-11.083-6.625-13.002-1.269-.628 1.753 1.731 2.781 1.544 4.519-.178 1.654-2.597 2.037-2.597 4.372 0 3.293 8.048 4.834 16.044-1.613-.245 4.524.557 10.515 3.857 14.158 1.344 1.483 2.407.551 2.822.187.416-.365 1.604-1.414.185-2.822-3.834-3.807-5.225-8.174-5.619-11.381 2.043 2.215 12.357 8.742 15.517 2.767.881-1.668-1.643-2.977-1.411-4.71z"/></g>
        <g id="ae-tw-rainbow"><path fill="#8767AC" d="M36 1C16.118 1 1 16.118 1 36h17.042c0-9.917 8.042-17.958 17.958-17.958V1z"/><path fill="#EB2027" d="M0 35.999h3.042c0-18.189 14.734-32.935 32.917-32.957V0C16.095.023 0 16.131 0 35.999z"/><path fill="#F19020" d="M3.083 36h3C6.083 19.468 19.473 6.065 36 6.043v-3C17.817 3.065 3.083 17.811 3.083 36z"/><path fill="#FFCB4C" d="M6.083 36h3C9.083 21.125 21.13 9.065 36 9.043v-3C19.473 6.065 6.083 19.468 6.083 36z"/><path fill="#5C903F" d="M9.083 36h3c0-13.217 10.705-23.935 23.917-23.957v-3C21.13 9.065 9.083 21.125 9.083 36z"/><path fill="#226798" d="M12.083 36h3c0-11.56 9.362-20.934 20.917-20.956v-3.001C22.788 12.065 12.083 22.783 12.083 36z"/></g>
        <g id="ae-tw-egg"><path fill="#F7DECE" d="M23.142 3.403C21.492 1.899 19.712 1 18 1 12.375 1 6 10.611 6 20c0 .975.079 1.899.202 2.791C7.261 30.484 12.623 35 18 35c6 0 12-5.611 12-15 0-6.531-3.086-13.161-6.858-16.597z"/><path fill="#E0AA94" d="M23.142 3.403c2.908 3.519 5.108 9.018 5.108 14.453 0 9.009-5.672 14.393-11.344 14.393-4.541 0-9.075-3.459-10.705-9.459C7.261 30.484 12.623 35 18 35c6 0 12-5.611 12-15 0-6.531-3.086-13.161-6.858-16.597z"/></g>
        <g id="ae-tw-bunny"><path fill="#99AAB5" d="M33.799.005c-.467-.178-7.998 3.971-9.969 9.131-1.166 3.052-1.686 6.058-1.652 8.112C20.709 16.459 19.257 16 18 16s-2.709.458-4.178 1.249c.033-2.055-.486-5.061-1.652-8.112C10.2 3.977 2.668-.173 2.201.005c-.455.174 4.268 16.044 7.025 20.838C6.805 23.405 5 26.661 5 29.828c0 3.234 1.635 5.14 4 5.94 2.531.857 5-.94 9-.94s6.469 1.798 9 .94c2.365-.801 4-2.706 4-5.94 0-3.166-1.805-6.423-4.225-8.984C29.53 16.049 34.255.179 33.799.005z"/><path fill="#F4ABBA" d="M12.692 17.922c-.178-1.54-.68-3.55-1.457-5.584-1.534-4.016-5.686-7.245-6.049-7.107-.319.122 2.627 10.14 4.783 14.863.866-.824 1.786-1.563 2.723-2.172zm13.338 2.172c2.156-4.723 5.102-14.741 4.784-14.862-.363-.139-4.516 3.091-6.05 7.107-.777 2.034-1.279 4.043-1.457 5.583.937.609 1.857 1.348 2.723 2.172z"/><path fill="#CCD6DD" d="M25 30c0 2.762-3.06 5-6.834 5-3.773 0-6.833-2.238-6.833-5s3.06-5 6.833-5C21.94 25 25 27.238 25 30z"/><path fill="#FFF" d="M21 30.578c0 2.762-.238 3-3 3-2.761 0-3-.238-3-3 0-1 6-1 6 0z"/><circle fill="#292F33" cx="12.5" cy="24.328" r="1.5"/><circle fill="#292F33" cx="23.5" cy="24.328" r="1.5"/><path fill="#F4ABBA" d="M21 25.828c0 1.657-2 3-3 3s-3-1.343-3-3 6-1.657 6 0z"/></g>
        <g id="ae-tw-tulip"><path fill="#77B255" d="M34.751 22c-3.382 0-11.9 3.549-15.751 7.158V17c0-.553-.447-1-1-1-.552 0-1 .447-1 1v12.341C13.247 25.669 4.491 22 1.052 22 .123 22 11.913 35.992 17 34.599V35c0 .553.448 1 1 1 .553 0 1-.447 1-1v-.356C24.188 35.638 35.668 22 34.751 22z"/><path fill="#EA596E" d="M25 13.417C25 19.768 23.293 23 18 23s-7-3.232-7-9.583S16 0 18 0s7 7.066 7 13.417z"/><path fill="#F4ABBA" d="M22.795 2c-.48 0-4.106 14.271-4.803 19.279C17.246 16.271 13.481 2 13 2c-1 0-6 9-6 13s5.707 8 11 8 10.795-4 10.795-8-5-13-6-13z"/></g>
        <g id="ae-tw-pumpkin"><path fill="#F4900C" d="M32.664 8.519C29.364 5.134 23.42 4.75 18 4.75S6.636 5.134 3.336 8.519C.582 11.344 0 15.751 0 19.791c0 5.263 1.982 11.311 6.357 14.244C9.364 36.051 13.95 35.871 18 35.871s8.636.18 11.643-1.836C34.018 31.101 36 25.054 36 19.791c0-4.04-.582-8.447-3.336-11.272z"/><path fill="#3F7123" d="M20.783 5.444c.069.42-.222.764-.647.764h-4.451c-.426 0-.717-.344-.647-.764l.745-4.472c.07-.421.476-.764.902-.764h2.451c.426 0 .832.344.901.764l.746 4.472z"/><path fill="#642116" d="M20.654 21.159l-1.598-2.596c-.291-.542-.673-.813-1.057-.817-.383.004-.766.275-1.057.817l-1.598 2.596c-.587 1.093.873 1.716 2.654 1.716s3.243-.624 2.656-1.716zm9.508 3.192c-.045-.075-.126-.121-.214-.121h-.841c-.068 0-.134.028-.181.077l-2.231 2.334-2.698-2.169c-.051-.041-.117-.058-.185-.053-.066.007-.127.041-.168.094l-2.408 3.062-3.054-3.266c-.013-.014-.033-.017-.048-.028-.015-.01-.025-.027-.043-.034-.006-.002-.013 0-.019-.002-.024-.007-.047-.005-.072-.005-.025 0-.048-.002-.072.006-.006.002-.013-.001-.02.002-.018.007-.027.024-.043.034-.016.01-.035.013-.048.027l-3.053 3.266-2.409-3.062c-.041-.053-.102-.087-.168-.094-.066-.006-.133.012-.185.053l-2.698 2.169-2.23-2.334c-.047-.049-.112-.077-.181-.077h-.841c-.087 0-.169.046-.214.121-.045.075-.048.168-.007.245l2.754 5.219c.034.064.093.11.164.127s.145.002.203-.04l2.034-1.458 3.004 3.633c.043.053.106.085.174.09l.019.001c.062 0 .121-.022.167-.063L18 28.836l3.65 3.268c.046.041.105.063.167.063l.019-.001c.068-.005.131-.037.174-.09l3.005-3.633 2.034 1.458c.06.043.133.06.203.04.07-.017.13-.062.163-.126l2.755-5.219c.04-.077.038-.17-.008-.245zm-2.186-8.93c.129 2.127-.784 3.806-3.205 3.953-2.42.146-3.529-1.411-3.658-3.537s1.232-5.12 3.127-5.234c1.896-.116 3.608 2.691 3.736 4.818zm-19.952 0c-.129 2.127.784 3.806 3.205 3.953 2.42.146 3.529-1.411 3.658-3.537s-1.232-5.12-3.127-5.234-3.608 2.691-3.736 4.818z"/></g>
        <g id="ae-tw-ghost"><path fill="#E1E8ED" d="M36 11c0-1.104-.896-2-2-2s-2 .896-2 2c0 0-.011 3.285-3 3.894V12c0-6.075-4.925-11-11-11S7 5.925 7 12v3.237C1.778 16.806 0 23.231 0 27c0 1.104.896 2 2 2s2-.896 2-2c0 0 .002-3.54 3.336-3.958C7.838 27.883 8.954 33 11 33h1c4 0 3 2 7 2s3-2 6-2 2.395 2 6 2c1.657 0 3-1.343 3-3 0-.675-2.274-4.994-3.755-9.268C35.981 21.348 36 14.58 36 11z"/><circle fill="#292F33" cx="13" cy="12" r="2"/><circle fill="#292F33" cx="23" cy="12" r="4"/><circle fill="#9AAAB4" cx="23" cy="13" r="2"/><path fill="#292F33" d="M22.192 19.491c2.65 1.987 3.591 5.211 2.1 7.199-1.491 1.988-4.849 1.988-7.5 0-2.65-1.987-3.591-5.211-2.1-7.199 1.492-1.989 4.849-1.988 7.5 0z"/></g>
        <g id="ae-tw-bat"><path fill="#66757F" d="M23 21c0 6.352-3 10-5 10s-5-3.648-5-10 2.239-7 5-7c2.762 0 5 .648 5 7z"/><circle fill="#66757F" cx="18" cy="11" r="4"/><path fill="#66757F" d="M14 11c-2-5 1-7 1-7s2 1 2 4-3 3-3 3z"/><path fill="#546066" d="M14.668 9.904c-.776-2.457-.119-3.896.403-4.58C15.486 5.773 16 6.608 16 8c0 1.268-.739 1.734-1.332 1.904z"/><path fill="#66757F" d="M22 11c2-5-1-7-1-7s-2 1-2 4 3 3 3 3zm-5.984 3c-1.62 1.157-10 2-9-5 .142-.99-1-1-2 0-3 3-6 7.834-4 20 3-5 6-4 7 1 3-4 6-2 8 0 3-3 0-16 0-16zm3.937 0c1.62 1.157 10 2 9-5-.142-.99 1-1 2 0 3 3 6 7.834 4 20-3-5-6-4-7 1-3-4-6-2-8 0-3-3 0-16 0-16z"/><circle fill="#292F33" cx="16" cy="11" r="1"/><circle fill="#292F33" cx="20" cy="11" r="1"/><path fill="#546066" d="M21.332 9.904c.775-2.457.118-3.896-.403-4.58C20.514 5.773 20 6.608 20 8c0 1.268.739 1.734 1.332 1.904z"/><path fill="#99AAB5" d="M7.996 26.91c.892-2.691.573-5.988-.996-9.91-1.487-3.719-1.315-6.329-1.129-7.423-.049.041-.096.078-.148.13C3.017 12.414.477 16.531 1.66 26.436c1.276-1.379 2.412-1.723 3.228-1.723 1.265 0 2.333.783 3.108 2.197z"/><path fill="#99AAB5" d="M6.832 13.25c-.019-.03-.041-.058-.06-.087C7 16 8.4 17.001 9 20c.588 2.94.476 5.519.088 7.564.839-.571 1.726-.874 2.656-.874 1.264 0 2.548.538 3.895 1.627C14 19 9 17 6.832 13.25zm21.172 13.66c-.893-2.691-.572-5.988.996-9.91 1.487-3.719 1.315-6.329 1.129-7.423.049.041.097.078.148.13 2.706 2.707 5.246 6.824 4.063 16.729-1.275-1.379-2.412-1.723-3.227-1.723-1.266 0-2.334.783-3.109 2.197z"/><path fill="#99AAB5" d="M29.168 13.25l.061-.087C29 16 27.6 17.001 27 20c-.588 2.94-.477 5.519-.088 7.564-.84-.571-1.726-.874-2.656-.874-1.264 0-2.548.538-3.895 1.627C22 19 27 17 29.168 13.25zm-10.48-.144c-.378.378-.998.378-1.375 0l-.57-.571c-.378-.378-.25-.688.285-.688h1.945c.535 0 .664.309.285.688l-.57.571z"/></g>
        <g id="ae-tw-moon"><path fill="#FFD983" d="M30.312.776C32 19 20 32 .776 30.312c8.199 7.717 21.091 7.588 29.107-.429C37.9 21.867 38.03 8.975 30.312.776z"/><path d="M30.705 15.915c-.453.454-.453 1.189 0 1.644.454.453 1.189.453 1.643 0 .454-.455.455-1.19 0-1.644-.453-.454-1.189-.454-1.643 0zm-16.022 14.38c-.682.681-.682 1.783 0 2.465.68.682 1.784.682 2.464 0 .681-.682.681-1.784 0-2.465-.68-.682-1.784-.682-2.464 0zm13.968-2.147c-1.135 1.135-2.974 1.135-4.108 0-1.135-1.135-1.135-2.975 0-4.107 1.135-1.136 2.974-1.136 4.108 0 1.135 1.133 1.135 2.973 0 4.107z" fill="#FFCC4D"/></g>
        <g id="ae-tw-maple"><path fill="#DD2E44" d="M36 20.917c0-.688-2.895-.5-3.125-1s3.208-4.584 2.708-5.5-5.086 1.167-5.375.708c-.288-.458.292-3.5-.208-3.875s-5.25 4.916-5.917 4.292c-.666-.625 1.542-10.5 1.086-10.698-.456-.198-3.419 1.365-3.793 1.282C21.002 6.042 18.682 0 18 0s-3.002 6.042-3.376 6.125c-.374.083-3.337-1.48-3.793-1.282-.456.198 1.752 10.073 1.085 10.698C11.25 16.166 6.5 10.875 6 11.25s.08 3.417-.208 3.875c-.289.458-4.875-1.625-5.375-.708s2.939 5 2.708 5.5-3.125.312-3.125 1 8.438 5.235 9 5.771c.562.535-2.914 2.802-2.417 3.229.576.496 3.839-.83 10.417-.957V35c0 .553.448 1 1 1 .553 0 1-.447 1-1v-6.04c6.577.127 9.841 1.453 10.417.957.496-.428-2.979-2.694-2.417-3.229.562-.536 9-5.084 9-5.771z"/></g>
        <g id="ae-tw-turkey"><path fill="#FFAC33" d="M22.88 33.097c-.098-.18-.25-.302-.418-.391C20.865 31 22 28.999 22 28.999c0-.553 1-2 0-2l-1 1c-1 1-1 4-1 4h-2c-.553 0-1 .447-1 1 0 .553.447 1 1 1h1.107l-.222.12c-.486.263-.667.869-.404 1.356.263.486.869.667 1.356.404l2.639-1.427c.486-.263.667-.869.404-1.355zm-7 0c-.097-.18-.25-.302-.417-.391C13.866 31 15 28.999 15 28.999c0-.553 1-2 0-2l-1 1c-1 1-1 4-1 4h-2c-.553 0-1 .447-1 1 0 .553.447 1 1 1h1.108l-.222.12c-.486.263-.667.869-.404 1.356.263.486.869.667 1.356.404l2.639-1.427c.485-.263.666-.869.403-1.355z"/><path fill="#BE1931" d="M5.134 7c2 5-3 5-2 7s5-2 3-7-1 0-1 0z"/><path fill="#FFAC33" d="M7 6c0 1.104 1.933 2 0 2S0 7 0 6s1.067-3 3-3 4 1.896 4 3z"/><path fill="#C1694F" d="M6 21C6 15 9.209 8 7 8 3 8 3 6.209 3 4s1.791-4 4-4c7 0 6 9 4 13-1.674 3.348-2.022 8-5 8z"/><path fill="#31373D" d="M36 17c0 7.959-5 11.3-10 11.249C23.966 30.045 21.073 31 18 31c-6.627 0-12-4.836-12-10.8 0-5.965 5.373-10.8 12-10.8 3-2.7 7-6.5 10-7.4 6 3.6 8 7.8 8 15z"/><circle fill="#292F33" cx="6" cy="3" r="1"/><path fill="#66757F" d="M17.984 9.4c-1.626.002-3.174.297-4.585.829 3.914-.229 6.351-.042 9.602 1.552-.923-1.515-3.392-2.381-5.017-2.381zm17.942 5.435c-.086-1.278-.254-2.456-.52-3.545-6.25 1.272-3.404 3.545.52 3.545zm-1.985-7.223c-.676-1.154-1.541-2.205-2.623-3.186-7.162 3.574-3.006 4.73 2.623 3.186zm1.212 14.473c-3.402-1.085-4.247.821-2.215 3.415-2.5-2.344-4.031-1.062-3.344 2-1.469-2.188-2.969-.208-3.594.749 3.761.038 7.52-1.844 9.153-6.164zM31.315 4.424C30.378 3.574 29.286 2.771 28 2c-7 3.688-2 4.406 3.315 2.424zm3.838 17.66C35.691 20.66 36 18.973 36 17c0-.755-.027-1.471-.074-2.163-4.61.382-3.801 2.882.006 3.351-3.557.062-4.181 2.25-.779 3.896zm-1.21-14.469c-6.427 2.385-3.693 4.291 1.462 3.673-.328-1.344-.808-2.557-1.462-3.673z"/></g>
        <g id="ae-tw-leaves"><path fill="#D99E82" d="M14 20c0 4.418-2 12.562-13.062 13C3.562 29.125 0 24.418 0 20c0-4.418 2.582-8 7-8s7 3.582 7 8z"/><path fill="#C1694F" d="M7.997 21.582c0-.028.003-.053.003-.082V18h.542c2.93 0 5.449 2.5 5.449 2.5 0-.553-2.157-4.5-5.741-4.5H8V9c0-.552-.448-1-1-1s-1 .448-1 1v7h-.541C1.876 16 .015 19.947.015 20.5c0 0 2.223-2.5 5.152-2.5H6v2.042c0 .393-.02.749-.032 1.12l-.431-.009C1.954 21.083 1.011 24.52 1 25.072c0 0 1.277-1.983 4.206-1.925l.634.013c-.105 1.051-.26 1.993-.453 2.837-1.737.379-3.27 1.81-3.36 2.197 0 0 1.87-.487 2.864-.423C3.401 32.095.938 33 .938 33c.371 0 3.43-.973 5.398-4.45l.379.179c.82.489 1.745 2.217 1.745 2.217.186-.396.138-2.914-1.294-4.241.321-.905.565-1.931.702-3.094 2.711.79 4.223 3.659 4.223 3.659.128-.53-.741-4.749-4.094-5.688z"/><path fill="#D99E82" d="M15.675 17.283c0 6.339 2.87 18.027 18.745 18.655-3.767-5.56 1.346-12.315 1.346-18.655 0-6.341-3.706-11.48-10.045-11.48-6.341-.001-10.046 5.139-10.046 11.48z"/><path fill="#C1694F" d="M28.296 21.8c4.201-.084 6.034 2.762 6.034 2.762-.017-.793-1.367-5.725-6.511-5.624l-.792.016c-.016-.523-.027-1.058-.027-1.611V15h1.349c4.205 0 7.394 3.023 7.394 3.023 0-.793-2.668-6.023-7.811-6.023H27V1.498c0-.792-.708-1.435-1.5-1.435-.793 0-1.5.643-1.5 1.435V12h-.073c-5.144 0-8.238 5.229-8.238 6.023 0 0 3.616-3.023 7.821-3.023H24v4.435c0 .072.004.14.005.211-4.573 1.502-5.77 7.325-5.589 8.068 0 0 2.062-3.917 5.771-5.163.209 1.724.586 3.239 1.077 4.566-1.843 1.948-1.896 5.322-1.638 5.872 0 0 1.324-2.479 2.503-3.181l.323-.152c2.846 4.915 7.217 6.281 7.746 6.281 0 0-3.507-1.288-5.625-7.495 1.37-.165 4.282.598 4.282.598-.131-.567-2.44-2.723-5.012-3.2-.268-1.197-.484-2.533-.632-4.02l1.085-.02z"/></g>
        <g id="ae-tw-cake"><ellipse fill="#8899A6" cx="18" cy="26" rx="18" ry="10"/><ellipse fill="#CCD6DD" cx="18" cy="24.25" rx="18" ry="10"/><path fill="#DD2E44" d="M32.675 23.685c0 4.26-6.57 7.712-14.675 7.712S3.325 27.945 3.325 23.685c0-4.258 6.57-7.711 14.675-7.711 8.104 0 14.675 3.453 14.675 7.711z"/><path fill="#F4ABBA" d="M32.233 22.543c0 9.854-28.466 9.854-28.466 0v-8.759h28.466v8.759z"/><path fill="#DD2E44" d="M17.984 18.166c-8.984 0-14.218-4.132-14.218-4.132s-.016.924-.016 1.685c0 0 .032 4.898 2.572 4.898 2.459 0 2.28 2.348 3.834 2.591 1.541.241 1.712-.938 3.625-.938s2.25 2.106 4.203 2.106c2.289 0 2.477-2.106 4.389-2.106s2.132 1.224 3.386.885c1.507-.408.814-2.537 3.887-2.537 2.54 0 2.603-4.648 2.603-4.648 0-.76-.017-1.935-.017-1.935s-5.263 4.131-14.248 4.131z"/><path fill="#EA596E" d="M32.675 12.737c0 4.259-6.57 7.712-14.675 7.712S3.325 16.996 3.325 12.737 9.895 5.025 18 5.025c8.104 0 14.675 3.453 14.675 7.712z"/><path fill="#FFF8E8" d="M25.664 13.784c-.605 0-1.095-.49-1.095-1.095V5.025c0-.605.49-1.095 1.095-1.095s1.095.49 1.095 1.095v7.664c0 .605-.49 1.095-1.095 1.095z"/><path fill="#FAAA35" d="M25.664 6.667c-1.162 0-2.076-.532-2.445-1.423-.32-.773-.479-2.45 2.058-4.986.214-.214.56-.214.774 0 2.537 2.537 2.378 4.213 2.058 4.986-.369.891-1.283 1.423-2.445 1.423z"/><path fill="#FFF8E8" d="M18 17.068c-.605 0-1.095-.49-1.095-1.095V8.31c0-.605.49-1.095 1.095-1.095s1.095.49 1.095 1.095v7.664c0 .604-.49 1.094-1.095 1.094z"/><path fill="#FAAA35" d="M18 9.952c-1.162 0-2.076-.532-2.445-1.423-.321-.773-.479-2.45 2.058-4.986.214-.214.56-.214.774 0 2.537 2.537 2.378 4.213 2.058 4.986-.369.891-1.283 1.423-2.445 1.423z"/><path fill="#FFF8E8" d="M10.336 13.784c-.605 0-1.095-.49-1.095-1.095V5.025c0-.605.49-1.095 1.095-1.095s1.095.49 1.095 1.095v7.664c0 .605-.49 1.095-1.095 1.095z"/><path fill="#FAAA35" d="M10.336 6.667c-1.162 0-2.076-.532-2.445-1.423-.321-.773-.479-2.45 2.058-4.986.214-.214.56-.214.774 0 2.537 2.537 2.378 4.213 2.058 4.986-.369.891-1.283 1.423-2.445 1.423z"/></g>
        <g id="ae-tw-balloon"><path fill="#FCAB40" d="M27.999 36c-.448 0-.855-.303-.969-.758-.036-.136-.926-3.436-4.273-4.272C18.054 29.794 18 23.277 18 23c0-.552.447-.998.998-.999.554.034 1 .445 1.002.997 0 .053.054 5.234 3.242 6.032 4.53 1.132 5.682 5.54 5.727 5.728.135.535-.191 1.078-.727 1.212-.081.02-.163.03-.243.03z"/><path fill="#BB1A34" d="M18 25c-1.1 0-1.598-.805-1.105-1.789l1.211-2.422c.492-.984 1.297-.984 1.789 0l1.211 2.422C21.598 24.195 21.1 25 20 25h-2z"/><path fill="#BB1A34" d="M28 9c0 6-7 12-9 12s-9-6-9-12c0-5.799 4.582-9 9-9s9 3.201 9 9z"/><path fill="#FCAB40" d="M20 22h-2c-.552 0-1-.447-1-1s.448-1 1-1h2c.553 0 1 .447 1 1s-.447 1-1 1z"/></g>
        <g id="ae-tw-snowman"><circle fill="#E1E8ED" cx="18" cy="26" r="10"/><path fill="#E1E8ED" d="M12 11c0-3.314 2.686-6 6-6 3.313 0 6 2.686 6 6s-2.687 6-6 6c-3.314 0-6-2.686-6-6z"/><path fill="#414042" d="M23 6c0 1.104-.896 2-2 2h-6c-1.104 0-2-.896-2-2V2c0-1.104.896-2 2-2h6c1.104 0 2 .896 2 2v4z"/><path fill="#231F20" d="M25 7c0 .552-.447 1-1 1H12c-.552 0-1-.448-1-1s.448-1 1-1h12c.553 0 1 .448 1 1z"/><path fill="#DD2E44" d="M22.5 15h-9c-.829 0-1.5.671-1.5 1.5 0 .652.419 1.202 1 1.408V25c0 .553.448 1 1 1h1c.552 0 1-.447 1-1v-7h6.5c.828 0 1.5-.671 1.5-1.5s-.672-1.5-1.5-1.5z"/><path fill="#414042" d="M19 24c0 .553-.447 1-1 1-.552 0-1-.447-1-1 0-.553.448-1 1-1 .553 0 1 .447 1 1zm0 5c0 .553-.447 1-1 1-.552 0-1-.447-1-1 0-.553.448-1 1-1 .553 0 1 .447 1 1z"/><path fill="#F4900C" d="M19 12c0 .553-.447 1-1 1-.552 0-1-.447-1-1 0-.553.448-1 1-1 .553 0 1 .447 1 1z"/><path fill="#414042" d="M16 10c0 .553-.448 1-1 1s-1-.447-1-1c0-.553.448-1 1-1s1 .447 1 1zm6 0c0 .553-.447 1-1 1-.553 0-1-.447-1-1 0-.553.447-1 1-1 .553 0 1 .447 1 1z"/><path fill="#FFAC33" d="M10.394 20.081l-3.452-1.479-.547-2.866c-.104-.542-.624-.897-1.17-.795-.542.104-.898.627-.795 1.17l.294 1.54-1.33-.57c-.508-.219-1.096.018-1.313.525-.218.508.018 1.096.525 1.313l.743.318-1.056 1.056c-.391.391-.391 1.023 0 1.414.195.195.451.293.707.293s.512-.098.707-.293l1.621-1.621 4.278 1.833c.128.056.262.081.394.081.388 0 .757-.227.919-.606.218-.508-.018-1.095-.525-1.313zm22.922-3.03l-1.465-.488.855-.855c.391-.391.391-1.023 0-1.414s-1.023-.391-1.414 0l-.751.751-.572-2.287c-.134-.535-.678-.865-1.212-.727-.536.134-.862.677-.727 1.213l.862 3.45-3.6 3.6c-.391.391-.391 1.023 0 1.414.196.194.452.292.708.292s.512-.098.707-.293l3.563-3.563 2.413.805c.106.035.213.051.317.051.419 0 .809-.265.948-.684.175-.524-.108-1.09-.632-1.265z"/><path d="M10.08 2.113c-.153-.229-.463-.292-.693-.138l-.887.591V1.5c0-.276-.224-.5-.5-.5s-.5.224-.5.5v1.066l-.887-.591c-.231-.154-.54-.091-.693.138-.153.229-.091.54.139.693l1.04.694-1.04.693c-.23.154-.292.464-.139.694.096.145.255.223.417.223.095 0 .191-.027.277-.084l.886-.592V5.5c0 .276.224.5.5.5s.5-.224.5-.5V4.434l.887.591c.085.057.182.084.277.084.162 0 .32-.078.417-.223.153-.229.091-.54-.139-.693L8.901 3.5l1.04-.693c.23-.154.292-.464.139-.694zm-4 7c-.153-.229-.463-.292-.693-.138l-.887.591V8.5c0-.276-.224-.5-.5-.5s-.5.224-.5.5v1.066l-.887-.591c-.231-.154-.54-.091-.693.138-.153.229-.091.54.139.693l1.04.693-1.04.693c-.23.153-.292.464-.139.693.096.145.255.223.417.223.095 0 .191-.027.277-.084l.886-.59V12.5c0 .276.224.5.5.5s.5-.224.5-.5v-1.066l.887.591c.085.057.182.084.277.084.162 0 .32-.078.417-.223.153-.229.091-.54-.139-.693L4.901 10.5l1.04-.693c.23-.154.292-.464.139-.694zm0 17c-.153-.229-.463-.292-.693-.139l-.887.592V25.5c0-.276-.224-.5-.5-.5s-.5.224-.5.5v1.066l-.887-.591c-.231-.153-.541-.091-.693.139-.153.229-.091.54.139.693l1.04.693-1.04.693c-.23.153-.292.464-.139.693.096.145.255.223.417.223.095 0 .191-.027.277-.084l.886-.591V29.5c0 .276.224.5.5.5s.5-.224.5-.5v-1.066l.887.591c.085.057.182.084.277.084.162 0 .32-.078.417-.223.153-.229.091-.54-.139-.693L4.901 27.5l1.04-.693c.23-.154.292-.464.139-.694zM33.901 9.5l1.04-.693c.23-.153.292-.464.139-.693s-.463-.292-.693-.139l-.887.591V7.5c0-.276-.224-.5-.5-.5s-.5.224-.5.5v1.066l-.887-.591c-.231-.153-.541-.091-.693.139-.153.229-.091.54.139.693l1.04.693-1.04.693c-.23.153-.292.464-.139.693.096.145.255.223.417.223.095 0 .191-.027.277-.084l.887-.591V11.5c0 .276.224.5.5.5s.5-.224.5-.5v-1.066l.887.591c.085.057.182.084.277.084.162 0 .32-.078.417-.223.153-.229.091-.54-.139-.693L33.901 9.5zm.179 13.613c-.153-.229-.463-.292-.693-.139l-.887.592V22.5c0-.276-.224-.5-.5-.5s-.5.224-.5.5v1.066l-.887-.591c-.231-.153-.541-.091-.693.139-.153.229-.091.54.139.693l1.04.693-1.04.693c-.23.153-.292.464-.139.693.096.145.255.223.417.223.095 0 .191-.027.277-.084l.887-.591V26.5c0 .276.224.5.5.5s.5-.224.5-.5v-1.066l.887.591c.085.057.182.084.277.084.162 0 .32-.078.417-.223.153-.229.091-.54-.139-.693l-1.04-.693 1.04-.693c.228-.154.29-.464.137-.694zm-4.139-18.92l-1.04-.693 1.04-.693c.23-.153.292-.464.139-.693s-.463-.292-.693-.139l-.887.591V1.5c0-.276-.224-.5-.5-.5s-.5.224-.5.5v1.066l-.887-.591c-.231-.153-.541-.091-.693.139-.153.229-.091.54.139.693l1.04.693-1.04.693c-.23.153-.292.464-.139.693.096.145.255.223.417.223.095 0 .191-.027.277-.084l.886-.591V5.5c0 .276.224.5.5.5s.5-.224.5-.5V4.434l.887.591c.085.057.182.084.277.084.162 0 .32-.078.417-.223.152-.229.09-.539-.14-.693z" fill="#88C9F9"/></g>
        <g id="ae-tw-snowman-snow"><circle fill="#E1E8ED" cx="18" cy="26" r="10"/><path fill="#E1E8ED" d="M12 11c0-3.314 2.686-6 6-6 3.313 0 6 2.686 6 6s-2.687 6-6 6c-3.314 0-6-2.686-6-6z"/><path fill="#414042" d="M23 6c0 1.104-.896 2-2 2h-6c-1.104 0-2-.896-2-2V2c0-1.104.896-2 2-2h6c1.104 0 2 .896 2 2v4z"/><path fill="#231F20" d="M25 7c0 .552-.447 1-1 1H12c-.552 0-1-.448-1-1s.448-1 1-1h12c.553 0 1 .448 1 1z"/><path fill="#DD2E44" d="M22.5 15h-9c-.829 0-1.5.671-1.5 1.5 0 .652.419 1.202 1 1.408V25c0 .553.448 1 1 1h1c.552 0 1-.447 1-1v-7h6.5c.828 0 1.5-.671 1.5-1.5s-.672-1.5-1.5-1.5z"/><path fill="#414042" d="M19 24c0 .553-.447 1-1 1-.552 0-1-.447-1-1 0-.553.448-1 1-1 .553 0 1 .447 1 1zm0 5c0 .553-.447 1-1 1-.552 0-1-.447-1-1 0-.553.448-1 1-1 .553 0 1 .447 1 1z"/><path fill="#F4900C" d="M19 12c0 .553-.447 1-1 1-.552 0-1-.447-1-1 0-.553.448-1 1-1 .553 0 1 .447 1 1z"/><path fill="#414042" d="M16 10c0 .553-.448 1-1 1s-1-.447-1-1c0-.553.448-1 1-1s1 .447 1 1zm6 0c0 .553-.447 1-1 1-.553 0-1-.447-1-1 0-.553.447-1 1-1 .553 0 1 .447 1 1z"/><path fill="#FFAC33" d="M10.394 20.081l-3.452-1.479-.547-2.866c-.104-.542-.624-.897-1.17-.795-.542.104-.898.627-.795 1.17l.294 1.54-1.33-.57c-.508-.219-1.096.018-1.313.525-.218.508.018 1.096.525 1.313l.743.318-1.056 1.056c-.391.391-.391 1.023 0 1.414.195.195.451.293.707.293s.512-.098.707-.293l1.621-1.621 4.278 1.833c.128.056.262.081.394.081.388 0 .757-.227.919-.606.218-.508-.018-1.095-.525-1.313zm22.922-3.03l-1.465-.488.855-.855c.391-.391.391-1.023 0-1.414s-1.023-.391-1.414 0l-.751.751-.572-2.287c-.134-.535-.678-.865-1.212-.727-.536.134-.862.677-.727 1.213l.862 3.45-3.6 3.6c-.391.391-.391 1.023 0 1.414.196.194.452.292.708.292s.512-.098.707-.293l3.563-3.563 2.413.805c.106.035.213.051.317.051.419 0 .809-.265.948-.684.175-.524-.108-1.09-.632-1.265z"/></g>
        <g id="ae-tw-snowflake"><path fill="#88C9F9" d="M19 27.586V8.415l4.828-4.829s.707-.707 0-1.415c-.707-.707-1.414 0-1.414 0L19 5.586V1s0-1-1-1-1 1-1 1v4.586l-3.414-3.415s-.707-.707-1.414 0c-.707.708 0 1.415 0 1.415L17 8.415v19.171l-4.828 4.828s-.707.707 0 1.414 1.414 0 1.414 0L17 30.414V35s0 1 1 1 1-1 1-1v-4.586l3.414 3.414s.707.707 1.414 0 0-1.414 0-1.414L19 27.586z"/><path fill="#88C9F9" d="M34.622 20.866c-.259-.966-1.225-.707-1.225-.707l-6.595 1.767-16.603-9.586-1.767-6.595s-.259-.966-1.225-.707C6.24 5.297 6.5 6.263 6.5 6.263l1.25 4.664-3.972-2.294s-.866-.5-1.366.366c-.5.866.366 1.366.366 1.366l3.971 2.293-4.664 1.249s-.967.259-.707 1.225c.259.967 1.225.708 1.225.708l6.596-1.767 16.603 9.586 1.767 6.596s.259.966 1.225.707c.966-.26.707-1.225.707-1.225l-1.25-4.664 3.972 2.293s.867.5 1.367-.365c.5-.867-.367-1.367-.367-1.367l-3.971-2.293 4.663-1.249c0-.001.966-.26.707-1.226z"/><path fill="#88C9F9" d="M33.915 13.907l-4.664-1.25 3.972-2.293s.867-.501.367-1.367c-.501-.867-1.367-.366-1.367-.366l-3.971 2.292 1.249-4.663s.259-.966-.707-1.225c-.966-.259-1.225.707-1.225.707l-1.767 6.595-16.604 9.589-6.594-1.768s-.966-.259-1.225.707c-.26.967.707 1.225.707 1.225l4.663 1.249-3.971 2.293s-.865.501-.365 1.367c.5.865 1.365.365 1.365.365l3.972-2.293-1.25 4.663s-.259.967.707 1.225c.967.26 1.226-.706 1.226-.706l1.768-6.597 16.604-9.585 6.595 1.768s.966.259 1.225-.707c.255-.967-.71-1.225-.71-1.225z"/></g>
        <g id="ae-tw-sun-face"><path fill="#F4900C" d="M18 35.8c-.39 0-.745-.218-.921-.565l-1.8-3.554-3.024 2.596c-.191.161-.43.247-.672.247-.133 0-.267-.025-.394-.078-.359-.148-.606-.487-.634-.873l-.304-3.976-3.788 1.241c-.105.034-.213.051-.321.051-.27 0-.532-.106-.73-.303-.274-.273-.371-.681-.25-1.051l1.24-3.788-3.972-.301c-.387-.031-.726-.275-.875-.634-.148-.361-.083-.772.17-1.067l2.594-3.024-3.554-1.8C.418 18.745.2 18.388.2 18s.218-.745.565-.921l3.554-1.8-2.594-3.024c-.252-.295-.318-.708-.17-1.066.149-.359.487-.606.875-.634l3.972-.304-1.24-3.788c-.121-.37-.024-.775.25-1.051.198-.196.46-.301.73-.301.108 0 .216.017.321.051l3.788 1.24.304-3.972c.029-.388.275-.726.634-.875.127-.052.261-.078.394-.078.242 0 .481.084.672.248l3.024 2.594 1.8-3.554C17.255.418 17.61.2 18 .2c.388 0 .745.218.92.565l1.802 3.554 3.024-2.594c.19-.164.431-.248.671-.248.135 0 .268.026.396.078.358.149.603.487.634.875l.303 3.972 3.785-1.24c.105-.035.215-.051.321-.051.27 0 .534.105.729.301.276.276.373.682.252 1.051l-1.241 3.788 3.976.304c.386.029.725.275.873.634.148.358.084.771-.169 1.066l-2.596 3.024 3.554 1.8c.348.177.566.533.566.921s-.218.744-.565.921l-3.554 1.8 2.596 3.024c.253.295.317.706.169 1.067-.148.358-.487.603-.876.634l-3.973.301 1.241 3.788c.121.371.024.777-.252 1.051-.195.197-.46.303-.729.303-.106 0-.216-.017-.321-.051l-3.785-1.241-.303 3.973c-.031.389-.275.728-.634.876-.129.053-.262.078-.396.078-.24 0-.48-.086-.671-.247l-3.024-2.596-1.802 3.554c-.176.347-.533.565-.921.565z"/><path fill="#FFCC4D" d="M31 18c0 7.179-5.821 13-13 13S5 25.18 5 18 10.821 5 18 5s13 5.821 13 13"/><path d="M18 23.471c-6.222 0-8-2.328-8-1.228 0 1.102 3.556 3.98 8 3.98s8-2.879 8-3.98c0-1.1-1.777 1.228-8 1.228m8-8.804c0 1.473-1.194 2.667-2.667 2.667-1.472 0-2.666-1.194-2.666-2.667S21.861 12 23.333 12C24.806 12 26 13.193 26 14.667m-10.667 0c0 1.473-1.195 2.667-2.667 2.667-1.472 0-2.667-1.194-2.667-2.667S11.195 12 12.667 12c1.472 0 2.666 1.193 2.666 2.667" fill="#F4900C"/></g>
        <g id="ae-tw-sunglasses"><path fill-rule="evenodd" clip-rule="evenodd" fill="#31373D" d="M1.24 15.018c.24.239 1.438.957 1.677 1.675.24.717.72 5.307 2.158 6.504 1.483 1.232 7.077.773 8.148.24 2.397-1.195 2.691-5.055 3.115-6.745.239-.957 1.677-.957 1.677-.957s1.438 0 1.678.956c.424 1.691.72 5.562 3.115 6.755 1.072.535 6.666.994 8.151-.238 1.436-1.197 1.915-5.799 2.155-6.517.238-.717 1.438-1.435 1.677-1.674.241-.239.241-1.196 0-1.436-.479-.478-6.134-.904-12.223-.239-1.215.133-1.677.478-4.554.478-2.875 0-3.339-.346-4.553-.478-6.085-.664-11.741-.238-12.221.24-.239.239-.239 1.197 0 1.436z"/></g>
        <g id="ae-tw-umbrella"><ellipse fill="#3B88C3" cx="18" cy="30.54" rx="18" ry="5.36"/><path fill="#88C9F9" d="M33.813 28.538c0 1.616-2.5 2.587-14.482 2.587-10.925 0-13.612-.971-13.612-2.587s5.683-2.926 13.612-2.926 14.482 1.31 14.482 2.926z"/><path fill="#F4900C" d="M7 28.25c0-1 1-5 11-5 12 0 15 4 15 5s0 2-14 2c-12 0-12-1-12-2z"/><path fill="#66757F" d="M20.62 27.667c-.15.692-.835 1.133-1.527.982-.693-.15-1.133-.834-.983-1.527l5.083-25.985c.15-.693.834-1.132 1.527-.982.691.15 1.133.834.981 1.527L20.62 27.667z"/><path fill="#DD2E44" d="M24.358 1.827C16.736.173 9.501 3.7 8.198 9.705c0 0-.363 1.672.474 1.854.836.182 2.872-1.128 2.872-1.128l20.908 4.538s1.309 2.036 2.146 2.218c.837.182 1.199-1.491 1.199-1.491C37.101 9.69 31.979 3.481 24.358 1.827z"/><path fill="#FFE8B6" d="M24.358 1.827C18.584.574 12.847 4.426 11.544 10.43c0 0-.363 1.673 1.31 2.036 1.673.364 4.545-.765 4.545-.765l9.199 1.997s2.146 2.217 3.819 2.581c1.673.362 2.035-1.311 2.035-1.311 1.303-6.004-2.321-11.888-8.094-13.141z"/><path fill="#DD2E44" d="M24.358 1.827c-3.003-.651-5.657 3.87-6.96 9.874 0 0 2.146 2.218 3.818 2.58l.837.183c1.673.362 4.544-.766 4.544-.766 1.304-6.004.764-11.219-2.239-11.871z"/><path fill="#FFAC33" d="M15.844 27.948c.469-.427 1.75-.326 2.5-.602s1.219-.627 1.844-.376.812.627 1.406.678 1.031.402.781.678-2.219.376-3.531.376-3.579-.226-3-.754z"/></g>
        <g id="ae-tw-palm"><path fill="#C1694F" d="M21.978 20.424c-.054-.804-.137-1.582-.247-2.325-.133-.89-.299-1.728-.485-2.513-.171-.723-.356-1.397-.548-2.017-.288-.931-.584-1.738-.852-2.4-.527-1.299-.943-2.043-.943-2.043l-3.613.466s.417.87.868 2.575c.183.692.371 1.524.54 2.495.086.49.166 1.012.238 1.573.1.781.183 1.632.242 2.549.034.518.058 1.058.074 1.619.006.204.015.401.018.611.01.656-.036 1.323-.118 1.989-.074.6-.182 1.197-.311 1.789-.185.848-.413 1.681-.67 2.475-.208.643-.431 1.261-.655 1.84-.344.891-.69 1.692-.989 2.359-.502 1.119-.871 1.863-.871 2.018 0 .49.35 1.408 2.797 2.02 3.827.956 4.196-.621 4.196-.621s.243-.738.526-2.192c.14-.718.289-1.605.424-2.678.081-.642.156-1.348.222-2.116.068-.8.125-1.667.165-2.605.03-.71.047-1.47.055-2.259.002-.246.008-.484.008-.737 0-.64-.03-1.261-.071-1.872z"/><path fill="#D99E82" d="M18.306 30.068c-1.403-.244-2.298-.653-2.789-.959-.344.891-.69 1.692-.989 2.359.916.499 2.079.895 3.341 1.114.729.127 1.452.191 2.131.191.414 0 .803-.033 1.176-.08.14-.718.289-1.605.424-2.678-.444.157-1.548.357-3.294.053zm1.06-4.673c-1.093-.108-1.934-.348-2.525-.602-.185.848-.413 1.681-.67 2.475.864.326 1.881.561 2.945.666.429.042.855.064 1.27.064.502 0 .978-.039 1.435-.099.068-.8.125-1.667.165-2.605-.628.135-1.509.21-2.62.101zm.309-2.133c.822 0 1.63-.083 2.366-.228.002-.246.008-.484.008-.737 0-.641-.029-1.262-.071-1.873-.529.138-1.285.272-2.352.286-1.084-.005-1.847-.155-2.374-.306.006.204.015.401.018.611.01.656-.036 1.323-.118 1.989.763.161 1.605.253 2.461.257l.062.001zm-.249-4.577c.825-.119 1.59-.333 2.304-.585-.133-.89-.299-1.728-.485-2.513-.496.204-1.199.431-2.181.572-.91.132-1.605.124-2.129.077.1.781.183 1.632.242 2.549.152.006.29.029.446.029.588.001 1.2-.043 1.803-.129zm1.271-5.116c-.288-.931-.584-1.738-.852-2.4-.443.222-1.004.456-1.737.659-.795.221-1.437.309-1.951.339.183.692.371 1.524.54 2.495.681-.068 1.383-.179 2.094-.376.679-.188 1.31-.44 1.906-.717z"/><path fill="#3E721D" d="M32.61 4.305c-.044-.061-4.48-5.994-10.234-3.39-2.581 1.167-4.247 3.074-4.851 5.535-1.125-1.568-2.835-2.565-5.093-2.968C6.233 2.376 2.507 9.25 2.47 9.32c-.054.102-.031.229.056.305s.217.081.311.015c.028-.02 2.846-1.993 7.543-1.157 4.801.854 8.167 1.694 8.201 1.702.02.005.041.007.061.007.069 0 .136-.028.184-.08.032-.035 3.22-3.46 6.153-4.787 4.339-1.961 7.298-.659 7.326-.646.104.046.227.018.298-.07.072-.087.075-.213.007-.304z"/><path fill="#5C913B" d="M27.884 7.63c-4.405-2.328-7.849-1.193-9.995.22-2.575-.487-7.334-.459-11.364 4.707-4.983 6.387-.618 14.342-.573 14.422.067.119.193.191.327.191.015 0 .031-.001.046-.003.151-.019.276-.127.316-.274.015-.054 1.527-5.52 5.35-10.118 2.074-2.496 4.55-4.806 6.308-6.34 1.762.298 4.327.947 6.846 2.354 4.958 2.773 7.234 7.466 7.257 7.513.068.144.211.226.379.212.158-.018.289-.133.325-.287.02-.088 1.968-8.8-5.222-12.597z"/></g>
      </defs>
      <circle class="ring ring1" cx="210" cy="108" r="96"></circle>
      <circle class="ring ring2" cx="210" cy="108" r="96"></circle>
      <ellipse class="timer-ring" cx="210" cy="108" rx="${TIMER_RING_RX}" ry="${TIMER_RING_RY}"
        stroke-dasharray="0 ${TIMER_RING_C.toFixed(1)}"
        stroke-dashoffset="${(-0.75 * TIMER_RING_C).toFixed(1)}"></ellipse>
      <circle class="dot dot1" cx="172" cy="28" r="11"></circle>
      <circle class="dot dot2" cx="210" cy="28" r="11"></circle>
      <circle class="dot dot3" cx="248" cy="28" r="11"></circle>
      <g class="eyes">
        <g class="eye eye-left"><g class="blink">
          <rect class="eye-shape round-part" x="102" y="52" width="66" height="114" rx="33"></rect>
          <path class="cat-shape cat-part" d="M 90 109 Q 135 50 180 109 Q 135 168 90 109 Z"></path>
          <circle class="robot-ring robot-part" cx="135" cy="109" r="44"></circle>
          <g class="pupil">
            <circle class="pupil-shape round-part" cx="135" cy="102" r="15"></circle>
            <circle class="highlight round-part" cx="147" cy="83" r="7"></circle>
            <rect class="cat-slit cat-part" x="130" y="82" width="10" height="54" rx="5"></rect>
            <circle class="robot-core robot-part" cx="135" cy="109" r="15"></circle>
          </g>
        </g></g>
        <g class="eye eye-right"><g class="blink">
          <rect class="eye-shape round-part" x="252" y="52" width="66" height="114" rx="33"></rect>
          <path class="cat-shape cat-part" d="M 240 109 Q 285 50 330 109 Q 285 168 240 109 Z"></path>
          <circle class="robot-ring robot-part" cx="285" cy="109" r="44"></circle>
          <g class="pupil">
            <circle class="pupil-shape round-part" cx="285" cy="102" r="15"></circle>
            <circle class="highlight round-part" cx="297" cy="83" r="7"></circle>
            <rect class="cat-slit cat-part" x="280" y="82" width="10" height="54" rx="5"></rect>
            <circle class="robot-core robot-part" cx="285" cy="109" r="15"></circle>
          </g>
        </g></g>
        <path class="lid sleepy-part" d="M 98 66 Q 135 44 172 66"></path>
        <path class="lid sleepy-part" d="M 248 66 Q 285 44 322 66"></path>
        <text class="zzz sleepy-part" x="336" y="58">Z</text>
        <path class="mouth" d="M 182 196 Q 210 212 238 196"></path>
        <ellipse class="mouth mouth-talk" cx="210" cy="200" rx="17" ry="13"></ellipse>
        <path class="mouth mouth-sad" d="M 184 210 Q 210 194 236 210"></path>
        <path class="mouth mouth-flat" d="M 186 202 L 234 202"></path>
        <g class="brows">
          <path class="brow brow-happy" d="M 104 40 Q 135 26 166 40"></path>
          <path class="brow brow-happy" d="M 254 40 Q 285 26 316 40"></path>
          <path class="brow brow-alert" d="M 104 30 L 166 46"></path>
          <path class="brow brow-alert" d="M 316 30 L 254 46"></path>
          <path class="brow brow-sad" d="M 104 46 L 166 30"></path>
          <path class="brow brow-sad" d="M 316 46 L 254 30"></path>
        </g>
      </g>
      <g class="weather">
        <g class="weather-part weather-sun">
          <circle cx="356" cy="44" r="20"></circle>
          <path class="rays" d="M356 10v-6M356 78v6M322 44h-6M390 44h6M332 20l-5-5M380 20l5-5M332 68l-5 5M380 68l5 5"></path>
        </g>
        <path class="weather-part weather-moon" d="M 372 18 A 26 26 0 1 0 372 70 A 20 20 0 1 1 372 18 Z"></path>
        <g class="weather-part weather-cloud">
          <ellipse cx="70" cy="42" rx="34" ry="18"></ellipse>
          <ellipse cx="98" cy="34" rx="24" ry="16"></ellipse>
        </g>
        <g class="weather-part weather-fog">
          <path d="M40 176h70M52 192h58M310 176h70M322 192h58"></path>
        </g>
        <g class="weather-part weather-rain">
          <path d="M58 160l-7 16M96 166l-7 16M134 160l-7 16M300 160l-7 16M338 166l-7 16M370 160l-7 16"></path>
        </g>
        <g class="weather-part weather-snow">
          <path d="M60 156v22M50 161l20 12M70 161l-20 12M350 156v22M340 161l20 12M360 161l-20 12M210 178v20M201 183l18 10M219 183l-18 10"></path>
        </g>
        <path class="weather-part weather-storm" d="M 222 158 L 196 196 L 214 196 L 202 220 L 238 180 L 218 180 L 234 158 Z"></path>
        <g class="weather-part weather-wind">
          <path d="M28 70h64a12 12 0 1 0-12-12M36 96h46M392 70h-64a12 12 0 1 1 12-12M384 96h-46"></path>
        </g>
      </g>
      <g class="seasonal">
        <g class="season-part season-christmas">
          <g class="season-anim season-sway"><use href="#ae-tw-tree" transform="translate(48 148) scale(3.278 3.278) translate(-18 -18)"></use></g><g class="season-anim season-sway"><use href="#ae-tw-tree" transform="translate(372 148) scale(-3.278 3.278) translate(-18 -18)"></use></g><g class="season-anim season-twinkle"><use href="#ae-tw-star" transform="translate(210 0) scale(1.278 1.278) translate(-18 -18)"></use></g><use href="#ae-tw-gift" transform="translate(96 202) scale(1.222 1.222) translate(-18 -18)"></use><use href="#ae-tw-gift" transform="translate(324 202) scale(-1.222 1.222) translate(-18 -18)"></use><g class="season-anim season-bob"><use href="#ae-tw-santa" transform="translate(210 198) scale(1.500 1.500) translate(-18 -18)"></use></g><g class="season-anim season-fall-a" fill="#e0f2fe"><circle cx="42" cy="66" r="4"></circle><circle cx="382" cy="82" r="4"></circle><circle cx="118" cy="96" r="3"></circle></g><g class="season-anim season-fall-b" fill="#e0f2fe"><circle cx="84" cy="52" r="3"></circle><circle cx="336" cy="118" r="3"></circle><circle cx="196" cy="78" r="3"></circle></g><g class="season-anim season-fall-c" fill="#e0f2fe"><circle cx="24" cy="124" r="3"></circle><circle cx="398" cy="140" r="3"></circle><circle cx="238" cy="92" r="3"></circle></g>
        </g>
        <g class="season-part season-new_year">
          <g class="season-anim season-twinkle" stroke="#facc15" stroke-width="5" stroke-linecap="round"><line x1="72" y1="57" x2="97" y2="62"></line><circle cx="106" cy="64" r="4" fill="#facc15" stroke="none"></circle><line x1="66" y1="66" x2="80" y2="88"></line><circle cx="85" cy="95" r="4" fill="#facc15" stroke="none"></circle><line x1="55" y1="68" x2="50" y2="93"></line><circle cx="48" cy="102" r="4" fill="#facc15" stroke="none"></circle><line x1="46" y1="62" x2="24" y2="76"></line><circle cx="17" cy="81" r="4" fill="#facc15" stroke="none"></circle><line x1="44" y1="51" x2="19" y2="46"></line><circle cx="10" cy="44" r="4" fill="#facc15" stroke="none"></circle><line x1="50" y1="42" x2="36" y2="20"></line><circle cx="31" cy="13" r="4" fill="#facc15" stroke="none"></circle><line x1="61" y1="40" x2="66" y2="15"></line><circle cx="68" cy="6" r="4" fill="#facc15" stroke="none"></circle><line x1="70" y1="46" x2="92" y2="32"></line><circle cx="99" cy="27" r="4" fill="#facc15" stroke="none"></circle></g><g class="season-anim season-twinkle-late" stroke="#38bdf8" stroke-width="5" stroke-linecap="round"><line x1="376" y1="57" x2="401" y2="62"></line><circle cx="410" cy="64" r="4" fill="#38bdf8" stroke="none"></circle><line x1="370" y1="66" x2="384" y2="88"></line><circle cx="389" cy="95" r="4" fill="#38bdf8" stroke="none"></circle><line x1="359" y1="68" x2="354" y2="93"></line><circle cx="352" cy="102" r="4" fill="#38bdf8" stroke="none"></circle><line x1="350" y1="62" x2="328" y2="76"></line><circle cx="321" cy="81" r="4" fill="#38bdf8" stroke="none"></circle><line x1="348" y1="51" x2="323" y2="46"></line><circle cx="314" cy="44" r="4" fill="#38bdf8" stroke="none"></circle><line x1="354" y1="42" x2="340" y2="20"></line><circle cx="335" cy="13" r="4" fill="#38bdf8" stroke="none"></circle><line x1="365" y1="40" x2="370" y2="15"></line><circle cx="372" cy="6" r="4" fill="#38bdf8" stroke="none"></circle><line x1="374" y1="46" x2="396" y2="32"></line><circle cx="403" cy="27" r="4" fill="#38bdf8" stroke="none"></circle></g><g class="season-anim season-twinkle-late"><use href="#ae-tw-sparkles" transform="translate(118 16) scale(1.111 1.111) translate(-18 -18)"></use></g><g class="season-anim season-twinkle"><use href="#ae-tw-sparkles" transform="translate(302 16) scale(-1.111 1.111) translate(-18 -18)"></use></g><g class="season-anim season-bob"><use href="#ae-tw-confetti-ball" transform="translate(210 -2) scale(1.611 1.611) translate(-18 -18)"></use></g><use href="#ae-tw-popper" transform="translate(54 188) rotate(-12) scale(2.167 2.167) translate(-18 -18)"></use><use href="#ae-tw-popper" transform="translate(366 188) rotate(12) scale(-2.167 2.167) translate(-18 -18)"></use><g class="season-anim season-fall-a"><rect x="96" y="70" width="14" height="7" rx="2" fill="#f472b6" transform="rotate(24 103 73)"></rect><rect x="310" y="88" width="14" height="7" rx="2" fill="#38bdf8" transform="rotate(-20 317 91)"></rect></g><g class="season-anim season-fall-b"><rect x="140" y="104" width="14" height="7" rx="2" fill="#facc15" transform="rotate(-28 147 107)"></rect><rect x="266" y="66" width="14" height="7" rx="2" fill="#4ade80" transform="rotate(30 273 69)"></rect></g><g class="season-anim season-fall-c"><circle cx="58" cy="150" r="5" fill="#facc15"></circle><circle cx="364" cy="158" r="5" fill="#f472b6"></circle><rect x="204" y="96" width="13" height="7" rx="2" fill="#c4b5fd" transform="rotate(18 210 99)"></rect></g>
        </g>
        <g class="season-part season-valentines">
          <g class="season-anim season-bob"><use href="#ae-tw-heart" transform="translate(56 98) scale(2.611 2.611) translate(-18 -18)"></use></g><g class="season-anim season-bob"><use href="#ae-tw-heart" transform="translate(364 98) scale(-2.611 2.611) translate(-18 -18)"></use></g><g class="season-anim season-twinkle"><use href="#ae-tw-hearts" transform="translate(210 0) scale(1.667 1.667) translate(-18 -18)"></use></g><g class="season-anim season-twinkle-late"><use href="#ae-tw-heart" transform="translate(112 198) scale(1.111 1.111) translate(-18 -18)"></use></g><g class="season-anim season-twinkle"><use href="#ae-tw-heart" transform="translate(308 198) scale(1.111 1.111) translate(-18 -18)"></use></g><g class="season-anim season-bob"><use href="#ae-tw-hearts" transform="translate(210 202) scale(1.222 1.222) translate(-18 -18)"></use></g>
        </g>
        <g class="season-part season-st_patricks">
          <use href="#ae-tw-rainbow" transform="translate(132 -22) scale(4.333 4.333) translate(-18 -18)"></use><use href="#ae-tw-rainbow" transform="translate(288 -22) scale(-4.333 4.333) translate(-18 -18)"></use><g class="season-anim season-sway"><use href="#ae-tw-clover" transform="translate(54 148) scale(2.778 2.778) translate(-18 -18)"></use></g><g class="season-anim season-sway"><use href="#ae-tw-shamrock" transform="translate(366 148) scale(-2.778 2.778) translate(-18 -18)"></use></g><g class="season-anim season-twinkle"><use href="#ae-tw-shamrock" transform="translate(44 28) scale(1.389 1.389) translate(-18 -18)"></use></g><g class="season-anim season-twinkle-late"><use href="#ae-tw-clover" transform="translate(376 28) scale(1.389 1.389) translate(-18 -18)"></use></g><g class="season-anim season-twinkle" fill="#4ade80"><circle cx="120" cy="196" r="5"></circle><circle cx="300" cy="196" r="5"></circle><circle cx="210" cy="206" r="5"></circle></g>
        </g>
        <g class="season-part season-easter">
          <g class="season-anim season-bob"><use href="#ae-tw-bunny" transform="translate(52 130) scale(3.333 3.333) translate(-18 -18)"></use></g><g class="season-anim season-sway"><use href="#ae-tw-tulip" transform="translate(368 142) scale(2.944 2.944) translate(-18 -18)"></use></g><g class="season-anim season-twinkle"><use href="#ae-tw-egg" transform="translate(210 -2) scale(1.278 1.278) translate(-18 -18)"></use></g><use href="#ae-tw-egg" transform="translate(148 200) rotate(-10) scale(1.333 1.333) translate(-18 -18)"></use><use href="#ae-tw-egg" transform="translate(210 204) scale(1.444 1.444) translate(-18 -18)"></use><use href="#ae-tw-egg" transform="translate(272 200) rotate(10) scale(1.333 1.333) translate(-18 -18)"></use><use href="#ae-tw-tulip" transform="translate(96 204) scale(1.111 1.111) translate(-18 -18)"></use><use href="#ae-tw-tulip" transform="translate(324 204) scale(-1.111 1.111) translate(-18 -18)"></use><g class="season-anim " fill="#f472b6"><circle cx="140" cy="194" r="4"></circle><circle cx="156" cy="206" r="4"></circle><circle cx="202" cy="196" r="4"></circle><circle cx="218" cy="208" r="4"></circle><circle cx="264" cy="194" r="4"></circle><circle cx="280" cy="206" r="4"></circle></g>
        </g>
        <g class="season-part season-halloween">
          <g class="season-anim season-flicker"><use href="#ae-tw-pumpkin" transform="translate(54 152) scale(2.944 2.944) translate(-18 -18)"></use></g><g class="season-anim season-bob"><use href="#ae-tw-ghost" transform="translate(366 122) scale(2.722 2.722) translate(-18 -18)"></use></g><g class="season-anim season-bob"><use href="#ae-tw-bat" transform="translate(92 4) rotate(-8) scale(1.833 1.833) translate(-18 -18)"></use></g><g class="season-anim season-bob"><use href="#ae-tw-bat" transform="translate(328 4) rotate(8) scale(-1.833 1.833) translate(-18 -18)"></use></g><g class="season-anim season-twinkle"><use href="#ae-tw-moon" transform="translate(210 -2) scale(1.500 1.500) translate(-18 -18)"></use></g><g class="season-anim season-twinkle-late" fill="#facc15"><circle cx="140" cy="200" r="4"></circle><circle cx="280" cy="200" r="4"></circle><circle cx="210" cy="208" r="4"></circle></g>
        </g>
        <g class="season-part season-canada_day">
          <g class="season-anim season-sway"><use href="#ae-tw-maple" transform="translate(46 112) scale(2.722 2.722) translate(-18 -18)"></use></g><g class="season-anim season-sway"><use href="#ae-tw-maple" transform="translate(374 112) scale(-2.722 2.722) translate(-18 -18)"></use></g><g class="season-anim season-twinkle" stroke="#f87171" stroke-width="5" stroke-linecap="round"><line x1="222" y1="4" x2="243" y2="9"></line><circle cx="252" cy="11" r="4" fill="#f87171" stroke="none"></circle><line x1="216" y1="12" x2="229" y2="31"></line><circle cx="233" cy="38" r="4" fill="#f87171" stroke="none"></circle><line x1="208" y1="14" x2="203" y2="35"></line><circle cx="201" cy="44" r="4" fill="#f87171" stroke="none"></circle><line x1="200" y1="8" x2="181" y2="21"></line><circle cx="174" cy="25" r="4" fill="#f87171" stroke="none"></circle><line x1="198" y1="-0" x2="177" y2="-5"></line><circle cx="168" cy="-7" r="4" fill="#f87171" stroke="none"></circle><line x1="204" y1="-8" x2="191" y2="-27"></line><circle cx="187" cy="-34" r="4" fill="#f87171" stroke="none"></circle><line x1="212" y1="-10" x2="217" y2="-31"></line><circle cx="219" cy="-40" r="4" fill="#f87171" stroke="none"></circle><line x1="220" y1="-4" x2="239" y2="-17"></line><circle cx="246" cy="-21" r="4" fill="#f87171" stroke="none"></circle></g><g class="season-anim season-twinkle-late"><use href="#ae-tw-sparkles" transform="translate(210 2) scale(1.222 1.222) translate(-18 -18)"></use></g><use href="#ae-tw-maple" transform="translate(148 202) rotate(-12) scale(1.167 1.167) translate(-18 -18)"></use><use href="#ae-tw-maple" transform="translate(272 202) rotate(12) scale(-1.167 1.167) translate(-18 -18)"></use><g class="season-anim season-fall-a" fill="#f87171"><circle cx="96" cy="70" r="4"></circle><circle cx="324" cy="70" r="4"></circle><circle cx="210" cy="120" r="4"></circle></g><g class="season-anim season-fall-b" fill="#f8fafc"><circle cx="70" cy="170" r="4"></circle><circle cx="350" cy="170" r="4"></circle><circle cx="180" cy="60" r="3"></circle></g>
        </g>
        <g class="season-part season-thanksgiving">
          <g class="season-anim season-bob"><use href="#ae-tw-turkey" transform="translate(56 146) scale(3.167 3.167) translate(-18 -18)"></use></g><g class="season-anim season-sway"><use href="#ae-tw-leaves" transform="translate(364 122) scale(2.833 2.833) translate(-18 -18)"></use></g><g class="season-anim season-twinkle"><use href="#ae-tw-maple" transform="translate(46 26) scale(1.333 1.333) translate(-18 -18)"></use></g><g class="season-anim season-twinkle-late"><use href="#ae-tw-leaves" transform="translate(374 26) scale(-1.333 1.333) translate(-18 -18)"></use></g><g class="season-anim season-fall-a"><use href="#ae-tw-leaves" transform="translate(38 60) rotate(20) scale(0.778 0.778) translate(-18 -18)"></use><use href="#ae-tw-maple" transform="translate(382 56) rotate(-16) scale(0.722 0.722) translate(-18 -18)"></use></g><g class="season-anim season-fall-b"><use href="#ae-tw-maple" transform="translate(120 34) rotate(12) scale(0.722 0.722) translate(-18 -18)"></use><use href="#ae-tw-leaves" transform="translate(300 34) rotate(-22) scale(-0.778 0.778) translate(-18 -18)"></use></g><use href="#ae-tw-turkey" transform="translate(210 194) scale(2.056 2.056) translate(-18 -18)"></use>
        </g>
        <g class="season-part season-birthday">
          <g class="season-anim season-bob"><use href="#ae-tw-balloon" transform="translate(50 98) scale(2.944 2.944) translate(-18 -18)"></use></g><g class="season-anim season-bob"><use href="#ae-tw-balloon" transform="translate(370 98) scale(-2.944 2.944) translate(-18 -18)"></use></g><use href="#ae-tw-popper" transform="translate(118 0) rotate(-14) scale(1.444 1.444) translate(-18 -18)"></use><use href="#ae-tw-popper" transform="translate(302 0) rotate(14) scale(-1.444 1.444) translate(-18 -18)"></use><use href="#ae-tw-cake" transform="translate(210 190) scale(2.333 2.333) translate(-18 -18)"></use><g class="season-anim season-fall-a"><rect x="96" y="70" width="14" height="7" rx="2" fill="#f472b6" transform="rotate(24 103 73)"></rect><rect x="310" y="88" width="14" height="7" rx="2" fill="#38bdf8" transform="rotate(-20 317 91)"></rect></g><g class="season-anim season-fall-b"><rect x="140" y="104" width="14" height="7" rx="2" fill="#facc15" transform="rotate(-28 147 107)"></rect><rect x="266" y="66" width="14" height="7" rx="2" fill="#4ade80" transform="rotate(30 273 69)"></rect></g><g class="season-anim season-fall-c"><circle cx="58" cy="150" r="5" fill="#facc15"></circle><circle cx="364" cy="158" r="5" fill="#f472b6"></circle><rect x="204" y="96" width="13" height="7" rx="2" fill="#c4b5fd" transform="rotate(18 210 99)"></rect></g>
        </g>
        <g class="season-part season-winter">
          <use href="#ae-tw-snowman" transform="translate(54 142) scale(3.500 3.500) translate(-18 -18)"></use><use href="#ae-tw-snowman-snow" transform="translate(366 142) scale(-3.500 3.500) translate(-18 -18)"></use><g class="season-anim season-spin-slow"><use href="#ae-tw-snowflake" transform="translate(210 -4) scale(1.500 1.500) translate(-18 -18)"></use></g><g class="season-anim season-spin-slow"><use href="#ae-tw-snowflake" transform="translate(132 6) scale(1.111 1.111) translate(-18 -18)"></use></g><g class="season-anim season-spin-slow"><use href="#ae-tw-snowflake" transform="translate(288 6) scale(1.111 1.111) translate(-18 -18)"></use></g><g class="season-anim season-fall-a" fill="#e0f2fe"><circle cx="42" cy="66" r="4"></circle><circle cx="382" cy="82" r="4"></circle><circle cx="118" cy="96" r="3"></circle></g><g class="season-anim season-fall-b" fill="#e0f2fe"><circle cx="84" cy="52" r="3"></circle><circle cx="336" cy="118" r="3"></circle><circle cx="196" cy="78" r="3"></circle></g><g class="season-anim season-fall-c" fill="#e0f2fe"><circle cx="24" cy="124" r="3"></circle><circle cx="398" cy="140" r="3"></circle><circle cx="238" cy="92" r="3"></circle></g>
        </g>
        <g class="season-part season-summer">
          <g class="season-anim season-spin-slow"><use href="#ae-tw-sun-face" transform="translate(56 38) scale(2.611 2.611) translate(-18 -18)"></use></g><use href="#ae-tw-umbrella" transform="translate(364 146) scale(3.278 3.278) translate(-18 -18)"></use><g class="season-anim season-sway"><use href="#ae-tw-palm" transform="translate(52 168) scale(2.444 2.444) translate(-18 -18)"></use></g><use href="#ae-tw-sunglasses" transform="translate(210 102) scale(6.611 6.611) translate(-18 -18)"></use>
        </g>
      </g>
      <g class="hearts">
        <path class="heart" d="M 128 44 C 128 30 106 30 106 44 C 106 56 128 67 128 72 C 128 67 150 56 150 44 C 150 30 128 30 128 44 Z"></path>
        <path class="heart" d="M 292 34 C 292 22 274 22 274 34 C 274 44 292 53 292 57 C 292 53 310 44 310 34 C 310 22 292 22 292 34 Z"></path>
        <path class="heart" d="M 210 18 C 210 8 196 8 196 18 C 196 26 210 33 210 37 C 210 33 224 26 224 18 C 224 8 210 8 210 18 Z"></path>
      </g>
      <g class="mute">
        <line class="mute-part mute-slash" x1="78" y1="176" x2="342" y2="42"></line>
        <g class="mute-part">
          <circle class="mute-badge" cx="368" cy="182" r="27"></circle>
          <rect class="mute-badge-icon" x="362" y="164" width="12" height="22" rx="6"></rect>
          <path class="mute-badge-icon" d="M356 180a12 12 0 0 0 24 0h-5a7 7 0 0 1-14 0Z"></path>
          <line x1="352" y1="198" x2="384" y2="166" stroke="#fff" stroke-width="6" stroke-linecap="round"></line>
        </g>
      </g>
      <g class="eq">
        <rect class="eq-bar eq1" x="158" y="182" width="14" height="34" rx="4"></rect>
        <rect class="eq-bar eq2" x="182" y="172" width="14" height="44" rx="4"></rect>
        <rect class="eq-bar eq3" x="206" y="164" width="14" height="52" rx="4"></rect>
        <rect class="eq-bar eq4" x="230" y="174" width="14" height="42" rx="4"></rect>
        <rect class="eq-bar eq5" x="254" y="184" width="14" height="32" rx="4"></rect>
      </g>
    </svg>`;

  class AssistEyesCard extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._config = assistEyesNormalizeConfig({});
      this._rawConfig = {};
      this._hass = null;
      this._state = 'unavailable';
      this._entityId = '';
      this._renderKey = '';
      this._demoTimer = null;
      this._demoIndex = 0;
      this._visible = true;
      this._hostHidden = false;
      this._tickTimer = null;
      this._tickMs = 0;
      this._timerActive = false;
      this._popupVisible = false;
      this._popupHideTimer = null;
      this._pressTimer = null;
      this._holdFired = false;
      this._clickTimer = null;
      // Runtime state for the extras (event/greeting/weather/sleep/pet).
      this._eventMsg = null;
      this._greeting = null;
      this._lastGreetingState = undefined;
      this._greetingEntitySeen = '';
      this._weatherPeekUntil = 0;
      this._nextWeatherPeek = 0;
      this._lastWeatherCondition = undefined;
      this._idleSince = null;
      this._petUntil = 0;
      this._petTimer = null;
      this._eventSubKey = '';
      this._eventUnsub = null;
      this._followRaf = null;
      this._onVisibility = () => this._updatePaused();
      this._build();
    }

    static getConfigElement() {
      return document.createElement('assist-eyes-card-editor');
    }

    static getStubConfig(hass) {
      const entity = assistEyesFindSatellite(hass);
      const stub = {
        type: 'custom:assist-eyes-card',
        color: ASSIST_EYES_DEFAULTS.color,
        glow: ASSIST_EYES_DEFAULTS.glow,
        size: ASSIST_EYES_DEFAULTS.size,
      };
      if (entity) stub.entity = entity;
      else stub.demo = true;
      return stub;
    }

    getCardSize() {
      return assistEyesCardSize(this._config.size, this._screenEnv());
    }

    getGridOptions() {
      return assistEyesGridOptions(this._config.size, this._screenEnv());
    }

    // Detected screen (cached; refreshed on resize/orientation change).
    _screenEnv() {
      if (!this._screen) this._screen = assistEyesDetectScreen();
      return this._screen;
    }

    _onScreenChange() {
      const before = this._screen
        ? assistEyesClassifyScreen(this._screen).deviceClass +
          ':' + this._screen.innerWidth + 'x' + this._screen.innerHeight
        : '';
      this._screen = assistEyesDetectScreen();
      const after = assistEyesClassifyScreen(this._screen).deviceClass +
        ':' + this._screen.innerWidth + 'x' + this._screen.innerHeight;
      if (after !== before) {
        this._renderKey = '';
        this._update(true);
      }
    }

    setConfig(config) {
      this._rawConfig = config && typeof config === 'object' ? config : {};
      this._config = assistEyesNormalizeConfig(this._rawConfig);
      this._renderKey = '';
      if (this._greetingEntitySeen !== this._config.greeting_entity) {
        // New greeting entity: its current state is the baseline, so
        // configuring the card never fires a greeting by itself.
        this._greetingEntitySeen = this._config.greeting_entity;
        this._lastGreetingState = undefined;
      }
      this._syncDemo();
      this._syncEventBridge();
      this._update(true);
    }

    set hass(hass) {
      this._hass = hass || null;
      this._trackArrival();
      this._syncEventBridge();
      // Always update: in demo mode the satellite state still cycles, but
      // timer/music/alert extras read their entities from hass.
      this._update(false);
    }

    get hass() {
      return this._hass;
    }

    connectedCallback() {
      document.addEventListener('visibilitychange', this._onVisibility);
      if (!this._onResize) this._onResize = () => this._onScreenChange();
      window.addEventListener('resize', this._onResize);
      window.addEventListener('orientationchange', this._onResize);
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', this._onResize);
      }
      this._screen = assistEyesDetectScreen();
      if (typeof IntersectionObserver !== 'undefined') {
        this._observer = new IntersectionObserver(
          (entries) => {
            this._visible = entries.some((e) => e.isIntersecting);
            this._updatePaused();
          },
          { threshold: 0.05 }
        );
        this._observer.observe(this);
      }
      this._syncDemo();
      this._syncEventBridge();
      this._updatePaused();
      this._update(true);
    }

    disconnectedCallback() {
      document.removeEventListener('visibilitychange', this._onVisibility);
      if (this._onResize) {
        window.removeEventListener('resize', this._onResize);
        window.removeEventListener('orientationchange', this._onResize);
        if (window.visualViewport) {
          window.visualViewport.removeEventListener('resize', this._onResize);
        }
      }
      if (this._observer) this._observer.disconnect();
      this._stopDemo();
      this._stopTick();
      this._clearPopupTimer();
      this._popupVisible = false;
      this._unsubscribeEvents();
      if (this._pressTimer) clearTimeout(this._pressTimer);
      if (this._clickTimer) clearTimeout(this._clickTimer);
      if (this._petTimer) clearTimeout(this._petTimer);
      if (this._followRaf) cancelAnimationFrame(this._followRaf);
      this._pressTimer = null;
      this._clickTimer = null;
      this._petTimer = null;
      this._followRaf = null;
    }

    // Arrival greeting: watch the person/device_tracker state across
    // hass updates. First sighting is only a baseline (no greeting).
    _trackArrival() {
      const cfg = this._config;
      if (!cfg.arrival_greeting || !cfg.greeting_entity) {
        this._lastGreetingState = undefined;
        return;
      }
      const obj = assistEyesStatesOf(this._hass)[cfg.greeting_entity];
      const next = obj ? String(obj.state) : undefined;
      if (assistEyesIsArrival(this._lastGreetingState, next)) {
        this._greeting = {
          label: assistEyesGreetingLabel(cfg, this._hass),
          until: Date.now() + cfg.greeting_seconds * 1000,
        };
        this._idleSince = null;
      }
      if (next !== undefined) this._lastGreetingState = next;
    }

    // Event bridge: subscribe on hass.connection when it exists. Every
    // failure path is silent — a card must never break the dashboard.
    _syncEventBridge() {
      const cfg = this._config;
      const connection =
        this._hass && this._hass.connection &&
        typeof this._hass.connection.subscribeEvents === 'function'
          ? this._hass.connection
          : null;
      const key = cfg.event_bridge && connection && this.isConnected
        ? cfg.event_type
        : '';
      if (key === this._eventSubKey && (!key || this._eventConnection === connection)) {
        return;
      }
      this._unsubscribeEvents();
      this._eventSubKey = key;
      this._eventConnection = connection;
      if (!key) return;
      try {
        const result = connection.subscribeEvents((event) => {
          const parsed = assistEyesParseEventMessage(
            event && typeof event === 'object' ? event.data : null
          );
          this._eventMsg = Object.assign(parsed, {
            until: Date.now() + this._config.event_seconds * 1000,
          });
          this._idleSince = null; // an event wakes auto-sleep
          this._update(true);
        }, cfg.event_type);
        if (result && typeof result.then === 'function') {
          result.then((unsub) => {
            if (typeof unsub !== 'function') return;
            // Unsubscribed (or reconfigured) before the promise landed:
            // tear this subscription down right away.
            if (this._eventSubKey !== key || this._eventConnection !== connection) {
              try { unsub(); } catch (e) { /* silent */ }
            } else {
              this._eventUnsub = unsub;
            }
          }).catch(() => { /* silent */ });
        } else if (typeof result === 'function') {
          this._eventUnsub = result;
        }
      } catch (e) {
        this._eventSubKey = '';
        this._eventConnection = null;
      }
    }

    _unsubscribeEvents() {
      if (this._eventUnsub) {
        try { this._eventUnsub(); } catch (e) { /* silent */ }
      }
      this._eventUnsub = null;
      this._eventSubKey = '';
      this._eventConnection = null;
    }

    _build() {
      this.shadowRoot.innerHTML =
        '<style>' + CARD_CSS + '</style>' +
        '<ha-card id="card" role="img" aria-label="Assist Eyes: Offline">' +
        '<div class="wrap" id="wrap"><div class="stage" id="stage" data-state="unavailable" data-mode="unavailable" data-style="round">' +
        EYE_SVG +
        '</div><div class="label" id="label">Offline</div>' +
        '<div class="timer-text" id="timer-text"></div>' +
        '<div class="clock" id="clock"></div>' +
        '<div class="now-playing" id="now-playing"><span class="np-inner" id="np-inner"></span></div>' +
        '<div class="room" id="room"></div></div></ha-card>';
      this._cardEl = this.shadowRoot.getElementById('card');
      this._wrapEl = this.shadowRoot.getElementById('wrap');
      this._stageEl = this.shadowRoot.getElementById('stage');
      this._labelEl = this.shadowRoot.getElementById('label');
      this._timerTextEl = this.shadowRoot.getElementById('timer-text');
      this._clockEl = this.shadowRoot.getElementById('clock');
      this._nowPlayingEl = this.shadowRoot.getElementById('now-playing');
      this._npInnerEl = this.shadowRoot.getElementById('np-inner');
      this._roomEl = this.shadowRoot.getElementById('room');
      this._timerRingEl = this.shadowRoot.querySelector('.timer-ring');

      this._cardEl.addEventListener('pointerdown', () => this._onPressStart());
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) =>
        this._cardEl.addEventListener(ev, () => this._onPressEnd())
      );
      this._cardEl.addEventListener('click', () => this._onClick());
      this._cardEl.addEventListener('pointermove', (ev) => this._onPointerMove(ev));
      this._cardEl.addEventListener('pointerleave', () => this._onPointerLeave());
    }

    _onPointerMove(ev) {
      if (!this._config.follow_pointer || this._followRaf) return;
      const x = ev.clientX;
      const y = ev.clientY;
      this._followRaf = requestAnimationFrame(() => {
        this._followRaf = null;
        const offset = assistEyesPointerOffset(
          this._cardEl.getBoundingClientRect(), x, y
        );
        this._stageEl.style.setProperty('--follow-x', offset.x + 'px');
        this._stageEl.style.setProperty('--follow-y', offset.y + 'px');
        this._stageEl.classList.add('following');
      });
    }

    _onPointerLeave() {
      if (this._followRaf) cancelAnimationFrame(this._followRaf);
      this._followRaf = null;
      if (this._stageEl) this._stageEl.classList.remove('following');
    }

    _syncDemo() {
      if (this._config.demo && this.isConnected && !this._isPaused()) {
        if (!this._demoTimer) {
          this._demoTimer = setInterval(() => {
            this._demoIndex = (this._demoIndex + 1) % ASSIST_EYES_STATES.length;
            this._update(true);
          }, 2000);
        }
      } else {
        this._stopDemo();
      }
    }

    _stopDemo() {
      if (this._demoTimer) {
        clearInterval(this._demoTimer);
        this._demoTimer = null;
      }
    }

    _isPaused() {
      // A host collapsed by hide_when_idle reports as not intersecting;
      // that must not pause the demo cycle or it could never come back.
      // A visible pop-up is on screen even if the card cell is scrolled away.
      return document.hidden || (!this._visible && !this._hostHidden && !this._popupVisible);
    }

    _updatePaused() {
      const paused = this._isPaused();
      if (this._stageEl) this._stageEl.classList.toggle('paused', paused);
      if (paused) {
        this._stopDemo();
        this._stopTick();
      } else {
        this._syncDemo();
        this._syncTick();
      }
    }

    // Local ticking only while something needs it: every second while a
    // timer counts down, the clock shows, an event/greeting/pet is up,
    // weather peeks are scheduled or auto-sleep is counting; every 30s
    // for night-dim / auto holiday-theme date checks. Nothing ticks
    // while the card is off-screen or the tab is hidden.
    _syncTick() {
      let want = 0;
      const cfg = this._config;
      const now = Date.now();
      if (!this._isPaused() && this.isConnected) {
        if (this._timerActive || cfg.show_clock ||
            (this._eventMsg && this._eventMsg.until > now) ||
            (this._greeting && this._greeting.until > now) ||
            this._petUntil > now ||
            (cfg.weather_eyes && cfg.weather_entity) ||
            (cfg.auto_sleep && this._idleSince)) {
          want = 1000;
        } else if (cfg.night_dim || cfg.seasonal_theme === 'auto') {
          want = 30000;
        }
      }
      if (want === this._tickMs && (want === 0 || this._tickTimer)) return;
      this._stopTick();
      this._tickMs = want;
      if (want) {
        this._tickTimer = setInterval(() => this._update(false), want);
      }
    }

    _stopTick() {
      if (this._tickTimer) clearInterval(this._tickTimer);
      this._tickTimer = null;
      this._tickMs = 0;
    }

    _clearPopupTimer() {
      if (this._popupHideTimer) clearTimeout(this._popupHideTimer);
      this._popupHideTimer = null;
    }

    // Pop-up state machine: show while the satellite is busy, then hide
    // popup_hide_delay seconds after it goes back to idle/offline.
    _syncPopup(state) {
      const cfg = this._config;
      if (!cfg.popup_mode) {
        this._clearPopupTimer();
        this._popupVisible = false;
        return;
      }
      if (ASSIST_EYES_ACTIVE_STATES.includes(state)) {
        this._clearPopupTimer();
        this._popupVisible = true;
      } else if (this._popupVisible && !this._popupHideTimer) {
        if (cfg.popup_hide_delay <= 0) {
          this._popupVisible = false;
        } else {
          this._popupHideTimer = setTimeout(() => {
            this._popupHideTimer = null;
            this._popupVisible = false;
            this._renderKey = '';
            this._update(true);
          }, cfg.popup_hide_delay * 1000);
        }
      }
    }

    _update(force) {
      if (!this._stageEl) return;
      const cfg = this._config;
      const now = Date.now();

      // Weather peek scheduling: periodic peeks while idle, plus a peek
      // shortly after the condition changes. First sighting only sets
      // the baseline + schedule.
      let weatherPeek = false;
      if (cfg.weather_eyes && cfg.weather_entity) {
        const info = assistEyesResolveWeather(cfg, this._hass);
        const condition = info ? info.condition : '';
        if (this._lastWeatherCondition === undefined) {
          this._lastWeatherCondition = condition;
          this._nextWeatherPeek = now + cfg.weather_peek_interval * 1000;
        } else if (condition && condition !== this._lastWeatherCondition) {
          this._lastWeatherCondition = condition;
          this._weatherPeekUntil = now + cfg.weather_peek_seconds * 1000;
          this._nextWeatherPeek = now + cfg.weather_peek_interval * 1000;
        }
        if (assistEyesWeatherPeekDue(cfg, now, this._nextWeatherPeek, this._weatherPeekUntil)) {
          this._weatherPeekUntil = now + cfg.weather_peek_seconds * 1000;
          this._nextWeatherPeek = now + cfg.weather_peek_interval * 1000;
        }
        weatherPeek = now < this._weatherPeekUntil;
      } else {
        this._lastWeatherCondition = undefined;
        this._weatherPeekUntil = 0;
        this._nextWeatherPeek = 0;
      }

      const runtimeOpts = {
        demoState: cfg.demo ? ASSIST_EYES_STATES[this._demoIndex] : null,
        nowMs: now,
        event: this._eventMsg,
        greeting: this._greeting,
        weatherPeek,
        sleeping: false,
      };
      let display = assistEyesResolveDisplay(cfg, this._hass, runtimeOpts);

      // Auto-sleep idle clock: weather peeks do not restart it, any
      // busier mode (busy/alert/music/event/greeting) does.
      this._idleSince = assistEyesNextIdleSince(
        this._idleSince, display.mode, display.state, now
      );
      if (cfg.auto_sleep && !cfg.demo &&
          assistEyesIsSleepDue(cfg, this._idleSince, now) &&
          display.mode === 'idle') {
        runtimeOpts.sleeping = true;
        display = assistEyesResolveDisplay(cfg, this._hass, runtimeOpts);
      }

      this._syncPopup(display.state);
      this._timerActive = !!display.timer;
      const petting = cfg.pet_eyes && this._petUntil > now;

      const timerKey = display.timer
        ? Math.ceil(display.timer.remainingSeconds) + ':' + (display.timer.name || '') +
          ':' + (display.timer.paused ? 'p' : 'r')
        : '';
      const key = [
        display.state, display.mode, display.entityId, display.color,
        cfg.glow, cfg.size, cfg.background, cfg.hide_when_idle, cfg.dim_when_idle,
        cfg.show_label, display.label, cfg.eye_style, cfg.blink_speed, cfg.look_around,
        display.roomName, timerKey, display.nightOpacity, this._popupVisible,
        cfg.tap_action.action, cfg.hold_action.action, cfg.double_tap_action.action,
        display.muted, display.weather ? display.weather.face : '',
        display.seasonal, display.expression, cfg.show_mouth, cfg.show_expressions,
        display.clock, display.nowPlaying, petting, cfg.pet_eyes,
        cfg.size === 'auto'
          ? assistEyesClassifyScreen(this._screenEnv()).deviceClass : '',
        cfg.follow_pointer, cfg.mute_show_label,
      ].join('|');
      if (!force && key === this._renderKey) {
        this._syncTick();
        return;
      }
      this._renderKey = key;
      this._state = display.state;
      this._entityId = display.entityId;

      this._stageEl.dataset.state = display.state;
      this._stageEl.dataset.mode = display.mode;
      this._stageEl.dataset.style = cfg.eye_style;
      this._stageEl.dataset.muted = display.muted ? 'true' : 'false';
      this._stageEl.dataset.weather = display.weather ? display.weather.face : '';
      this._stageEl.dataset.season = display.seasonal || '';
      this._stageEl.dataset.expression = petting ? 'happy' : display.expression;
      this._stageEl.classList.toggle('dim', cfg.dim_when_idle);
      this._stageEl.classList.toggle('no-look', !cfg.look_around);
      this._stageEl.classList.toggle('mouth-on', cfg.show_mouth);
      this._stageEl.classList.toggle('expressions-on', cfg.show_expressions);
      this._stageEl.classList.toggle('pet', petting);
      if (!cfg.follow_pointer) this._stageEl.classList.remove('following');
      this._stageEl.style.setProperty('--eye-user', cfg.color);
      // Inline --eye wins over the stylesheet's offline grey, so per-state
      // colours and the alert red both land here.
      this._stageEl.style.setProperty('--eye', display.color);
      this._stageEl.style.setProperty('--glow', cfg.glow + 'px');
      this._stageEl.style.setProperty(
        '--blink-duration', (5.4 / cfg.blink_speed).toFixed(2) + 's'
      );
      // Sizing: auto = detected screen decides the target, the card
      // container caps it (stage is width:100%, so it can never
      // overflow its slot, ~200px to wall-panel widths alike).
      const auto = cfg.size === 'auto'
        ? assistEyesAutoSize(this._screenEnv(), this.clientWidth || 0)
        : null;
      this._stageEl.style.maxWidth = this._popupVisible
        ? 'min(92vw, 920px)'
        : cfg.size === 'fill' ? 'none'
        : auto ? auto.stageMaxWidth + 'px'
        : cfg.size === 'small' ? '340px' : cfg.size === 'large' ? '680px' : '500px';
      this._wrapEl.style.setProperty(
        '--ae-text-scale', String(auto ? auto.textScale : 1));

      this._cardEl.classList.toggle('transparent', cfg.background === 'transparent' && !this._popupVisible);
      this._cardEl.classList.toggle('popup', this._popupVisible);
      // hide_when_idle only hides plain idle: alert, event, greeting,
      // music, weather, sleep eyes and a visible pop-up stay on screen.
      const hidden = cfg.hide_when_idle && display.mode === 'idle' && !this._popupVisible;
      this._cardEl.classList.toggle('hidden', hidden);
      // Collapse the host too, so the dashboard grid gets no blank cell.
      this._hostHidden = hidden;
      this.style.display = hidden ? 'none' : '';
      if (hidden) this.setAttribute('aria-hidden', 'true');
      else this.removeAttribute('aria-hidden');
      this._cardEl.setAttribute('aria-label', 'Assist Eyes: ' + display.label);
      const anyAction = [cfg.tap_action, cfg.hold_action, cfg.double_tap_action]
        .some((a) => a.action !== 'none');
      this._cardEl.style.cursor = anyAction || cfg.pet_eyes ? 'pointer' : 'default';

      this._wrapEl.style.opacity = String(display.nightOpacity);
      this._labelEl.textContent = display.label;
      this._labelEl.classList.toggle('off', !cfg.show_label);
      this._labelEl.classList.toggle('alert', display.alert);
      this._roomEl.textContent = display.roomName;
      this._clockEl.textContent = display.clock;
      this._npInnerEl.textContent = display.nowPlaying;
      this._nowPlayingEl.classList.toggle('scrolling', display.nowPlaying.length > 28);

      if (display.timer) {
        const t = display.timer;
        this._timerTextEl.textContent =
          (t.name ? t.name + ' · ' : '') +
          assistEyesFormatDuration(t.remainingSeconds) +
          (t.paused ? ' (paused)' : '');
        this._timerRingEl.classList.add('on');
        if (t.fraction === null) {
          // Total length unknown: show a spinning dashed ring instead of
          // pretending to know the fraction.
          this._timerRingEl.classList.add('spin');
          this._timerRingEl.setAttribute('stroke-dasharray', '60 740');
          this._timerRingEl.setAttribute('stroke-dashoffset', '0');
        } else {
          this._timerRingEl.classList.remove('spin');
          // Visible arc = remaining fraction, starting at the top and
          // shrinking clockwise as the timer runs down.
          this._timerRingEl.setAttribute(
            'stroke-dasharray',
            (TIMER_RING_C * t.fraction).toFixed(1) + ' ' + TIMER_RING_C.toFixed(1)
          );
          this._timerRingEl.setAttribute(
            'stroke-dashoffset', (-0.75 * TIMER_RING_C).toFixed(1)
          );
        }
      } else {
        this._timerTextEl.textContent = '';
        this._timerRingEl.classList.remove('on', 'spin');
      }

      this._syncTick();
    }

    _onPressStart() {
      this._holdFired = false;
      if (this._config.hold_action.action === 'none') return;
      if (this._pressTimer) clearTimeout(this._pressTimer);
      this._pressTimer = setTimeout(() => {
        this._pressTimer = null;
        this._holdFired = true;
        this._runAction(this._config.hold_action);
      }, 550);
    }

    _onPressEnd() {
      if (this._pressTimer) clearTimeout(this._pressTimer);
      this._pressTimer = null;
    }

    _onClick() {
      if (this._holdFired) {
        this._holdFired = false;
        return;
      }
      // A tap wakes auto-sleep, and pets the eyes when pet_eyes is on.
      // Petting is in addition to the configured tap action (which still
      // runs exactly as before, double-tap wait included) — see README.
      this._idleSince = Date.now();
      if (this._config.pet_eyes) {
        this._petUntil = Date.now() + 1600;
        if (this._petTimer) clearTimeout(this._petTimer);
        this._petTimer = setTimeout(() => {
          this._petTimer = null;
          this._update(true);
        }, 1650);
        this._update(true);
      }
      if (this._config.double_tap_action.action !== 'none') {
        if (this._clickTimer) {
          clearTimeout(this._clickTimer);
          this._clickTimer = null;
          this._runAction(this._config.double_tap_action);
        } else {
          // Wait briefly to see if a second tap is coming.
          this._clickTimer = setTimeout(() => {
            this._clickTimer = null;
            this._runAction(this._config.tap_action);
          }, 280);
        }
        return;
      }
      this._runAction(this._config.tap_action);
    }

    _runAction(action) {
      if (!action || action.action === 'none') return;
      if (action.action === 'navigate') {
        if (!assistEyesIsSafeNavigationPath(action.navigation_path)) return;
        try {
          window.history.pushState(null, '', action.navigation_path);
          window.dispatchEvent(new CustomEvent('location-changed'));
        } catch (e) {
          /* a tap must never throw */
        }
        return;
      }
      const entityId = this._entityId || assistEyesResolveEntities(this._config, this._hass)[0];
      if (!entityId) return;
      this.dispatchEvent(
        new CustomEvent('hass-more-info', {
          detail: { entityId },
          bubbles: true,
          composed: true,
        })
      );
    }
  }

  /* ---------------- Visual editor ---------------- */

  const EDITOR_CSS = `
    :host { display: block; color: var(--primary-text-color, #212121); }
    details { border: 1px solid var(--divider-color, rgba(0,0,0,.15));
      border-radius: 12px; margin: 0 0 12px; overflow: hidden; }
    summary { display: flex; align-items: center; min-height: 52px; padding: 0 16px;
      font-size: 16px; font-weight: 700; cursor: pointer; list-style: none;
      -webkit-tap-highlight-color: transparent; }
    summary::-webkit-details-marker { display: none; }
    summary::after { content: "▸"; margin-left: auto; font-size: 18px;
      color: var(--secondary-text-color, #727272); }
    details[open ] summary::after { content: "▾"; }
    .section-body { padding: 4px 16px 16px; }
    .row { margin: 0 0 14px; }
    label { display: block; font-size: 13px; font-weight: 500; margin: 0 0 6px;
            color: var(--secondary-text-color, #727272); }
    input[type="text"], input[type="time"], select {
      width: 100%; box-sizing: border-box; padding: 11px 12px; font-size: 15px;
      min-height: 46px;
      color: var(--primary-text-color, #212121);
      background: var(--card-background-color, #ffffff);
      border: 1px solid var(--divider-color, rgba(0,0,0,.2)); border-radius: 8px;
    }
    input[type="range"] { width: 100%; min-height: 40px; }
    .inline { display: flex; align-items: center; gap: 10px; }
    .inline input[type="color"] { width: 54px; height: 46px; padding: 0; border: none;
      background: none; cursor: pointer; flex: none; }
    .inline input[type="text"] { flex: 1; }
    .presets { display: flex; gap: 8px; margin-top: 8px; flex-wrap: wrap; }
    .preset { width: 40px; height: 40px; border-radius: 50%; cursor: pointer;
      border: 2px solid var(--divider-color, rgba(0,0,0,.25)); padding: 0; }
    .preset[aria-pressed="true"] { border-color: var(--primary-color, #03a9f4); }
    .check { display: flex; align-items: center; gap: 12px; margin: 0;
      min-height: 48px; font-size: 15px; cursor: pointer; }
    .check input { width: 24px; height: 24px; flex: none; }
    .hint { font-size: 12px; color: var(--secondary-text-color, #727272); margin-top: 4px; }
    ha-entity-picker { display: block; }
    .btn { font: inherit; font-size: 15px; font-weight: 600; min-height: 48px;
      padding: 10px 18px; border-radius: 10px; cursor: pointer;
      border: 1px solid var(--divider-color, rgba(0,0,0,.25));
      background: var(--card-background-color, #ffffff);
      color: var(--primary-text-color, #212121); }
    .btn.primary { background: var(--primary-color, #03a9f4);
      border-color: var(--primary-color, #03a9f4); color: #fff; }
    .btn.small { min-height: 44px; padding: 8px 14px; font-size: 14px; }
    .btn.danger { color: #dc2626; }
    .preset-row { display: flex; align-items: center; gap: 10px;
      padding: 8px 0; border-top: 1px solid var(--divider-color, rgba(0,0,0,.12)); }
    .preset-row .preset-name { flex: 1; min-width: 0; font-size: 15px;
      font-weight: 600; overflow-wrap: anywhere; }
    .preset-row .preset-desc { display: block; font-size: 12px; font-weight: 400;
      color: var(--secondary-text-color, #727272); margin-top: 2px; }
    .preset-status { font-size: 13px; min-height: 18px; margin-top: 8px;
      color: var(--secondary-text-color, #727272); }
  `;

  function assistEyesEscapeAttr(value) {
    return String(value === undefined || value === null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;');
  }

  class AssistEyesCardEditor extends HTMLElement {
    constructor() {
      super();
      this.attachShadow({ mode: 'open' });
      this._config = {};
      this._hass = null;
      this._built = false;
      this._lastEmitted = '';
    }

    setConfig(config) {
      this._config = config && typeof config === 'object' ? Object.assign({}, config) : {};
      const key = JSON.stringify(this._config);
      if (!this._built || key !== this._lastEmitted) this._render();
    }

    set hass(hass) {
      this._hass = hass || null;
      this.shadowRoot.querySelectorAll('ha-entity-picker').forEach((picker) => {
        picker.hass = this._hass;
      });
      // Auto language/country follow Home Assistant: if they just
      // changed, redraw the editor in the new language.
      const lang = assistEyesResolveLanguage(
        assistEyesNormalizeConfig(this._config), this._hass);
      if (this._built && lang !== this._renderedLang) this._render();
    }

    get hass() {
      return this._hass;
    }

    _emit(changes, replace) {
      const next = replace
        ? Object.assign({}, changes)
        : Object.assign({}, this._config, changes);
      Object.keys(next).forEach((k) => {
        if (next[k] === '' || next[k] === undefined || next[k] === null) delete next[k];
        if (Array.isArray(next[k]) && next[k].length === 0) delete next[k];
        if (next[k] && typeof next[k] === 'object' && !Array.isArray(next[k]) &&
            Object.keys(next[k]).length === 0) delete next[k];
      });
      if (!next.type) next.type = 'custom:assist-eyes-card';
      this._config = next;
      this._lastEmitted = JSON.stringify(next);
      this.dispatchEvent(
        new CustomEvent('config-changed', {
          detail: { config: next },
          bubbles: true,
          composed: true,
        })
      );
    }

    _render() {
      const cfg = assistEyesNormalizeConfig(this._config);
      this._built = true;
      const esc = assistEyesEscapeAttr;
      const lang = assistEyesResolveLanguage(cfg, this._hass);
      this._renderedLang = lang;
      const t = (key, vars) => assistEyesTranslate(lang, key, vars);
      const countryName = (code) => {
        if (code === 'INTL') return t('international');
        try {
          const dn = new Intl.DisplayNames([ASSIST_EYES_LOCALES[lang] || lang],
            { type: 'region' });
          return dn.of(code) || ASSIST_EYES_COUNTRY_NAMES[code] || code;
        } catch (e) {
          return ASSIST_EYES_COUNTRY_NAMES[code] || code;
        }
      };
      // Re-renders (preset save/load/delete, language change) keep the
      // sections the user had open, tracked by position so a language
      // change does not fold the editor up.
      const openSections = new Set();
      this.shadowRoot.querySelectorAll('details').forEach((d, i) => {
        if (d.hasAttribute('open')) openSections.add(i);
      });
      let sectionIndex = 0;
      const section = (title, body, open) => {
        const i = sectionIndex;
        sectionIndex += 1;
        return '<details' + (open || openSections.has(i) ? ' open' : '') +
          '><summary>' + title +
          '</summary><div class="section-body">' + body + '</div></details>';
      };
      const check = (id, label, checked) =>
        '<label class="check"><input type="checkbox" id="' + id + '"' +
        (checked ? ' checked' : '') + '> ' + label + '</label>';
      const colorRow = (id, label, value) => {
        const hex = /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#38bdf8';
        return '<div class="row"><label>' + label + '</label><div class="inline">' +
          '<input type="color" id="' + id + '-picker" value="' + hex + '">' +
          '<input type="text" id="' + id + '-text" value="' + esc(value) + '"></div></div>';
      };
      const actionRow = (prefix, label, action) =>
        '<div class="row"><label>' + label + '</label>' +
        '<select id="' + prefix + '-action">' +
        [['more-info', t('action_more_info')], ['navigate', t('action_navigate')], ['none', t('action_none')]]
          .map(([v, t]) => '<option value="' + v + '"' +
            (action.action === v ? ' selected' : '') + '>' + t + '</option>')
          .join('') +
        '</select>' +
        '<input type="text" id="' + prefix + '-path" placeholder="/lovelace/voice" ' +
        'style="margin-top:8px" value="' + esc(action.navigation_path || '') + '">' +
        '<div class="hint">' + t('action_path_hint') + '</div></div>';

      const slider = (id, label, min, max, step, value, unit) =>
        '<div class="row"><label>' + label + ': <span id="' + id + '-value">' +
        value + '</span>' + (unit || '') + '</label>' +
        '<input type="range" id="' + id + '" min="' + min + '" max="' + max +
        '" step="' + step + '" value="' + value + '"></div>';
      const textRow = (id, label, value, placeholder, hint) =>
        '<div class="row"><label>' + label + '</label>' +
        '<input type="text" id="' + id + '" placeholder="' + esc(placeholder || '') +
        '" value="' + esc(value) + '">' +
        (hint ? '<div class="hint">' + hint + '</div>' : '') + '</div>';

      const presetButtons = ASSIST_EYES_PRESETS.map(
        (p) =>
          '<button type="button" class="preset" data-color="' + p.value + '" title="' +
          t('colour_' + p.name.toLowerCase()) +
          '" aria-label="' + t('colour_' + p.name.toLowerCase()) +
          '" aria-pressed="' + (cfg.color === p.value) +
          '" style="background:' + (p.value.startsWith('var(') ? 'var(--primary-color,#03a9f4)' : p.value) +
          '"></button>'
      ).join('');

      const languageSection = section(t('sec_language_country'),
        '<div class="row"><label>' + t('language') + '</label>' +
        '<select id="language">' +
        '<option value="auto"' + (cfg.language === 'auto' ? ' selected' : '') +
        '>' + t('language_auto') + '</option>' +
        ASSIST_EYES_LANGUAGES.map((l) =>
          '<option value="' + l.code + '"' +
          (cfg.language === l.code ? ' selected' : '') + '>' + l.name + '</option>'
        ).join('') +
        '</select><div class="hint">' + t('language_hint') + '</div></div>' +
        '<div class="row"><label>' + t('country') + '</label>' +
        '<select id="country">' +
        '<option value="auto"' + (cfg.country === 'auto' ? ' selected' : '') +
        '>' + t('country_auto') + '</option>' +
        ASSIST_EYES_COUNTRIES.map((code) =>
          '<option value="' + code + '"' +
          (cfg.country === code ? ' selected' : '') + '>' +
          esc(countryName(code)) + '</option>'
        ).join('') +
        '</select><div class="hint">' + t('country_hint') + ' ' +
        t('country_hint2') + '</div></div>',
        true);

      const satelliteSection = section(t('sec_satellite'),
        '<div class="row"><label>' + t('satellite') + '</label><div id="entity-slot"></div>' +
        '<div class="hint">' + t('satellite_hint') + '</div></div>' +
        '<div class="row"><label>' + t('extra_satellites') + '</label>' +
        '<input type="text" id="entities" placeholder="assist_satellite.kitchen, assist_satellite.bedroom" value="' +
        esc(cfg.entities.join(', ')) + '">' +
        '<div class="hint">' + t('extra_sat_hint') + '</div></div>',
        true);

      const savedPresetNames = Object.keys(cfg.presets);
      const savedPresetRows = savedPresetNames.length
        ? savedPresetNames.map((name, i) =>
            '<div class="preset-row"><span class="preset-name">' + esc(name) +
            '</span><button type="button" class="btn small" data-preset-load="' + i +
            '">' + t('load') + '</button><button type="button" class="btn small danger" ' +
            'data-preset-delete="' + i + '">' + t('delete') + '</button></div>'
          ).join('')
        : '<div class="hint">' + t('no_presets') + '</div>';
      const builtinName = (p) => {
        const key = {
          Cat: 'preset_cat_name', 'Sleepy Night': 'preset_sleepy_name',
          Party: 'preset_party_name', Minimal: 'preset_minimal_name',
          'Wall Tablet': 'preset_wall_name', Christmas: 'hol_christmas',
        }[p.name];
        return key ? t(key) : p.name;
      };
      const builtinDesc = (p) => {
        const key = 'preset_' + p.name.toLowerCase().replace(/[^a-z]+/g, '_')
          .replace(/^_|_$/g, '').replace('sleepy_night', 'sleepy')
          .replace('wall_tablet', 'wall') + '_desc';
        const text = t(key);
        return text === key ? p.description : text;
      };
      const builtinPresetRows = ASSIST_EYES_BUILTIN_PRESETS.map((p, i) =>
        '<div class="preset-row"><span class="preset-name">' + esc(builtinName(p)) +
        '<span class="preset-desc">' + esc(builtinDesc(p)) + '</span></span>' +
        '<button type="button" class="btn small" data-builtin-load="' + i +
        '">' + t('load') + '</button></div>'
      ).join('');
      const presetsSection = section(t('sec_presets'),
        '<div class="row"><label>' + t('presets_save_label') + '</label>' +
        '<div class="inline"><input type="text" id="preset-name" ' +
        'placeholder="' + esc(t('preset_name_placeholder')) + '" maxlength="' + ASSIST_EYES_PRESET_NAME_MAX + '">' +
        '<button type="button" class="btn primary" id="preset-save">' + t('save') + '</button></div>' +
        '<div class="hint">' + t('presets_hint', { max: ASSIST_EYES_PRESET_MAX }) + '</div>' +
        '<div class="preset-status" id="preset-status" aria-live="polite"></div></div>' +
        '<div class="row"><label>' + t('your_presets') + '</label>' + savedPresetRows + '</div>' +
        '<div class="row"><label>' + t('builtin_presets') + '</label>' + builtinPresetRows +
        '<div class="hint">' + t('presets_load_hint') + '</div></div>',
        true);

      const lookSection = section(t('sec_look'),
        '<div class="row"><label>' + t('eye_style') + '</label><select id="eye_style">' +
        [['round', t('style_round')], ['robot', t('style_robot')],
         ['cat', t('style_cat')], ['sleepy', t('style_sleepy')]]
          .map(([v, txt]) => '<option value="' + v + '"' +
            (cfg.eye_style === v ? ' selected' : '') + '>' + txt + '</option>')
          .join('') +
        '</select></div>' +
        colorRow('color', t('eye_colour'), cfg.color) +
        '<div class="presets" style="margin:-6px 0 14px">' + presetButtons + '</div>' +
        '<div class="row"><label>' + t('glow') + ': <span id="glow-value">' + cfg.glow + '</span></label>' +
        '<input type="range" id="glow" min="0" max="40" step="1" value="' + cfg.glow + '"></div>' +
        '<div class="row"><label>' + t('blink_speed') + ': <span id="blink-value">' + cfg.blink_speed + '×</span></label>' +
        '<input type="range" id="blink_speed" min="0.25" max="3" step="0.25" value="' + cfg.blink_speed + '"></div>' +
        check('look_around', t('look_around'), cfg.look_around) +
        '<div class="row"><label>' + t('size') + '</label><select id="size">' +
        [['auto', t('size_auto')], ['small', t('small')], ['medium', t('medium')],
         ['large', t('large')], ['fill', t('size_fill')]]
          .map(([sz, txt]) => '<option value="' + sz + '"' +
            (cfg.size === sz ? ' selected' : '') + '>' + txt + '</option>')
          .join('') +
        '</select>' +
        '<div class="hint">' + t('size_hint') + '<br>' +
        t('size_detected', {
          device: t('device_' +
            assistEyesClassifyScreen(assistEyesDetectScreen()).deviceClass),
          width: assistEyesClassifyScreen(assistEyesDetectScreen()).width,
          height: assistEyesClassifyScreen(assistEyesDetectScreen()).height,
        }) + '</div></div>' +
        '<div class="row"><label>' + t('background') + '</label><select id="background">' +
        '<option value="card"' + (cfg.background === 'card' ? ' selected' : '') + '>' + t('bg_card') + '</option>' +
        '<option value="transparent"' + (cfg.background === 'transparent' ? ' selected' : '') +
        '>' + t('bg_transparent') + '</option></select></div>' +
        check('dim_when_idle', t('dim_idle'), cfg.dim_when_idle) +
        check('hide_when_idle', t('hide_idle'), cfg.hide_when_idle),
        true);

      const stateColorsSection = section(t('sec_state_colors'),
        check('state_colors', t('state_colors_toggle'), cfg.state_colors) +
        '<div class="hint" style="margin-bottom:12px">' + t('state_colors_hint') + '</div>' +
        colorRow('color_idle', t('idle'), cfg.color_idle) +
        colorRow('color_listening', t('listening'), cfg.color_listening) +
        colorRow('color_processing', t('processing'), cfg.color_processing) +
        colorRow('color_responding', t('responding'), cfg.color_responding) +
        colorRow('color_offline', t('offline'), cfg.color_offline));

      const timerSection = section(t('sec_timer'),
        check('timer_eyes', t('timer_toggle'), cfg.timer_eyes) +
        '<div class="row"><label>' + t('timer_entity') + '</label><div id="timer_entity-slot"></div>' +
        '<div class="hint">' + t('timer_hint') + '</div></div>');

      const musicSection = section(t('sec_music'),
        check('music_eyes', t('music_toggle'), cfg.music_eyes) +
        '<div class="row"><label>' + t('media_player') + '</label><div id="media_player_entity-slot"></div>' +
        '<div class="hint">' + t('music_hint') + '</div></div>');

      const alertSection = section(t('sec_alert'),
        check('alert_eyes', t('alert_toggle'), cfg.alert_eyes) +
        '<div class="row"><label>' + t('alert_entity') + '</label>' +
        '<div id="alert_entity-slot"></div>' +
        '<div class="hint">' + t('alert_hint') + '</div></div>');

      const muteSection = section(t('sec_mute'),
        check('mute_overlay', t('mute_toggle'), cfg.mute_overlay) +
        '<div class="row"><label>' + t('mute_entity') + '</label>' +
        '<div id="mute_entity-slot"></div>' +
        '<div class="hint">' + t('mute_hint') + '</div></div>' +
        check('mute_show_label', t('mute_label_toggle'), cfg.mute_show_label));

      const weatherSection = section(t('sec_weather'),
        check('weather_eyes', t('weather_toggle'), cfg.weather_eyes) +
        '<div class="row"><label>' + t('weather_entity') + '</label><div id="weather_entity-slot"></div>' +
        '<div class="hint">' + t('weather_hint') + '</div></div>' +
        slider('weather_peek_interval', t('peek_every'), 10, 300, 10, cfg.weather_peek_interval, ' ' + t('seconds')) +
        slider('weather_peek_seconds', t('peek_lasts'), 2, 20, 1, cfg.weather_peek_seconds, ' ' + t('seconds')));

      const sleepSection = section(t('sec_sleep'),
        check('auto_sleep', t('sleep_toggle'), cfg.auto_sleep) +
        slider('auto_sleep_minutes', t('sleep_after'), 1, 60, 1, cfg.auto_sleep_minutes, ' ' + t('minutes_idle')) +
        '<div class="hint">' + t('sleep_hint') + '</div>');

      const greetingSection = section(t('sec_greeting'),
        check('arrival_greeting', t('greeting_toggle'), cfg.arrival_greeting) +
        '<div class="row"><label>' + t('greeting_entity') + '</label>' +
        '<div id="greeting_entity-slot"></div>' +
        '<div class="hint">' + t('greeting_hint') + '</div></div>' +
        slider('greeting_seconds', t('greeting_lasts'), 3, 60, 1, cfg.greeting_seconds, ' ' + t('seconds')) +
        textRow('greeting_text', t('greeting_text'), cfg.greeting_text,
          t('greeting') + '!', t('greeting_text_hint')));

      const mouthSection = section(t('sec_mouth'),
        check('show_mouth', t('mouth_toggle'), cfg.show_mouth) +
        check('show_expressions', t('expressions_toggle'), cfg.show_expressions) +
        '<div class="hint">' + t('mouth_hint') + '</div>');

      const clockSection = section(t('sec_clock'),
        check('show_clock', t('clock_toggle'), cfg.show_clock) +
        check('clock_show_date', t('clock_date'), cfg.clock_show_date) +
        check('show_now_playing', t('now_playing_toggle'), cfg.show_now_playing) +
        '<div class="hint">' + t('clock_hint') + '</div>');

      const eventSection = section(t('sec_event'),
        check('event_bridge', t('event_toggle'), cfg.event_bridge) +
        textRow('event_type', t('event_type'), cfg.event_type, 'assist_eyes_message',
          t('event_hint')) +
        slider('event_seconds', t('event_lasts'), 2, 60, 1, cfg.event_seconds, ' ' + t('seconds')));

      const seasonalSection = section(t('sec_holiday'),
        '<div class="row"><label>' + t('holiday_label') + '</label><select id="seasonal_theme">' +
        [['off', t('hol_off')], ['auto', t('hol_auto')]]
          .concat(['christmas', 'new_year', 'valentines', 'st_patricks',
            'easter', 'halloween', 'canada_day', 'thanksgiving', 'birthday',
            'winter', 'summer', 'celebration']
            .map((v) => [v, t('hol_manual', { name: t('hol_' + v) })]))
          .map(([v, txt]) => '<option value="' + v + '"' +
            (cfg.seasonal_theme === v ? ' selected' : '') + '>' + txt + '</option>')
          .join('') +
        '</select>' +
        '<div class="hint">' + t('holiday_hint') + '</div></div>' +
        slider('holiday_lead_days', t('lead_days'),
          0, 30, 1, cfg.holiday_lead_days, ' ' + t('days')) +
        '<div class="hint">' + t('lead_hint') + '</div>');

      const touchSection = section(t('sec_touch'),
        check('follow_pointer', t('follow_toggle'), cfg.follow_pointer) +
        check('pet_eyes', t('pet_toggle'), cfg.pet_eyes) +
        '<div class="hint">' + t('touch_hint') + '</div>');

      const popupSection = section(t('sec_popup'),
        check('popup_mode', t('popup_toggle'), cfg.popup_mode) +
        '<div class="row"><label>' + t('popup_stay') + ': ' +
        '<span id="popup-delay-value">' + cfg.popup_hide_delay + '</span> ' + t('seconds') + '</label>' +
        '<input type="range" id="popup_hide_delay" min="0" max="60" step="1" value="' +
        cfg.popup_hide_delay + '">' +
        '<div class="hint">' + t('popup_hint') + '</div></div>');

      const nightSection = section(t('sec_night'),
        check('night_dim', t('night_toggle'), cfg.night_dim) +
        '<div class="row"><label>' + t('night_start') + '</label>' +
        '<input type="time" id="night_start" value="' + esc(cfg.night_start) + '"></div>' +
        '<div class="row"><label>' + t('night_end') + '</label>' +
        '<input type="time" id="night_end" value="' + esc(cfg.night_end) + '">' +
        '<div class="hint">' + t('night_hint') + '</div></div>' +
        '<div class="row"><label>' + t('night_brightness') + ': ' +
        '<span id="night-level-value">' + cfg.night_dim_level + '</span>%</label>' +
        '<input type="range" id="night_dim_level" min="5" max="100" step="5" value="' +
        cfg.night_dim_level + '"></div>');

      const tapSection = section(t('sec_tap'),
        actionRow('tap', t('tap'), cfg.tap_action) +
        actionRow('hold', t('hold'), cfg.hold_action) +
        actionRow('double_tap', t('double_tap'), cfg.double_tap_action));

      const labelSection = section(t('sec_label'),
        '<div class="row"><label>' + t('label_text') + '</label>' +
        '<input type="text" id="label" value="' + esc(cfg.label) + '"></div>' +
        check('show_label', t('show_label'), cfg.show_label) +
        check('show_room_name', t('show_room'), cfg.show_room_name) +
        check('demo', t('demo_toggle'), cfg.demo));

      this.shadowRoot.innerHTML =
        '<style>' + EDITOR_CSS + '</style>' +
        languageSection + satelliteSection + presetsSection + lookSection +
        stateColorsSection + timerSection +
        musicSection + alertSection + muteSection + weatherSection +
        sleepSection + greetingSection + mouthSection + clockSection +
        eventSection + seasonalSection + popupSection + nightSection +
        touchSection + tapSection + labelSection;

      const $ = (id) => this.shadowRoot.getElementById(id);

      $('language').addEventListener('change', (ev) => {
        this._emit({ language: ev.target.value });
        this._render();
      });
      $('country').addEventListener('change', (ev) => {
        this._emit({ country: ev.target.value });
        this._render();
      });

      // Presets: save / load / delete. Each action re-renders so the
      // list and every control reflect the new config right away.
      const presetStatus = (text) => {
        const el = $('preset-status');
        if (el) el.textContent = text;
      };
      const presetNameInput = $('preset-name');
      if (presetNameInput) {
        presetNameInput.addEventListener('input', () => {
          const clean = assistEyesSanitizePresetName(presetNameInput.value);
          const exists = clean && savedPresetNames.some(
            (n) => n.toLowerCase() === clean.toLowerCase()
          );
          presetStatus(exists ? t('preset_exists', { name: clean }) : '');
        });
        presetNameInput.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter') $('preset-save').click();
        });
      }
      const saveButton = $('preset-save');
      if (saveButton) {
        saveButton.addEventListener('click', () => {
          const clean = assistEyesSanitizePresetName(
            presetNameInput ? presetNameInput.value : ''
          );
          if (!clean) {
            presetStatus(t('preset_name_first'));
            return;
          }
          const existed = savedPresetNames.some(
            (n) => n.toLowerCase() === clean.toLowerCase()
          );
          const next = assistEyesSavePreset(this._config, clean);
          if (!next) {
            presetStatus(t('preset_full', { max: ASSIST_EYES_PRESET_MAX }));
            return;
          }
          this._emit({ presets: next.presets });
          this._render();
          presetStatus(t(existed ? 'preset_replaced' : 'preset_saved',
            { name: clean }));
        });
      }
      this.shadowRoot.querySelectorAll('[data-preset-load]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const name = savedPresetNames[Number(btn.dataset.presetLoad)];
          const next = name && assistEyesApplyPreset(this._config, cfg.presets[name]);
          if (!next) return;
          this._emit(next, true);
          this._render();
          presetStatus(t('preset_loaded', { name }));
        });
      });
      this.shadowRoot.querySelectorAll('[data-preset-delete]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const name = savedPresetNames[Number(btn.dataset.presetDelete)];
          if (!name) return;
          const next = assistEyesDeletePreset(this._config, name);
          this._emit({ presets: next.presets });
          this._render();
          presetStatus(t('preset_deleted', { name }));
        });
      });
      this.shadowRoot.querySelectorAll('[data-builtin-load]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const builtin = ASSIST_EYES_BUILTIN_PRESETS[Number(btn.dataset.builtinLoad)];
          if (!builtin) return;
          const next = assistEyesApplyPreset(this._config, builtin.settings);
          if (!next) return;
          this._emit(next, true);
          this._render();
          presetStatus(t('preset_builtin_loaded',
            { name: builtinName(builtin) }));
        });
      });

      // Entity pickers: native HA picker when available, text field otherwise.
      const pickerSpecs = [
        { slot: 'entity-slot', key: 'entity', label: t('satellite'),
          domains: ['assist_satellite'], value: cfg.entity, placeholder: 'assist_satellite.voice_pe' },
        { slot: 'timer_entity-slot', key: 'timer_entity', label: t('timer_entity'),
          domains: ['timer', 'sensor'], value: cfg.timer_entity, placeholder: 'timer.kitchen' },
        { slot: 'media_player_entity-slot', key: 'media_player_entity', label: t('media_player'),
          domains: ['media_player'], value: cfg.media_player_entity, placeholder: 'media_player.living_room' },
        { slot: 'alert_entity-slot', key: 'alert_entity', label: t('sec_alert'),
          domains: ['binary_sensor', 'sensor'], value: cfg.alert_entity, placeholder: 'binary_sensor.doorbell' },
        { slot: 'mute_entity-slot', key: 'mute_entity', label: t('sec_mute'),
          domains: ['switch', 'binary_sensor', 'input_boolean'], value: cfg.mute_entity, placeholder: 'switch.voice_pe_mute' },
        { slot: 'weather_entity-slot', key: 'weather_entity', label: t('weather_entity'),
          domains: ['weather'], value: cfg.weather_entity, placeholder: 'weather.home' },
        { slot: 'greeting_entity-slot', key: 'greeting_entity', label: t('greeting_entity'),
          domains: ['person', 'device_tracker'], value: cfg.greeting_entity, placeholder: 'person.kris' },
      ];
      pickerSpecs.forEach((spec) => {
        const slot = $(spec.slot);
        if (!slot) return;
        if (customElements.get('ha-entity-picker')) {
          const picker = document.createElement('ha-entity-picker');
          picker.hass = this._hass;
          picker.value = spec.value || '';
          picker.label = spec.label;
          picker.includeDomains = spec.domains;
          picker.allowCustomEntity = true;
          picker.addEventListener('value-changed', (ev) => {
            this._emit({ [spec.key]: (ev.detail && ev.detail.value) || '' });
          });
          slot.appendChild(picker);
        } else {
          const input = document.createElement('input');
          input.type = 'text';
          input.placeholder = spec.placeholder;
          input.value = spec.value || '';
          input.addEventListener('change', () =>
            this._emit({ [spec.key]: input.value.trim() })
          );
          slot.appendChild(input);
        }
      });

      $('entities').addEventListener('change', (ev) =>
        this._emit({ entities: assistEyesNormalizeEntities(ev.target.value) })
      );

      // Colour rows (main + per-state): picker and text stay in sync
      // without a full re-render, so open sections stay open.
      ['color', 'color_idle', 'color_listening', 'color_processing',
       'color_responding', 'color_offline'].forEach((id) => {
        const picker = $(id + '-picker');
        const text = $(id + '-text');
        if (!picker || !text) return;
        picker.addEventListener('input', (ev) => {
          text.value = ev.target.value;
          this._emit({ [id]: ev.target.value });
        });
        text.addEventListener('change', (ev) => {
          const value = ev.target.value.trim();
          if (assistEyesIsValidColor(value)) {
            this._emit({ [id]: value });
          } else {
            ev.target.value = ASSIST_EYES_DEFAULTS[id];
            this._emit({ [id]: ASSIST_EYES_DEFAULTS[id] });
          }
        });
      });
      this.shadowRoot.querySelectorAll('.preset').forEach((btn) => {
        btn.addEventListener('click', () => {
          this._emit({ color: btn.dataset.color });
          this.shadowRoot.querySelectorAll('.preset').forEach((b) =>
            b.setAttribute('aria-pressed', String(b === btn))
          );
          const text = $('color-text');
          if (text) text.value = btn.dataset.color;
          const picker = $('color-picker');
          if (picker && /^#[0-9a-fA-F]{6}$/.test(btn.dataset.color)) {
            picker.value = btn.dataset.color;
          }
        });
      });

      $('glow').addEventListener('input', (ev) => {
        $('glow-value').textContent = ev.target.value;
        this._emit({ glow: assistEyesClampGlow(ev.target.value) });
      });
      $('blink_speed').addEventListener('input', (ev) => {
        $('blink-value').textContent = ev.target.value + '×';
        this._emit({ blink_speed: Number(ev.target.value) });
      });
      $('eye_style').addEventListener('change', (ev) =>
        this._emit({ eye_style: ev.target.value })
      );
      $('size').addEventListener('change', (ev) => this._emit({ size: ev.target.value }));
      $('background').addEventListener('change', (ev) =>
        this._emit({ background: ev.target.value })
      );
      $('label').addEventListener('change', (ev) => this._emit({ label: ev.target.value }));

      $('popup_hide_delay').addEventListener('input', (ev) => {
        $('popup-delay-value').textContent = ev.target.value;
        this._emit({ popup_hide_delay: Number(ev.target.value) });
      });
      $('night_dim_level').addEventListener('input', (ev) => {
        $('night-level-value').textContent = ev.target.value;
        this._emit({ night_dim_level: Number(ev.target.value) });
      });
      ['night_start', 'night_end'].forEach((id) => {
        $(id).addEventListener('change', (ev) => {
          const value = assistEyesNormalizeTime(ev.target.value, ASSIST_EYES_DEFAULTS[id]);
          ev.target.value = value;
          this._emit({ [id]: value });
        });
      });

      ['tap', 'hold', 'double_tap'].forEach((prefix) => {
        const emitAction = () => {
          const action = $(prefix + '-action').value;
          const path = $(prefix + '-path').value.trim();
          const value = action === 'navigate'
            ? { action, navigation_path: path }
            : { action };
          this._emit({ [prefix + '_action']: value });
        };
        $(prefix + '-action').addEventListener('change', emitAction);
        $(prefix + '-path').addEventListener('change', emitAction);
      });

      ['weather_peek_interval', 'weather_peek_seconds', 'auto_sleep_minutes',
       'greeting_seconds', 'event_seconds', 'holiday_lead_days'].forEach((id) => {
        $(id).addEventListener('input', (ev) => {
          $(id + '-value').textContent = ev.target.value;
          this._emit({ [id]: Number(ev.target.value) });
        });
      });
      ['greeting_text', 'event_type'].forEach((id) => {
        $(id).addEventListener('change', (ev) => {
          const value = ev.target.value.trim();
          const normalized = assistEyesNormalizeConfig({ [id]: value })[id];
          ev.target.value = normalized;
          this._emit({ [id]: normalized });
        });
      });
      $('seasonal_theme').addEventListener('change', (ev) =>
        this._emit({ seasonal_theme: ev.target.value })
      );

      ['show_label', 'dim_when_idle', 'hide_when_idle', 'demo', 'look_around',
       'state_colors', 'timer_eyes', 'music_eyes', 'alert_eyes', 'popup_mode',
       'night_dim', 'show_room_name', 'mute_overlay', 'mute_show_label',
       'weather_eyes', 'auto_sleep', 'arrival_greeting', 'show_mouth',
       'show_expressions', 'show_clock', 'clock_show_date', 'show_now_playing',
       'event_bridge', 'follow_pointer', 'pet_eyes'].forEach((id) => {
        $(id).addEventListener('change', (ev) => this._emit({ [id]: ev.target.checked }));
      });
    }
  }

  if (!customElements.get('assist-eyes-card')) {
    customElements.define('assist-eyes-card', AssistEyesCard);
  }
  if (!customElements.get('assist-eyes-card-editor')) {
    customElements.define('assist-eyes-card-editor', AssistEyesCardEditor);
  }

  window.customCards = window.customCards || [];
  if (!window.customCards.some((c) => c.type === 'assist-eyes-card')) {
    window.customCards.push({
      type: 'assist-eyes-card',
      name: 'Assist Eyes',
      description: 'Animated eyes for your voice satellite: idle, listening, thinking, speaking. Optional timer, music, alert, pop-up and night-dim extras.',
      documentationURL: 'https://github.com/krisrice1990-alt/assist-eyes-card',
      preview: true,
    });
  }

  console.info(
    '%c ASSIST-EYES-CARD %c v' + ASSIST_EYES_VERSION + ' ',
    'color:#fff;background:#0284c7;font-weight:700',
    'color:#0284c7;background:#e0f2fe;font-weight:700'
  );
}
