/*
 * Assist Eyes Card
 * A Home Assistant Lovelace card: animated eyes drawn in code (SVG + CSS),
 * driven by an assist_satellite entity. Single file, no external assets.
 * Optional extras (all off by default): timer countdown ring, music
 * equalizer eyes, eye styles, colour per state, full-screen pop-up,
 * alert eyes, night dim, tap/hold/double-tap actions, room name label,
 * mute overlay, weather eyes, auto-sleep, arrival greeting, mouth +
 * expressions, clock + now playing, event bridge, holiday themes,
 * follow-touch gaze, pet-it hearts and saveable settings presets.
 * MIT licence — see LICENSE.
 */
'use strict';

/* ------------------------------------------------------------------ */
/* Pure logic (also exported for Node tests)                           */
/* ------------------------------------------------------------------ */

const ASSIST_EYES_VERSION = '0.2.0';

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
  size: 'medium',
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
  // Saved settings presets: { name: { ...look/behaviour settings } }.
  // Stored in the card config so they travel with the dashboard.
  presets: {},
};

// Holiday / season themes. 'off' and 'auto' are modes, the rest are
// manual picks; auto picks one of them by date (see seasonalThemeForDate).
const ASSIST_EYES_SEASONAL_THEMES = [
  'off', 'auto', 'christmas', 'new_year', 'valentines', 'st_patricks',
  'easter', 'halloween', 'canada_day', 'thanksgiving', 'birthday',
  'winter', 'summer',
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
  small: { stage: 132, cardSize: 3, rows: 3 },
  medium: { stage: 188, cardSize: 4, rows: 4 },
  large: { stage: 264, cardSize: 6, rows: 6 },
};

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

function assistEyesLabelFor(config, state) {
  const cfg = assistEyesNormalizeConfig(config);
  if (cfg.label) return cfg.label;
  return ASSIST_EYES_LABELS[state] || ASSIST_EYES_LABELS[assistEyesNormalizeState(state)] || 'Offline';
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
    label: ASSIST_EYES_WEATHER_LABELS[face] || 'Weather',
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
  const name = assistEyesFriendlyName(cfg.greeting_entity, hass);
  return name ? 'Welcome home, ' + name + '!' : 'Welcome home!';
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

function assistEyesFormatClock(nowMs, showDate) {
  const d = new Date(Number.isFinite(nowMs) ? nowMs : Date.now());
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

// Auto theme for a date. Each holiday has a base window (the holiday
// itself); `leadDays` (0-30, default 7) extends the start earlier, so
// the theme stays on for the whole holiday plus however many lead days
// the user picked. Base windows:
//   Christmas Dec 24-26 · New Year Dec 31-Jan 1 · Valentine's Feb 14 ·
//   St Patrick's Mar 17 · Easter Good Friday-Easter Monday ·
//   Canada Day Jul 1 · Halloween Oct 31 ·
//   Thanksgiving Canada Sat-2nd Mon Oct, US 4th Thu Nov-Sun
// Summer (Jun 21-Aug 31) and Winter (Dec-Feb) are seasons, not holidays:
// lead days do not extend them. Birthday is manual only, and a manual
// pick stays until the user changes it. When windows overlap (big lead
// days), the holiday listed first below wins.
function assistEyesSeasonalThemeForDate(date, leadDays) {
  const d = date instanceof Date ? date : new Date(date);
  if (!Number.isFinite(d.getTime())) return '';
  const lead = Math.round(assistEyesClampNumber(leadDays, 0, 30, 7));
  const dayMs = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const DAY = 86400000;
  const at = (y, m, day) => new Date(y, m - 1, day).getTime();

  // [theme, startMs, endMs, leadApplies] for the years around the date,
  // in priority order.
  const windows = [];
  for (const y of [d.getFullYear() - 1, d.getFullYear(), d.getFullYear() + 1]) {
    const easter = assistEyesEasterSunday(y);
    const easterMs = at(y, easter.month, easter.day);
    const caThanks = assistEyesNthWeekday(y, 10, 1, 2);
    const usThanks = assistEyesNthWeekday(y, 11, 4, 4);
    windows.push(
      ['christmas', at(y, 12, 24), at(y, 12, 26), true],
      ['new_year', at(y, 12, 31), at(y + 1, 1, 1), true],
      ['valentines', at(y, 2, 14), at(y, 2, 14), true],
      ['st_patricks', at(y, 3, 17), at(y, 3, 17), true],
      ['easter', easterMs - 2 * DAY, easterMs + DAY, true],
      ['canada_day', at(y, 7, 1), at(y, 7, 1), true],
      ['halloween', at(y, 10, 31), at(y, 10, 31), true],
      ['thanksgiving', at(y, 10, caThanks - 2), at(y, 10, caThanks), true],
      ['thanksgiving', at(y, 11, usThanks), at(y, 11, usThanks + 3), true],
      ['summer', at(y, 6, 21), at(y, 8, 31), false],
      ['winter', at(y, 12, 1), at(y + 1, 3, 1) - DAY, false]
    );
  }
  // Priority is list order within a year; check themes in that order
  // across all three years so an overlapping window from a neighbouring
  // year (e.g. New Year) cannot beat this year's Christmas.
  const order = ['christmas', 'new_year', 'valentines', 'st_patricks',
    'easter', 'canada_day', 'halloween', 'thanksgiving', 'summer', 'winter'];
  for (const theme of order) {
    for (const [name, start, end, leadApplies] of windows) {
      if (name !== theme) continue;
      const from = leadApplies ? start - lead * DAY : start;
      if (dayMs >= from && dayMs <= end) return theme;
    }
  }
  return '';
}

function assistEyesResolveSeasonal(config, nowMs) {
  const cfg = assistEyesNormalizeConfig(config);
  if (cfg.seasonal_theme === 'off') return '';
  if (cfg.seasonal_theme === 'auto') {
    return assistEyesSeasonalThemeForDate(
      new Date(Number.isFinite(nowMs) ? nowMs : Date.now()),
      cfg.holiday_lead_days
    );
  }
  // Manual pick: stays until the user changes it.
  return cfg.seasonal_theme;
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
  const seasonal = assistEyesResolveSeasonal(cfg, nowMs);

  let label;
  // Event and greeting messages beat even a custom label, or the feature
  // would be invisible. Mute label shows unless something more important
  // is on screen (busy / alert / event / greeting).
  if (eventMsg) label = eventMsg.message || ASSIST_EYES_LABELS.event;
  else if (greeting) label = greeting.label || ASSIST_EYES_LABELS.greeting;
  else if (cfg.label) label = cfg.label;
  else if (alert) label = assistEyesFriendlyName(cfg.alert_entity, hass) || ASSIST_EYES_LABELS.alert;
  else if (weather) label = weather.label;
  else if (muted && cfg.mute_show_label && !busy) label = 'Muted';
  else label = ASSIST_EYES_LABELS[mode] || 'Offline';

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
  else if (seasonal && ASSIST_EYES_SEASONAL_COLORS[seasonal]) {
    color = ASSIST_EYES_SEASONAL_COLORS[seasonal];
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
    clock: cfg.show_clock ? assistEyesFormatClock(nowMs, cfg.clock_show_date) : '',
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
             --blink-duration: 5.4s; width: 100%; max-width: 560px; }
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
    .label { margin-top: 2px; font-size: 15px; font-weight: 500; letter-spacing: .02em;
             color: var(--secondary-text-color, #727272); text-align: center; min-height: 20px; }
    .label.off { display: none; }
    .label.alert { color: #ef4444; font-weight: 700; }
    .timer-text { font-size: 20px; font-weight: 700; text-align: center;
                  font-variant-numeric: tabular-nums; min-height: 0; }
    .timer-text:empty { display: none; }
    .room { font-size: 13px; color: var(--secondary-text-color, #727272);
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
    .clock { font-size: 19px; font-weight: 600; text-align: center;
             font-variant-numeric: tabular-nums; }
    .clock:empty { display: none; }
    .now-playing { max-width: 100%; overflow: hidden; white-space: nowrap;
                   font-size: 14px; color: var(--secondary-text-color, #727272);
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
    .stage[data-season="summer"] .season-summer { display: block; }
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
          <path d="M28 18 Q210 58 392 18" fill="none" stroke="#15803d" stroke-width="7" stroke-linecap="round"></path>
          <g class="season-anim season-twinkle"><circle cx="74" cy="24" r="7" fill="#facc15"></circle><circle cx="346" cy="24" r="7" fill="#38bdf8"></circle></g>
          <g class="season-anim season-twinkle-late"><circle cx="122" cy="36" r="7" fill="#f472b6"></circle><circle cx="298" cy="36" r="7" fill="#4ade80"></circle></g>
          <g>
            <ellipse class="season-shadow" cx="62" cy="204" rx="34" ry="7"></ellipse>
            <rect x="56" y="184" width="12" height="18" rx="3" fill="#92400e"></rect>
            <path d="M62 92 L92 142 H32 Z" fill="#166534"></path>
            <path d="M62 116 L98 168 H26 Z" fill="#15803d"></path>
            <path d="M62 142 L104 194 H20 Z" fill="#16a34a"></path>
            <path d="M62 76 l5 11 12 1 -9 8 3 12 -11-7 -11 7 3-12 -9-8 12-1 Z" fill="#facc15"></path>
            <circle cx="50" cy="140" r="5" fill="#ef4444"></circle><circle cx="76" cy="156" r="5" fill="#facc15"></circle>
            <circle cx="44" cy="176" r="5" fill="#38bdf8"></circle><circle cx="82" cy="182" r="5" fill="#f472b6"></circle>
          </g>
          <g>
            <path d="M148 40 C166 -16 246 -32 310 -10 C342 1 358 20 350 36 C332 18 306 14 286 26 L294 42 Z" fill="url(#ae-grad-red)"></path>
            <path d="M176 24 C210 -8 268 -16 310 -4" fill="none" stroke="#fca5a5" stroke-width="7" stroke-linecap="round" opacity=".65"></path>
            <rect x="140" y="30" width="182" height="27" rx="13.5" fill="url(#ae-grad-pom)" transform="rotate(-3 231 43)"></rect>
            <circle cx="354" cy="36" r="18" fill="url(#ae-grad-pom)"></circle>
            <circle cx="348" cy="30" r="5" fill="#ffffff"></circle>
          </g>
          <g>
            <ellipse class="season-shadow" cx="356" cy="210" rx="32" ry="6"></ellipse>
            <rect x="328" y="172" width="56" height="36" rx="5" fill="url(#ae-grad-red)"></rect>
            <rect x="324" y="160" width="64" height="15" rx="5" fill="#b91c1c"></rect>
            <rect x="350" y="160" width="12" height="48" fill="#facc15"></rect>
            <path d="M356 160 c-18-16-34 2-18 10 c8 4 18-2 18-10 c0 8 10 14 18 10 c16-8 0-26-18-10Z" fill="#fde68a"></path>
          </g>
          <g class="season-anim season-fall-a season-snow-dots"><circle cx="42" cy="66" r="4"></circle><circle cx="382" cy="82" r="4"></circle><circle cx="118" cy="96" r="3"></circle></g>
          <g class="season-anim season-fall-b season-snow-dots"><circle cx="84" cy="52" r="3"></circle><circle cx="336" cy="118" r="3"></circle><circle cx="196" cy="78" r="3"></circle></g>
          <g class="season-anim season-fall-c season-snow-dots"><circle cx="24" cy="124" r="3"></circle><circle cx="398" cy="140" r="3"></circle><circle cx="238" cy="92" r="3"></circle></g>
        </g>
        <g class="season-part season-new_year">
          <g class="season-anim season-twinkle" stroke="#facc15" stroke-width="5" stroke-linecap="round">
            <path d="M62 -18 v-12M62 34 v12M26 8 H14M98 8 h12M37 -9 l-9-9M87 -9 l9-9M37 25 l-9 9M87 25 l9 9"></path>
          </g>
          <circle cx="62" cy="8" r="8" fill="#f472b6"></circle>
          <g class="season-anim season-twinkle-late" stroke="#38bdf8" stroke-width="5" stroke-linecap="round">
            <path d="M358 -14 v-11M358 32 v11M324 9 h-11M392 9 h11M334 -8 l-8-8M382 -8 l8-8M334 26 l-8 8M382 26 l8 8"></path>
          </g>
          <circle cx="358" cy="9" r="7" fill="#facc15"></circle>
          <g>
            <path d="M164 44 L210 -30 L256 44 Z" fill="url(#ae-grad-purple)"></path>
            <path d="M184 12 Q210 24 236 12M174 30 Q210 44 246 30" fill="none" stroke="#facc15" stroke-width="7" stroke-linecap="round"></path>
            <ellipse cx="210" cy="46" rx="52" ry="11" fill="url(#ae-grad-gold)"></ellipse>
            <path d="M210 -48 l6 13 14 2 -10 10 2 14 -12-7 -12 7 2-14 -10-10 14-2 Z" fill="#fde68a"></path>
          </g>
          <path d="M34 92 q18 14 4 30 q-12 14 4 26" fill="none" stroke="#f472b6" stroke-width="6" stroke-linecap="round"></path>
          <path d="M386 92 q-18 14-4 30 q12 14-4 26" fill="none" stroke="#4ade80" stroke-width="6" stroke-linecap="round"></path>
          <g class="season-anim season-fall-a"><rect x="96" y="70" width="14" height="7" rx="2" fill="#f472b6" transform="rotate(24 103 73)"></rect><rect x="310" y="88" width="14" height="7" rx="2" fill="#38bdf8" transform="rotate(-20 317 91)"></rect></g>
          <g class="season-anim season-fall-b"><rect x="140" y="104" width="14" height="7" rx="2" fill="#facc15" transform="rotate(-28 147 107)"></rect><rect x="266" y="66" width="14" height="7" rx="2" fill="#4ade80" transform="rotate(30 273 69)"></rect></g>
          <g class="season-anim season-fall-c"><circle cx="58" cy="150" r="5" fill="#facc15"></circle><circle cx="364" cy="158" r="5" fill="#f472b6"></circle><rect x="204" y="96" width="13" height="7" rx="2" fill="#c4b5fd" transform="rotate(18 210 99)"></rect></g>
        </g>
        <g class="season-part season-valentines">
          <path d="M30 14 Q210 60 390 14" fill="none" stroke="#be185d" stroke-width="5" stroke-linecap="round"></path>
          <g fill="#f472b6">
            <path d="M74 34 C74 22 54 22 54 34 C54 44 74 53 74 58 C74 53 94 44 94 34 C94 22 74 22 74 34Z"></path>
            <path d="M346 34 C346 22 326 22 326 34 C326 44 346 53 346 58 C346 53 366 44 366 34 C366 22 346 22 346 34Z"></path>
          </g>
          <g>
            <path d="M210 42 C210 8 150 2 150 -18 C150 -38 210 -34 210 -14 C210 -34 270 -38 270 -18 C270 2 210 8 210 42Z" fill="url(#ae-grad-pink)"></path>
            <path d="M176 -16 C184 -26 198 -28 204 -20" fill="none" stroke="#fbcfe8" stroke-width="7" stroke-linecap="round"></path>
            <path d="M146 -28 L282 38" stroke="#f59e0b" stroke-width="6" stroke-linecap="round"></path>
            <path d="M282 38 l-24-3 12 12 Z" fill="#fde68a"></path>
            <path d="M146 -28 l-16-8 6 16 M146 -28 l-4-17 14 10" fill="none" stroke="#f472b6" stroke-width="7" stroke-linecap="round"></path>
          </g>
          <g class="season-anim season-bob" fill="#fb7185">
            <path d="M52 128 C52 116 34 116 34 128 C34 138 52 146 52 151 C52 146 70 138 70 128 C70 116 52 116 52 128Z"></path>
            <path d="M368 128 C368 116 350 116 350 128 C350 138 368 146 368 151 C368 146 386 138 386 128 C386 116 368 116 368 128Z"></path>
          </g>
          <g class="season-anim season-twinkle" fill="#fbcfe8">
            <path d="M92 72 l4 10 10 4 -10 4 -4 10 -4-10 -10-4 10-4Z"></path>
            <path d="M328 72 l4 10 10 4 -10 4 -4 10 -4-10 -10-4 10-4Z"></path>
          </g>
          <g class="season-anim season-fall-b" fill="#f9a8d4">
            <path d="M96 150 C96 142 84 142 84 150 C84 157 96 162 96 166 C96 162 108 157 108 150 C108 142 96 142 96 150Z"></path>
            <path d="M324 150 C324 142 312 142 312 150 C312 157 324 162 324 166 C324 162 336 157 336 150 C336 142 324 142 324 150Z"></path>
          </g>
        </g>
        <g class="season-part season-st_patricks">
          <g fill="none" stroke-linecap="round" opacity=".9">
            <path d="M22 74 A76 76 0 0 1 150 20" stroke="#ef4444" stroke-width="9"></path>
            <path d="M34 82 A64 64 0 0 1 142 32" stroke="#f59e0b" stroke-width="9"></path>
            <path d="M46 90 A52 52 0 0 1 134 44" stroke="#22c55e" stroke-width="9"></path>
            <path d="M398 74 A76 76 0 0 0 270 20" stroke="#38bdf8" stroke-width="9"></path>
            <path d="M386 82 A64 64 0 0 0 278 32" stroke="#a78bfa" stroke-width="9"></path>
          </g>
          <g>
            <rect x="156" y="-30" width="108" height="72" rx="10" fill="url(#ae-grad-green)"></rect>
            <rect x="156" y="20" width="108" height="20" fill="#14532d"></rect>
            <rect x="192" y="22" width="36" height="16" rx="3" fill="none" stroke="#facc15" stroke-width="6"></rect>
            <ellipse cx="210" cy="46" rx="92" ry="14" fill="#15803d"></ellipse>
            <ellipse cx="210" cy="42" rx="92" ry="12" fill="#22c55e"></ellipse>
          </g>
          <g class="season-anim season-sway">
            <g fill="#22c55e"><circle cx="58" cy="128" r="16"></circle><circle cx="40" cy="146" r="16"></circle><circle cx="76" cy="146" r="16"></circle></g>
            <path d="M58 152 Q52 176 38 188" fill="none" stroke="#16a34a" stroke-width="6" stroke-linecap="round"></path>
          </g>
          <g>
            <ellipse class="season-shadow" cx="358" cy="210" rx="36" ry="6"></ellipse>
            <path d="M326 168 h64 l-8 38 a10 10 0 0 1-10 8 h-28 a10 10 0 0 1-10-8 Z" fill="url(#ae-grad-dark)"></path>
            <ellipse cx="358" cy="168" rx="34" ry="10" fill="#334155"></ellipse>
            <circle cx="340" cy="160" r="10" fill="#facc15"></circle><circle cx="360" cy="154" r="11" fill="#fde68a"></circle><circle cx="378" cy="162" r="9" fill="#f59e0b"></circle>
          </g>
          <g class="season-anim season-twinkle" fill="#fde68a">
            <path d="M96 74 l4 10 10 4 -10 4 -4 10 -4-10 -10-4 10-4Z"></path>
            <path d="M324 74 l4 10 10 4 -10 4 -4 10 -4-10 -10-4 10-4Z"></path>
          </g>
        </g>
        <g class="season-part season-easter">
          <g>
            <ellipse cx="112" cy="-4" rx="21" ry="44" fill="#f8fafc" transform="rotate(-13 112 -4)"></ellipse>
            <ellipse cx="112" cy="-2" rx="10" ry="30" fill="#f9a8d4" transform="rotate(-13 112 -2)"></ellipse>
            <ellipse cx="312" cy="0" rx="21" ry="44" fill="#f8fafc" transform="rotate(24 312 0)"></ellipse>
            <ellipse cx="312" cy="2" rx="10" ry="30" fill="#f9a8d4" transform="rotate(24 312 2)"></ellipse>
            <path d="M100 50 Q210 16 320 50" fill="none" stroke="#ec4899" stroke-width="11" stroke-linecap="round"></path>
            <circle cx="210" cy="30" r="9" fill="#facc15"></circle>
          </g>
          <g>
            <ellipse class="season-shadow" cx="58" cy="212" rx="30" ry="6"></ellipse>
            <ellipse cx="58" cy="178" rx="27" ry="35" fill="#c4b5fd"></ellipse>
            <path d="M34 170 l12-9 12 9 12-9 12 9" fill="none" stroke="#ec4899" stroke-width="6" stroke-linecap="round"></path>
            <circle cx="46" cy="192" r="5" fill="#facc15"></circle><circle cx="70" cy="192" r="5" fill="#38bdf8"></circle>
          </g>
          <g>
            <ellipse class="season-shadow" cx="362" cy="212" rx="30" ry="6"></ellipse>
            <ellipse cx="362" cy="178" rx="27" ry="35" fill="#6ee7b7"></ellipse>
            <path d="M337 164 h50M335 182 h54M340 200 h44" stroke="#059669" stroke-width="6" stroke-linecap="round"></path>
            <circle cx="362" cy="173" r="5" fill="#fef3c7"></circle>
          </g>
          <g stroke="#22c55e" stroke-width="6" stroke-linecap="round" fill="none">
            <path d="M104 214 q2-22-8-34M120 214 q0-24 10-36M300 214 q-2-22 8-34M316 214 q0-24-10-36"></path>
          </g>
          <g>
            <circle cx="112" cy="176" r="8" fill="#f472b6"></circle><circle cx="308" cy="176" r="8" fill="#facc15"></circle>
            <circle cx="112" cy="176" r="3" fill="#fff7ed"></circle><circle cx="308" cy="176" r="3" fill="#fff7ed"></circle>
          </g>
          <g class="season-anim season-bob">
            <ellipse cx="44" cy="62" rx="19" ry="12" fill="#38bdf8" transform="rotate(-28 44 62)"></ellipse>
            <ellipse cx="80" cy="62" rx="19" ry="12" fill="#f472b6" transform="rotate(28 80 62)"></ellipse>
            <ellipse cx="48" cy="82" rx="14" ry="9" fill="#7dd3fc" transform="rotate(24 48 82)"></ellipse>
            <ellipse cx="76" cy="82" rx="14" ry="9" fill="#f9a8d4" transform="rotate(-24 76 82)"></ellipse>
            <rect x="59" y="50" width="6" height="38" rx="3" fill="#334155"></rect>
          </g>
        </g>
        <g class="season-part season-halloween">
          <path d="M76 -24 A34 34 0 1 0 76 44 A27 27 0 1 1 76 -24Z" fill="#fde68a"></path>
          <g class="season-anim season-twinkle" fill="#e2e8f0">
            <path d="M128 2 l3 8 8 3 -8 3 -3 8 -3-8 -8-3 8-3Z"></path>
            <path d="M330 66 l3 8 8 3 -8 3 -3 8 -3-8 -8-3 8-3Z"></path>
          </g>
          <g>
            <path d="M154 42 Q182 -26 262 -30 Q234 -10 246 16 Q260 34 272 42 Z" fill="url(#ae-grad-purple)"></path>
            <path d="M184 8 Q214 -18 248 -24" fill="none" stroke="#c4b5fd" stroke-width="6" stroke-linecap="round" opacity=".7"></path>
            <ellipse cx="210" cy="46" rx="118" ry="17" fill="url(#ae-grad-dark)"></ellipse>
            <path d="M162 38 Q210 52 260 38 L266 48 Q210 62 156 48Z" fill="#7c3aed"></path>
            <rect x="196" y="40" width="28" height="15" rx="3" fill="none" stroke="#facc15" stroke-width="5"></rect>
          </g>
          <g class="season-anim season-bob" fill="#1e293b">
            <path d="M318 84 q16-16 32-2 q14-14 30 0 q-14 2-22 12 q-8-8-16-8 q-8 0-14 8 q-6-8-10-10Z"></path>
            <circle cx="349" cy="88" r="7"></circle>
          </g>
          <g>
            <ellipse class="season-shadow" cx="62" cy="214" rx="40" ry="7"></ellipse>
            <ellipse cx="62" cy="186" rx="38" ry="30" fill="url(#ae-grad-orange)"></ellipse>
            <path d="M42 162 q-12 24 0 48M82 162 q12 24 0 48M62 156 v60" fill="none" stroke="#c2410c" stroke-width="4" opacity=".65"></path>
            <rect x="56" y="148" width="12" height="15" rx="4" fill="#16a34a" transform="rotate(8 62 155)"></rect>
            <path d="M38 182 l11-9 4 13ZM86 182 l-11-9-4 13Z" fill="#fef08a"></path>
            <path d="M36 198 l10 7 9-8 9 8 9-8 10 7 q-24 12-47 0Z" fill="#fef08a"></path>
          </g>
          <g class="season-anim season-sway">
            <path d="M374 -34 V72" stroke="#94a3b8" stroke-width="3"></path>
            <circle cx="374" cy="84" r="13" fill="#1e293b"></circle><circle cx="374" cy="68" r="8" fill="#334155"></circle>
            <path d="M362 78 l-18-10M362 88 l-20 2M364 96 l-16 12M386 78 l18-10M386 88 l20 2M384 96 l16 12" stroke="#1e293b" stroke-width="5" stroke-linecap="round"></path>
            <circle cx="370" cy="66" r="2.5" fill="#ef4444"></circle><circle cx="378" cy="66" r="2.5" fill="#ef4444"></circle>
          </g>
        </g>
        <g class="season-part season-canada_day">
          <path d="M24 6 Q210 48 396 6" fill="none" stroke="#991b1b" stroke-width="5" stroke-linecap="round"></path>
          <g>
            <path d="M52 8 l30 8 -22 24Z" fill="#ef4444"></path><path d="M96 20 l30 6 -20 26Z" fill="#f8fafc"></path>
            <path d="M294 26 l30-6 -10 32Z" fill="#f8fafc"></path><path d="M338 16 l30-8 -8 32Z" fill="#ef4444"></path>
          </g>
          <g>
            <path d="M210 -38 L220 -14 L244 -26 L236 -6 L262 -2 L244 10 L258 24 L238 24 L240 42 L218 30 L215 58 L205 58 L202 30 L180 42 L182 24 L162 24 L176 10 L158 -2 L184 -6 L176 -26 L200 -14 Z" fill="url(#ae-grad-red)"></path>
            <path d="M210 -20 V56M210 4 L188 -10M210 4 L232 -10M210 24 L182 22M210 24 L238 22" stroke="#fca5a5" stroke-width="3" stroke-linecap="round" opacity=".8"></path>
          </g>
          <g class="season-anim season-sway">
            <path d="M44 92 V168" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"></path>
            <path d="M44 94 h44 v34 h-44Z" fill="#f8fafc"></path>
            <path d="M44 94 h11 v34 h-11ZM77 94 h11 v34 h-11Z" fill="#dc2626"></path>
            <path d="M66 96 L68 101 L73 98 L72 103 L77 104 L73 106 L77 109 L72 109 L73 113 L68 111 L67 117 L65 117 L64 111 L59 113 L60 109 L55 109 L59 106 L55 104 L60 103 L59 98 L64 101 Z" fill="#dc2626"></path>
          </g>
          <g class="season-anim season-bob">
            <path d="M376 92 V168" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"></path>
            <path d="M332 94 h44 v34 h-44Z" fill="#f8fafc"></path>
            <path d="M332 94 h11 v34 h-11ZM365 94 h11 v34 h-11Z" fill="#dc2626"></path>
            <path d="M354 96 L356 101 L361 98 L360 103 L365 104 L361 106 L365 109 L360 109 L361 113 L356 111 L355 117 L353 117 L352 111 L347 113 L348 109 L343 109 L347 106 L343 104 L348 103 L347 98 L352 101 Z" fill="#dc2626"></path>
          </g>
          <g class="season-anim season-twinkle" stroke="#f8fafc" stroke-width="5" stroke-linecap="round">
            <path d="M62 166 v-14M62 196 v14M32 181 H18M92 181 h14M41 160 l-10-10M83 160 l10-10"></path>
          </g>
          <g class="season-anim season-twinkle-late" stroke="#fca5a5" stroke-width="5" stroke-linecap="round">
            <path d="M358 166 v-14M358 196 v14M328 181 h-14M388 181 h14M337 160 l-10-10M379 160 l10-10"></path>
          </g>
          <circle cx="62" cy="181" r="6" fill="#ef4444"></circle><circle cx="358" cy="181" r="6" fill="#f8fafc"></circle>
        </g>
        <g class="season-part season-thanksgiving">
          <g>
            <ellipse cx="150" cy="10" rx="17" ry="46" fill="#b45309" transform="rotate(-52 150 10)"></ellipse>
            <ellipse cx="180" cy="-4" rx="17" ry="48" fill="#dc2626" transform="rotate(-26 180 -4)"></ellipse>
            <ellipse cx="210" cy="-8" rx="17" ry="48" fill="#f59e0b"></ellipse>
            <ellipse cx="240" cy="-4" rx="17" ry="48" fill="#ea580c" transform="rotate(26 240 -4)"></ellipse>
            <ellipse cx="270" cy="10" rx="17" ry="46" fill="#92400e" transform="rotate(52 270 10)"></ellipse>
            <path d="M150 44 L132 -18M180 42 L168 -34M210 40 V-42M240 42 L252 -34M270 44 L288 -18" stroke="#fef3c7" stroke-width="3" opacity=".55"></path>
          </g>
          <g>
            <ellipse class="season-shadow" cx="64" cy="214" rx="40" ry="7"></ellipse>
            <ellipse cx="64" cy="188" rx="38" ry="29" fill="url(#ae-grad-orange)"></ellipse>
            <path d="M44 164 q-12 24 0 48M84 164 q12 24 0 48M64 159 v58" fill="none" stroke="#c2410c" stroke-width="4" opacity=".6"></path>
            <rect x="58" y="150" width="12" height="15" rx="4" fill="#16a34a" transform="rotate(8 64 157)"></rect>
          </g>
          <g stroke="#d97706" stroke-width="5" stroke-linecap="round">
            <path d="M348 214 C344 176 340 140 330 108M366 214 C366 174 368 138 376 104M332 214 C324 182 314 152 300 126"></path>
          </g>
          <g fill="#f59e0b">
            <ellipse cx="328" cy="104" rx="9" ry="18" transform="rotate(-18 328 104)"></ellipse>
            <ellipse cx="378" cy="100" rx="9" ry="18" transform="rotate(14 378 100)"></ellipse>
            <ellipse cx="298" cy="122" rx="8" ry="16" transform="rotate(-28 298 122)"></ellipse>
            <ellipse cx="342" cy="136" rx="8" ry="16" transform="rotate(-12 342 136)"></ellipse>
            <ellipse cx="372" cy="140" rx="8" ry="16" transform="rotate(10 372 140)"></ellipse>
          </g>
          <g class="season-anim season-fall-a"><path d="M40 74 q24-20 38 2 q-22 18-38-2Z" fill="#dc2626"></path><path d="M344 70 q24-20 38 2 q-22 18-38-2Z" fill="#d97706"></path></g>
          <g class="season-anim season-fall-b"><path d="M30 128 q22-18 36 2 q-20 16-36-2Z" fill="#ea580c"></path><path d="M356 132 q22-18 36 2 q-20 16-36-2Z" fill="#b45309"></path></g>
        </g>
        <g class="season-part season-birthday">
          <path d="M24 4 Q210 50 396 4" fill="none" stroke="#64748b" stroke-width="5" stroke-linecap="round"></path>
          <g>
            <path d="M50 4 l32 9 -23 26Z" fill="#38bdf8"></path><path d="M96 16 l32 7 -21 28Z" fill="#facc15"></path>
            <path d="M292 23 l32-7 -11 35Z" fill="#4ade80"></path><path d="M338 13 l32-9 -9 35Z" fill="#f472b6"></path>
          </g>
          <g class="season-anim season-bob">
            <ellipse cx="54" cy="82" rx="27" ry="35" fill="url(#ae-grad-blue)"></ellipse>
            <ellipse cx="44" cy="68" rx="8" ry="15" fill="#e0f2fe" opacity=".75"></ellipse>
            <path d="M54 117 l-7 10 h14Z" fill="#0284c7"></path>
            <path d="M54 127 q-12 18 0 34 q10 14 0 30" fill="none" stroke="#7dd3fc" stroke-width="4"></path>
          </g>
          <g class="season-anim season-sway">
            <ellipse cx="366" cy="88" rx="25" ry="33" fill="url(#ae-grad-gold)"></ellipse>
            <ellipse cx="357" cy="75" rx="7" ry="14" fill="#fef3c7" opacity=".8"></ellipse>
            <path d="M366 121 l-7 10 h14Z" fill="#d97706"></path>
            <path d="M366 131 q12 18 0 34 q-10 14 0 30" fill="none" stroke="#fcd34d" stroke-width="4"></path>
          </g>
          <g>
            <path d="M164 46 L210 -30 L256 46 Z" fill="url(#ae-grad-pink)"></path>
            <path d="M183 12 Q210 25 237 12M173 31 Q210 46 247 31" fill="none" stroke="#facc15" stroke-width="8" stroke-linecap="round"></path>
            <ellipse cx="210" cy="48" rx="52" ry="11" fill="#f472b6"></ellipse>
            <circle cx="210" cy="-34" r="13" fill="url(#ae-grad-blue)"></circle>
          </g>
          <g>
            <ellipse class="season-shadow" cx="210" cy="218" rx="58" ry="7"></ellipse>
            <rect x="164" y="188" width="92" height="28" rx="7" fill="#7c3aed"></rect>
            <rect x="176" y="166" width="68" height="25" rx="7" fill="#ec4899"></rect>
            <path d="M176 166 h68 v10 q-9 12-17 2 q-8 12-17 1 q-9 11-17 0 q-8 10-17-3Z" fill="#fbcfe8"></path>
            <rect x="188" y="140" width="8" height="27" rx="3" fill="#38bdf8"></rect>
            <rect x="206" y="136" width="8" height="31" rx="3" fill="#facc15"></rect>
            <rect x="224" y="140" width="8" height="27" rx="3" fill="#4ade80"></rect>
            <g class="season-anim season-flicker"><ellipse cx="192" cy="132" rx="6" ry="10" fill="#fbbf24"></ellipse><ellipse cx="210" cy="128" rx="6" ry="10" fill="#f59e0b"></ellipse><ellipse cx="228" cy="132" rx="6" ry="10" fill="#fbbf24"></ellipse></g>
          </g>
          <g class="season-anim season-fall-a"><rect x="104" y="76" width="14" height="7" rx="2" fill="#f472b6" transform="rotate(24 111 79)"></rect><rect x="302" y="82" width="14" height="7" rx="2" fill="#38bdf8" transform="rotate(-20 309 85)"></rect></g>
          <g class="season-anim season-fall-c"><rect x="132" y="126" width="14" height="7" rx="2" fill="#facc15" transform="rotate(-26 139 129)"></rect><rect x="276" y="132" width="14" height="7" rx="2" fill="#4ade80" transform="rotate(28 283 135)"></rect></g>
        </g>
        <g class="season-part season-winter">
          <g>
            <path d="M116 44 C116 -18 304 -18 304 44 Z" fill="url(#ae-grad-blue)"></path>
            <path d="M132 18 Q210 -12 288 18M124 34 Q210 4 296 34" fill="none" stroke="#bae6fd" stroke-width="7" stroke-linecap="round" opacity=".8"></path>
            <rect x="106" y="34" width="208" height="27" rx="13.5" fill="#0e7490"></rect>
            <path d="M132 38 v19M162 38 v19M192 38 v19M222 38 v19M252 38 v19M282 38 v19" stroke="#67e8f9" stroke-width="5" stroke-linecap="round"></path>
            <circle cx="210" cy="-24" r="17" fill="url(#ae-grad-pom)"></circle>
          </g>
          <g>
            <rect x="128" y="176" width="164" height="27" rx="13.5" fill="url(#ae-grad-red)"></rect>
            <path d="M156 179 v21M188 179 v21M220 179 v21M252 179 v21" stroke="#f8fafc" stroke-width="7"></path>
            <path d="M258 198 h34 v42 h-34Z" fill="#b91c1c"></path>
            <path d="M262 240 v-14M274 240 v-14M286 240 v-14" stroke="#f8fafc" stroke-width="5" stroke-linecap="round"></path>
          </g>
          <g class="season-anim season-fall-a" stroke="#e0f2fe" stroke-width="4" stroke-linecap="round">
            <path d="M52 62 v28M38 69 l28 14M66 69 L38 83M368 54 v28M354 61 l28 14M382 61 l-28 14"></path>
          </g>
          <g class="season-anim season-fall-b" stroke="#bae6fd" stroke-width="4" stroke-linecap="round">
            <path d="M86 124 v24M74 130 l24 12M98 130 L74 142M334 122 v24M322 128 l24 12M346 128 l-24 12"></path>
          </g>
        </g>
        <g class="season-part season-summer">
          <g class="season-anim season-spin-slow" stroke="#f59e0b" stroke-width="8" stroke-linecap="round">
            <path d="M58 -30 v-8M58 62 v8M12 16 H4M104 16 h8M26 -16 l-6-6M90 -16 l6-6M26 48 l-6 6M90 48 l6 6"></path>
          </g>
          <circle cx="58" cy="16" r="31" fill="url(#ae-grad-gold)"></circle>
          <circle cx="47" cy="5" r="8" fill="#fef3c7" opacity=".8"></circle>
          <g>
            <path d="M366 62 L392 -18" stroke="#94a3b8" stroke-width="6" stroke-linecap="round"></path>
            <path d="M318 8 A52 52 0 0 1 422 8 L396 8 A26 18 0 0 0 370 8 A26 18 0 0 0 344 8Z" fill="url(#ae-grad-red)"></path>
            <path d="M344 8 A26 18 0 0 1 370 8 A52 52 0 0 0 344 -34 A52 52 0 0 0 318 8Z" fill="#f8fafc"></path>
            <path d="M370 8 A26 18 0 0 1 396 8 A52 52 0 0 0 370 -34Z" fill="#f8fafc"></path>
            <circle cx="370" cy="-38" r="6" fill="#facc15"></circle>
          </g>
          <g>
            <path d="M92 96 L34 78M328 96 L386 78" stroke="#0f172a" stroke-width="11" stroke-linecap="round"></path>
            <rect x="88" y="76" width="92" height="58" rx="24" fill="url(#ae-grad-dark)" opacity=".96"></rect>
            <rect x="240" y="76" width="92" height="58" rx="24" fill="url(#ae-grad-dark)" opacity=".96"></rect>
            <rect x="174" y="92" width="72" height="12" rx="6" fill="#0f172a"></rect>
            <path d="M108 126 L146 84M260 126 L298 84" stroke="#e2e8f0" stroke-width="9" stroke-linecap="round" opacity=".55"></path>
          </g>
          <g>
            <ellipse class="season-shadow" cx="356" cy="212" rx="36" ry="6"></ellipse>
            <circle cx="356" cy="178" r="34" fill="#f8fafc"></circle>
            <path d="M356 144 A34 34 0 0 1 386 196 L356 178Z" fill="#ef4444"></path>
            <path d="M356 144 A34 34 0 0 0 326 196 L356 178Z" fill="#38bdf8"></path>
            <path d="M326 196 A34 34 0 0 0 386 196 L356 178Z" fill="#facc15"></path>
            <circle cx="356" cy="178" r="8" fill="#ffffff"></circle>
          </g>
          <g fill="none" stroke="#38bdf8" stroke-width="8" stroke-linecap="round">
            <path d="M18 190 q18-16 36 0 q18 16 36 0 q18-16 36 0"></path>
            <path d="M36 212 q18-16 36 0 q18 16 36 0" opacity=".65"></path>
          </g>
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
      return ASSIST_EYES_SIZES[this._config.size].cardSize;
    }

    getGridOptions() {
      const rows = ASSIST_EYES_SIZES[this._config.size].rows;
      return {
        columns: 12,
        rows,
        min_columns: 6,
        max_columns: 12,
        min_rows: 3,
        max_rows: 8,
      };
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
      this._stageEl.style.maxWidth = this._popupVisible
        ? 'min(92vw, 920px)'
        : cfg.size === 'small' ? '340px' : cfg.size === 'large' ? '680px' : '500px';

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
      // Re-renders (preset save/load/delete) keep the sections the
      // user had open, so the editor does not fold up under them.
      const openSections = new Set();
      this.shadowRoot.querySelectorAll('details[open ] > summary').forEach((s) => {
        openSections.add(s.textContent);
      });

      const section = (title, body, open) =>
        '<details' + (open || openSections.has(title) ? ' open' : '') +
        '><summary>' + title +
        '</summary><div class="section-body">' + body + '</div></details>';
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
        [['more-info', 'More info'], ['navigate', 'Go to dashboard page'], ['none', 'Do nothing']]
          .map(([v, t]) => '<option value="' + v + '"' +
            (action.action === v ? ' selected' : '') + '>' + t + '</option>')
          .join('') +
        '</select>' +
        '<input type="text" id="' + prefix + '-path" placeholder="/lovelace/voice" ' +
        'style="margin-top:8px" value="' + esc(action.navigation_path || '') + '">' +
        '<div class="hint">Path is only used for "Go to dashboard page". ' +
        'It must start with / and stay inside Home Assistant.</div></div>';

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
          '<button type="button" class="preset" data-color="' + p.value + '" title="' + p.name +
          '" aria-label="' + p.name + '" aria-pressed="' + (cfg.color === p.value) +
          '" style="background:' + (p.value.startsWith('var(') ? 'var(--primary-color,#03a9f4)' : p.value) +
          '"></button>'
      ).join('');

      const satelliteSection = section('Voice satellite',
        '<div class="row"><label>Voice satellite</label><div id="entity-slot"></div>' +
        '<div class="hint">Leave empty to auto-find the first assist_satellite.</div></div>' +
        '<div class="row"><label>Extra satellites (comma separated, optional)</label>' +
        '<input type="text" id="entities" placeholder="assist_satellite.kitchen, assist_satellite.bedroom" value="' +
        esc(cfg.entities.join(', ')) + '">' +
        '<div class="hint">Most active satellite wins: speaking, then listening, then thinking.</div></div>',
        true);

      const savedPresetNames = Object.keys(cfg.presets);
      const savedPresetRows = savedPresetNames.length
        ? savedPresetNames.map((name, i) =>
            '<div class="preset-row"><span class="preset-name">' + esc(name) +
            '</span><button type="button" class="btn small" data-preset-load="' + i +
            '">Load</button><button type="button" class="btn small danger" ' +
            'data-preset-delete="' + i + '">Delete</button></div>'
          ).join('')
        : '<div class="hint">No saved presets yet. Set the eyes up how you ' +
          'like them, name it above, and save.</div>';
      const builtinPresetRows = ASSIST_EYES_BUILTIN_PRESETS.map((p, i) =>
        '<div class="preset-row"><span class="preset-name">' + esc(p.name) +
        '<span class="preset-desc">' + esc(p.description) + '</span></span>' +
        '<button type="button" class="btn small" data-builtin-load="' + i +
        '">Load</button></div>'
      ).join('');
      const presetsSection = section('Presets',
        '<div class="row"><label>Save the current settings as a preset</label>' +
        '<div class="inline"><input type="text" id="preset-name" ' +
        'placeholder="e.g. Kitchen night" maxlength="' + ASSIST_EYES_PRESET_NAME_MAX + '">' +
        '<button type="button" class="btn primary" id="preset-save">Save</button></div>' +
        '<div class="hint">Presets are saved inside this card\'s settings, so ' +
        'they travel with your dashboard. Saving with a name you already used ' +
        'replaces that preset. Up to ' + ASSIST_EYES_PRESET_MAX + ' presets.</div>' +
        '<div class="preset-status" id="preset-status" aria-live="polite"></div></div>' +
        '<div class="row"><label>Your presets</label>' + savedPresetRows + '</div>' +
        '<div class="row"><label>Built-in presets</label>' + builtinPresetRows +
        '<div class="hint">One tap loads a built-in. Loading any preset changes ' +
        'the look and behaviour only — your satellite and entity picks, your ' +
        'saved presets and demo mode stay as they are. Tweak a built-in, then ' +
        'save it under your own name.</div></div>',
        true);

      const lookSection = section('Look',
        '<div class="row"><label>Eye style</label><select id="eye_style">' +
        [['round', 'Round'], ['robot', 'Robot ring'], ['cat', 'Cat'], ['sleepy', 'Sleepy']]
          .map(([v, t]) => '<option value="' + v + '"' +
            (cfg.eye_style === v ? ' selected' : '') + '>' + t + '</option>')
          .join('') +
        '</select></div>' +
        colorRow('color', 'Eye colour', cfg.color) +
        '<div class="presets" style="margin:-6px 0 14px">' + presetButtons + '</div>' +
        '<div class="row"><label>Glow: <span id="glow-value">' + cfg.glow + '</span></label>' +
        '<input type="range" id="glow" min="0" max="40" step="1" value="' + cfg.glow + '"></div>' +
        '<div class="row"><label>Blink speed: <span id="blink-value">' + cfg.blink_speed + '×</span></label>' +
        '<input type="range" id="blink_speed" min="0.25" max="3" step="0.25" value="' + cfg.blink_speed + '"></div>' +
        check('look_around', 'Look around when idle', cfg.look_around) +
        '<div class="row"><label>Size</label><select id="size">' +
        ['small', 'medium', 'large']
          .map((s) => '<option value="' + s + '"' + (cfg.size === s ? ' selected' : '') + '>' +
            s[0].toUpperCase() + s.slice(1) + '</option>')
          .join('') +
        '</select></div>' +
        '<div class="row"><label>Background</label><select id="background">' +
        '<option value="card"' + (cfg.background === 'card' ? ' selected' : '') + '>Card</option>' +
        '<option value="transparent"' + (cfg.background === 'transparent' ? ' selected' : '') +
        '>Transparent</option></select></div>' +
        check('dim_when_idle', 'Dim when idle', cfg.dim_when_idle) +
        check('hide_when_idle', 'Hide when idle', cfg.hide_when_idle),
        true);

      const stateColorsSection = section('Colour per state',
        check('state_colors', 'Use a different colour for each state', cfg.state_colors) +
        '<div class="hint" style="margin-bottom:12px">Off = the one eye colour above ' +
        '(grey when offline).</div>' +
        colorRow('color_idle', 'Idle', cfg.color_idle) +
        colorRow('color_listening', 'Listening', cfg.color_listening) +
        colorRow('color_processing', 'Thinking', cfg.color_processing) +
        colorRow('color_responding', 'Speaking', cfg.color_responding) +
        colorRow('color_offline', 'Offline', cfg.color_offline));

      const timerSection = section('Timer eyes',
        check('timer_eyes', 'Show countdown ring + time left for timers', cfg.timer_eyes) +
        '<div class="row"><label>Timer entity</label><div id="timer_entity-slot"></div>' +
        '<div class="hint">Leave empty to auto-find: an active timer, or a voice ' +
        'satellite Timer list entity (Home Assistant 2026.12).</div></div>');

      const musicSection = section('Music eyes',
        check('music_eyes', 'Dance with equalizer bars while music plays', cfg.music_eyes) +
        '<div class="row"><label>Media player</label><div id="media_player_entity-slot"></div>' +
        '<div class="hint">Only while the satellite is idle — voice always wins.</div></div>');

      const alertSection = section('Alert eyes',
        check('alert_eyes', 'Flash red when an alert entity is on', cfg.alert_eyes) +
        '<div class="row"><label>Alert entity (doorbell, motion, alarm…)</label>' +
        '<div id="alert_entity-slot"></div>' +
        '<div class="hint">Shows the entity name. Listening/thinking/speaking still win; ' +
        'alert beats music and idle.</div></div>');

      const muteSection = section('Mute overlay',
        check('mute_overlay', 'Show muted slash + badge when the mic is muted', cfg.mute_overlay) +
        '<div class="row"><label>Mute entity (switch / binary sensor / input boolean)</label>' +
        '<div id="mute_entity-slot"></div>' +
        '<div class="hint">On = muted. Shows over any satellite state.</div></div>' +
        check('mute_show_label', 'Show "Muted" label', cfg.mute_show_label));

      const weatherSection = section('Weather eyes',
        check('weather_eyes', 'Peek at the weather while idle', cfg.weather_eyes) +
        '<div class="row"><label>Weather entity</label><div id="weather_entity-slot"></div>' +
        '<div class="hint">Sun / moon / cloud / rain / snow / storm / fog / wind faces. ' +
        'Voice, alert and music always win.</div></div>' +
        slider('weather_peek_interval', 'Peek every', 10, 300, 10, cfg.weather_peek_interval, ' seconds') +
        slider('weather_peek_seconds', 'Peek lasts', 2, 20, 1, cfg.weather_peek_seconds, ' seconds'));

      const sleepSection = section('Auto-sleep',
        check('auto_sleep', 'Doze off after long idle', cfg.auto_sleep) +
        slider('auto_sleep_minutes', 'Sleep after', 1, 60, 1, cfg.auto_sleep_minutes, ' minutes idle') +
        '<div class="hint">Droopy lids, slow breathing, Z. Wakes on satellite ' +
        'activity, alert, event or tap. Never in demo mode.</div>');

      const greetingSection = section('Arrival greeting',
        check('arrival_greeting', 'Happy eyes when someone comes home', cfg.arrival_greeting) +
        '<div class="row"><label>Person / device tracker</label>' +
        '<div id="greeting_entity-slot"></div>' +
        '<div class="hint">Greets on the change to home — not on first load.</div></div>' +
        slider('greeting_seconds', 'Greeting lasts', 3, 60, 1, cfg.greeting_seconds, ' seconds') +
        textRow('greeting_text', 'Greeting text (optional)', cfg.greeting_text,
          'Welcome home!', 'Empty = "Welcome home, <name>!"'));

      const mouthSection = section('Mouth & expressions',
        check('show_mouth', 'Show a mouth (smile, talking, sad, flat)', cfg.show_mouth) +
        check('show_expressions', 'Show expression brows (happy / alert / sad)', cfg.show_expressions) +
        '<div class="hint">The speaking mouth already shows while responding; ' +
        'these add the rest of the face.</div>');

      const clockSection = section('Clock & song title',
        check('show_clock', 'Show the time under the eyes', cfg.show_clock) +
        check('clock_show_date', 'Include the date', cfg.clock_show_date) +
        check('show_now_playing', 'Show song title + artist while playing', cfg.show_now_playing) +
        '<div class="hint">Song title uses the Music eyes media player. ' +
        'Long titles scroll (unless reduced motion is on).</div>');

      const eventSection = section('Event bridge',
        check('event_bridge', 'Let automations put a message on the eyes', cfg.event_bridge) +
        textRow('event_type', 'Event type', cfg.event_type, 'assist_eyes_message',
          'Fire this event from an automation with message / expression / color data. ' +
          'See the README example.') +
        slider('event_seconds', 'Message lasts', 2, 60, 1, cfg.event_seconds, ' seconds'));

      const seasonalSection = section('Holiday theme',
        '<div class="row"><label>Holiday theme</label><select id="seasonal_theme">' +
        [['off', 'Off'], ['auto', 'Auto — changes automatically on each holiday'],
         ['christmas', 'Christmas (manual)'],
         ['new_year', 'New Year (manual)'], ['valentines', "Valentine's (manual)"],
         ['st_patricks', "St Patrick's (manual)"], ['easter', 'Easter (manual)'],
         ['halloween', 'Halloween (manual)'], ['canada_day', 'Canada Day (manual)'],
         ['thanksgiving', 'Thanksgiving (manual)'], ['birthday', 'Birthday (manual)'],
         ['winter', 'Winter snow (manual)'], ['summer', 'Summer sun (manual)']]
          .map(([v, t]) => '<option value="' + v + '"' +
            (cfg.seasonal_theme === v ? ' selected' : '') + '>' + t + '</option>')
          .join('') +
        '</select>' +
        '<div class="hint">Off = normal eyes (the default). Auto = the theme ' +
        'changes automatically on each holiday, stays on for the whole holiday, ' +
        'then goes back to your own colour/style/settings exactly as you set them. ' +
        'Or pick any single holiday yourself — a manual pick stays until you ' +
        'change it. Birthday is manual only.</div></div>' +
        slider('holiday_lead_days', 'Auto: start this many days before each holiday',
          0, 30, 1, cfg.holiday_lead_days, ' days') +
        '<div class="hint">0 = only on the holiday itself. ' +
        '7 = a week of build-up (the default). 30 = a whole month.</div>');

      const touchSection = section('Touch',
        check('follow_pointer', 'Eyes follow your finger / cursor', cfg.follow_pointer) +
        check('pet_eyes', 'Pet it: tap for happy blink + hearts', cfg.pet_eyes) +
        '<div class="hint">Petting happens in addition to the tap action below — ' +
        'your tap / hold / double-tap actions still run.</div>');

      const popupSection = section('Pop-up mode',
        check('popup_mode', 'Go full screen when the satellite wakes', cfg.popup_mode) +
        '<div class="row"><label>Stay up after it goes idle: ' +
        '<span id="popup-delay-value">' + cfg.popup_hide_delay + '</span> seconds</label>' +
        '<input type="range" id="popup_hide_delay" min="0" max="60" step="1" value="' +
        cfg.popup_hide_delay + '">' +
        '<div class="hint">For wall tablets. The overlay only shows while the satellite ' +
        'is listening, thinking or speaking, plus this delay.</div></div>');

      const nightSection = section('Night dim',
        check('night_dim', 'Dim the eyes at night', cfg.night_dim) +
        '<div class="row"><label>Night starts</label>' +
        '<input type="time" id="night_start" value="' + esc(cfg.night_start) + '"></div>' +
        '<div class="row"><label>Night ends</label>' +
        '<input type="time" id="night_end" value="' + esc(cfg.night_end) + '">' +
        '<div class="hint">Overnight windows work, e.g. 22:00 to 07:00.</div></div>' +
        '<div class="row"><label>Night brightness: ' +
        '<span id="night-level-value">' + cfg.night_dim_level + '</span>%</label>' +
        '<input type="range" id="night_dim_level" min="5" max="100" step="5" value="' +
        cfg.night_dim_level + '"></div>');

      const tapSection = section('Tap actions',
        actionRow('tap', 'Tap', cfg.tap_action) +
        actionRow('hold', 'Hold (long press)', cfg.hold_action) +
        actionRow('double_tap', 'Double tap', cfg.double_tap_action));

      const labelSection = section('Label & demo',
        '<div class="row"><label>Label text (optional, overrides state label)</label>' +
        '<input type="text" id="label" value="' + esc(cfg.label) + '"></div>' +
        check('show_label', 'Show label', cfg.show_label) +
        check('show_room_name', 'Show room name (active satellite)', cfg.show_room_name) +
        check('demo', 'Demo mode (cycles states, ignores satellite)', cfg.demo));

      this.shadowRoot.innerHTML =
        '<style>' + EDITOR_CSS + '</style>' +
        satelliteSection + presetsSection + lookSection + stateColorsSection + timerSection +
        musicSection + alertSection + muteSection + weatherSection +
        sleepSection + greetingSection + mouthSection + clockSection +
        eventSection + seasonalSection + popupSection + nightSection +
        touchSection + tapSection + labelSection;

      const $ = (id) => this.shadowRoot.getElementById(id);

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
          presetStatus(exists
            ? '"' + clean + '" already exists — Save will replace it.'
            : '');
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
            presetStatus('Give the preset a name first.');
            return;
          }
          const existed = savedPresetNames.some(
            (n) => n.toLowerCase() === clean.toLowerCase()
          );
          const next = assistEyesSavePreset(this._config, clean);
          if (!next) {
            presetStatus('Preset list is full (' + ASSIST_EYES_PRESET_MAX +
              '). Delete one, or save over an existing name.');
            return;
          }
          this._emit({ presets: next.presets });
          this._render();
          presetStatus((existed ? 'Replaced "' : 'Saved "') + clean + '".');
        });
      }
      this.shadowRoot.querySelectorAll('[data-preset-load]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const name = savedPresetNames[Number(btn.dataset.presetLoad)];
          const next = name && assistEyesApplyPreset(this._config, cfg.presets[name]);
          if (!next) return;
          this._emit(next, true);
          this._render();
          presetStatus('Loaded "' + name + '".');
        });
      });
      this.shadowRoot.querySelectorAll('[data-preset-delete]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const name = savedPresetNames[Number(btn.dataset.presetDelete)];
          if (!name) return;
          const next = assistEyesDeletePreset(this._config, name);
          this._emit({ presets: next.presets });
          this._render();
          presetStatus('Deleted "' + name + '".');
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
          presetStatus('Loaded built-in "' + builtin.name +
            '". Tweak it, then save it under your own name.');
        });
      });

      // Entity pickers: native HA picker when available, text field otherwise.
      const pickerSpecs = [
        { slot: 'entity-slot', key: 'entity', label: 'Voice satellite',
          domains: ['assist_satellite'], value: cfg.entity, placeholder: 'assist_satellite.voice_pe' },
        { slot: 'timer_entity-slot', key: 'timer_entity', label: 'Timer entity',
          domains: ['timer', 'sensor'], value: cfg.timer_entity, placeholder: 'timer.kitchen' },
        { slot: 'media_player_entity-slot', key: 'media_player_entity', label: 'Media player',
          domains: ['media_player'], value: cfg.media_player_entity, placeholder: 'media_player.living_room' },
        { slot: 'alert_entity-slot', key: 'alert_entity', label: 'Alert entity',
          domains: ['binary_sensor', 'sensor'], value: cfg.alert_entity, placeholder: 'binary_sensor.doorbell' },
        { slot: 'mute_entity-slot', key: 'mute_entity', label: 'Mute entity',
          domains: ['switch', 'binary_sensor', 'input_boolean'], value: cfg.mute_entity, placeholder: 'switch.voice_pe_mute' },
        { slot: 'weather_entity-slot', key: 'weather_entity', label: 'Weather entity',
          domains: ['weather'], value: cfg.weather_entity, placeholder: 'weather.home' },
        { slot: 'greeting_entity-slot', key: 'greeting_entity', label: 'Person / device tracker',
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
