/*
 * Assist Eyes Card
 * A Home Assistant Lovelace card: animated eyes drawn in code (SVG + CSS),
 * driven by an assist_satellite entity. Single file, no external assets.
 * MIT licence — see LICENSE.
 */
'use strict';

/* ------------------------------------------------------------------ */
/* Pure logic (also exported for Node tests)                           */
/* ------------------------------------------------------------------ */

const ASSIST_EYES_VERSION = '0.1.0';

const ASSIST_EYES_STATES = ['idle', 'listening', 'processing', 'responding', 'unavailable'];

// Higher wins when several satellites are configured.
const ASSIST_EYES_PRIORITY = {
  unavailable: 0,
  idle: 1,
  processing: 2,
  listening: 3,
  responding: 4,
};

const ASSIST_EYES_LABELS = {
  idle: 'Idle',
  listening: 'Listening',
  processing: 'Thinking',
  responding: 'Speaking',
  unavailable: 'Offline',
};

const ASSIST_EYES_PRESETS = [
  { name: 'Blue', value: '#38bdf8' },
  { name: 'Purple', value: '#a78bfa' },
  { name: 'Light', value: '#e5e7eb' },
  { name: 'Sepia', value: '#d6a35c' },
  { name: 'Green', value: '#4ade80' },
  { name: 'Theme', value: 'var(--primary-color)' },
];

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
};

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

function assistEyesClampGlow(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return ASSIST_EYES_DEFAULTS.glow;
  return Math.min(40, Math.max(0, Math.round(n)));
}

function assistEyesBool(value, fallback) {
  if (typeof value === 'boolean') return value;
  if (value === 'true') return true;
  if (value === 'false') return false;
  return fallback;
}

function assistEyesNormalizeEntities(value) {
  const out = [];
  const push = (item) => {
    if (typeof item !== 'string') return;
    const id = item.trim();
    if (/^[a-z_]+\.[a-z0-9_]+$/i.test(id) && !out.includes(id)) out.push(id);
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

function assistEyesNormalizeTapAction(value) {
  if (typeof value === 'string') {
    return ['more-info', 'none'].includes(value)
      ? { action: value }
      : { action: 'more-info' };
  }
  if (value && typeof value === 'object' && typeof value.action === 'string') {
    if (['more-info', 'none'].includes(value.action)) {
      return { action: value.action };
    }
    if (value.action === 'navigate') {
      // A navigate action with an unsafe/missing path does nothing on tap
      // rather than falling through to a surprise more-info dialog.
      return assistEyesIsSafeNavigationPath(value.navigation_path)
        ? { action: 'navigate', navigation_path: value.navigation_path.trim() }
        : { action: 'none' };
    }
  }
  return { action: 'more-info' };
}

function assistEyesNormalizeConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const cfg = Object.assign({}, ASSIST_EYES_DEFAULTS, src);
  cfg.entity = typeof src.entity === 'string' ? src.entity.trim() : '';
  cfg.entities = assistEyesNormalizeEntities(src.entities);
  cfg.color = assistEyesIsValidColor(src.color) ? src.color.trim() : ASSIST_EYES_DEFAULTS.color;
  cfg.glow = assistEyesClampGlow(src.glow === undefined ? ASSIST_EYES_DEFAULTS.glow : src.glow);
  cfg.size = Object.prototype.hasOwnProperty.call(ASSIST_EYES_SIZES, src.size)
    ? src.size
    : ASSIST_EYES_DEFAULTS.size;
  cfg.background = src.background === 'transparent' ? 'transparent' : 'card';
  cfg.hide_when_idle = assistEyesBool(src.hide_when_idle, ASSIST_EYES_DEFAULTS.hide_when_idle);
  cfg.dim_when_idle = assistEyesBool(src.dim_when_idle, ASSIST_EYES_DEFAULTS.dim_when_idle);
  cfg.show_label = assistEyesBool(src.show_label, ASSIST_EYES_DEFAULTS.show_label);
  cfg.label = typeof src.label === 'string' ? src.label.slice(0, 80) : '';
  cfg.demo = assistEyesBool(src.demo, ASSIST_EYES_DEFAULTS.demo);
  cfg.tap_action = assistEyesNormalizeTapAction(src.tap_action);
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

function assistEyesFindSatellite(hass) {
  const states = hass && hass.states && typeof hass.states === 'object' ? hass.states : {};
  const ids = Object.keys(states)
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
  const states = hass && hass.states && typeof hass.states === 'object' ? hass.states : {};
  const values = ids.map((id) => (states[id] ? states[id].state : undefined));
  return {
    entityId: ids.length ? ids[0] : '',
    entityIds: ids,
    state: ids.length ? assistEyesPickState(values) : 'unavailable',
  };
}

function assistEyesLabelFor(config, state) {
  const cfg = assistEyesNormalizeConfig(config);
  if (cfg.label) return cfg.label;
  return ASSIST_EYES_LABELS[assistEyesNormalizeState(state)] || 'Offline';
}

// hide_when_idle collapses the whole card (host element included) so no
// blank cell is left in the dashboard grid.
function assistEyesIsHidden(config, state) {
  const cfg = assistEyesNormalizeConfig(config);
  return cfg.hide_when_idle && assistEyesNormalizeState(state) === 'idle';
}

const AssistEyesLogic = {
  version: ASSIST_EYES_VERSION,
  states: ASSIST_EYES_STATES,
  priority: ASSIST_EYES_PRIORITY,
  labels: ASSIST_EYES_LABELS,
  presets: ASSIST_EYES_PRESETS,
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
  labelFor: assistEyesLabelFor,
  isSafeNavigationPath: assistEyesIsSafeNavigationPath,
  normalizeTapAction: assistEyesNormalizeTapAction,
  isHidden: assistEyesIsHidden,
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
    .wrap { display: flex; flex-direction: column; align-items: center; justify-content: center;
            padding: 12px 8px 10px; box-sizing: border-box; height: 100%; }
    .stage { --eye-user: #38bdf8; --eye: var(--eye-user); --glow: 12px; width: 100%; max-width: 560px; }
    .stage[data-state="unavailable"] { --eye: #aeb9c6; }
    svg { display: block; width: 100%; height: auto; }
    .eyes { filter: drop-shadow(0 0 var(--glow) var(--eye)); transition: opacity .4s ease; }
    .stage.dim[data-state="idle"] .eyes { opacity: .6; }
    .eye, .blink, .pupil, .ring, .dot, .eyes, .mouth {
      transform-box: fill-box; transform-origin: center;
    }
    .eye-shape { fill: var(--eye); }
    .pupil-shape { fill: rgba(8, 15, 30, .55); }
    .highlight { fill: rgba(255,255,255,.9); }
    .ring { fill: none; stroke: var(--eye); stroke-width: 3; opacity: 0; }
    .dot { fill: var(--eye); opacity: 0;
           filter: drop-shadow(0 0 7px var(--eye)); }
    .mouth { fill: none; stroke: var(--eye); stroke-width: 7; stroke-linecap: round; opacity: 0;
             transition: opacity .25s ease; }
    .label { margin-top: 2px; font-size: 15px; font-weight: 500; letter-spacing: .02em;
             color: var(--secondary-text-color, #727272); text-align: center; min-height: 20px; }
    .label.off { display: none; }

    /* idle: slow blink + look around */
    .stage[data-state="idle"] .blink { animation: ae-blink 5.4s ease-in-out infinite; }
    .stage[data-state="idle"] .pupil { animation: ae-wander 9s ease-in-out infinite; }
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

    .eye { transition: transform .3s ease; }
    .paused *, .paused { animation-play-state: paused !important; }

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
    @media (prefers-reduced-motion: reduce) {
      .stage *, .stage { animation: none !important; transition: none !important; }
      .stage[data-state="processing"] .dot { opacity: .9; }
    }
  `;

  const EYE_SVG = `
    <svg viewBox="0 0 420 224" aria-hidden="true" focusable="false">
      <circle class="ring ring1" cx="210" cy="108" r="96"></circle>
      <circle class="ring ring2" cx="210" cy="108" r="96"></circle>
      <circle class="dot dot1" cx="172" cy="28" r="11"></circle>
      <circle class="dot dot2" cx="210" cy="28" r="11"></circle>
      <circle class="dot dot3" cx="248" cy="28" r="11"></circle>
      <g class="eyes">
        <g class="eye eye-left"><g class="blink">
          <rect class="eye-shape" x="102" y="52" width="66" height="114" rx="33"></rect>
          <g class="pupil">
            <circle class="pupil-shape" cx="135" cy="102" r="15"></circle>
            <circle class="highlight" cx="147" cy="83" r="7"></circle>
          </g>
        </g></g>
        <g class="eye eye-right"><g class="blink">
          <rect class="eye-shape" x="252" y="52" width="66" height="114" rx="33"></rect>
          <g class="pupil">
            <circle class="pupil-shape" cx="285" cy="102" r="15"></circle>
            <circle class="highlight" cx="297" cy="83" r="7"></circle>
          </g>
        </g></g>
        <path class="mouth" d="M 182 196 Q 210 212 238 196"></path>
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
      this._syncDemo();
      this._update(true);
    }

    set hass(hass) {
      this._hass = hass || null;
      if (!this._config.demo) this._update(false);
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
      this._updatePaused();
    }

    disconnectedCallback() {
      document.removeEventListener('visibilitychange', this._onVisibility);
      if (this._observer) this._observer.disconnect();
      this._stopDemo();
    }

    _build() {
      this.shadowRoot.innerHTML =
        '<style>' + CARD_CSS + '</style>' +
        '<ha-card id="card" role="img" aria-label="Assist Eyes: Offline">' +
        '<div class="wrap"><div class="stage" id="stage" data-state="unavailable">' +
        EYE_SVG +
        '</div><div class="label" id="label">Offline</div></div></ha-card>';
      this._cardEl = this.shadowRoot.getElementById('card');
      this._stageEl = this.shadowRoot.getElementById('stage');
      this._labelEl = this.shadowRoot.getElementById('label');
      this._cardEl.addEventListener('click', () => this._handleTap());
    }

    _syncDemo() {
      if (this._config.demo && this.isConnected) {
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

    _updatePaused() {
      // A host collapsed by hide_when_idle reports as not intersecting;
      // that must not pause the demo cycle or it could never come back.
      const paused = document.hidden || (!this._visible && !this._hostHidden);
      if (this._stageEl) this._stageEl.classList.toggle('paused', paused);
      if (paused) this._stopDemo();
      else this._syncDemo();
    }

    _currentState() {
      if (this._config.demo) {
        return { state: ASSIST_EYES_STATES[this._demoIndex], entityId: this._config.entity || '' };
      }
      const resolved = assistEyesResolveState(this._config, this._hass);
      return { state: resolved.state, entityId: resolved.entityId };
    }

    _update(force) {
      if (!this._stageEl) return;
      const cfg = this._config;
      const { state, entityId } = this._currentState();
      const label = assistEyesLabelFor(cfg, state);
      const key = [
        state, entityId, cfg.color, cfg.glow, cfg.size, cfg.background,
        cfg.hide_when_idle, cfg.dim_when_idle, cfg.show_label, label,
      ].join('|');
      if (!force && key === this._renderKey) return;
      this._renderKey = key;
      this._state = state;
      this._entityId = entityId;

      this._stageEl.dataset.state = state;
      this._stageEl.classList.toggle('dim', cfg.dim_when_idle);
      this._stageEl.style.setProperty('--eye-user', cfg.color);
      this._stageEl.style.setProperty('--glow', cfg.glow + 'px');
      this._stageEl.style.maxWidth =
        cfg.size === 'small' ? '340px' : cfg.size === 'large' ? '680px' : '500px';

      this._cardEl.classList.toggle('transparent', cfg.background === 'transparent');
      const hidden = assistEyesIsHidden(cfg, state);
      this._cardEl.classList.toggle('hidden', hidden);
      // Collapse the host too, so the dashboard grid gets no blank cell.
      this._hostHidden = hidden;
      this.style.display = hidden ? 'none' : '';
      if (hidden) this.setAttribute('aria-hidden', 'true');
      else this.removeAttribute('aria-hidden');
      this._cardEl.setAttribute('aria-label', 'Assist Eyes: ' + label);
      this._cardEl.style.cursor =
        cfg.tap_action.action === 'none' ? 'default' : 'pointer';

      this._labelEl.textContent = label;
      this._labelEl.classList.toggle('off', !cfg.show_label);
    }

    _handleTap() {
      const action = this._config.tap_action;
      if (action.action === 'none') return;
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
    .row { margin: 0 0 14px; }
    label { display: block; font-size: 13px; font-weight: 500; margin: 0 0 6px;
            color: var(--secondary-text-color, #727272); }
    input[type="text"], select {
      width: 100%; box-sizing: border-box; padding: 9px 10px; font-size: 14px;
      color: var(--primary-text-color, #212121);
      background: var(--card-background-color, #ffffff);
      border: 1px solid var(--divider-color, rgba(0,0,0,.2)); border-radius: 8px;
    }
    input[type="range"] { width: 100%; }
    .inline { display: flex; align-items: center; gap: 10px; }
    .inline input[type="color"] { width: 48px; height: 36px; padding: 0; border: none;
      background: none; cursor: pointer; flex: none; }
    .inline input[type="text"] { flex: 1; }
    .presets { display: flex; gap: 8px; margin-top: 8px; flex-wrap: wrap; }
    .preset { width: 30px; height: 30px; border-radius: 50%; cursor: pointer;
      border: 2px solid var(--divider-color, rgba(0,0,0,.25)); padding: 0; }
    .preset[aria-pressed="true"] { border-color: var(--primary-color, #03a9f4); }
    .check { display: flex; align-items: center; gap: 10px; margin: 0 0 10px;
      font-size: 14px; cursor: pointer; }
    .check input { width: 18px; height: 18px; flex: none; }
    .hint { font-size: 12px; color: var(--secondary-text-color, #727272); margin-top: 4px; }
    ha-entity-picker { display: block; }
  `;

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
      const picker = this.shadowRoot.querySelector('ha-entity-picker');
      if (picker) picker.hass = this._hass;
    }

    get hass() {
      return this._hass;
    }

    _emit(changes) {
      const next = Object.assign({}, this._config, changes);
      Object.keys(next).forEach((k) => {
        if (next[k] === '' || next[k] === undefined || next[k] === null) delete next[k];
        if (Array.isArray(next[k]) && next[k].length === 0) delete next[k];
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
      const presetButtons = ASSIST_EYES_PRESETS.map(
        (p) =>
          '<button type="button" class="preset" data-color="' + p.value + '" title="' + p.name +
          '" aria-label="' + p.name + '" aria-pressed="' + (cfg.color === p.value) +
          '" style="background:' + (p.value.startsWith('var(') ? 'var(--primary-color,#03a9f4)' : p.value) +
          '"></button>'
      ).join('');
      const hexValue = /^#[0-9a-fA-F]{6}$/.test(cfg.color) ? cfg.color : '#38bdf8';

      this.shadowRoot.innerHTML =
        '<style>' + EDITOR_CSS + '</style>' +
        '<div class="row"><label>Voice satellite</label><div id="entity-slot"></div>' +
        '<div class="hint">Leave empty to auto-find the first assist_satellite.</div></div>' +
        '<div class="row"><label>Extra satellites (comma separated, optional)</label>' +
        '<input type="text" id="entities" placeholder="assist_satellite.kitchen, assist_satellite.bedroom" value="' +
        cfg.entities.join(', ') + '"></div>' +
        '<div class="row"><label>Eye colour</label><div class="inline">' +
        '<input type="color" id="color-picker" value="' + hexValue + '">' +
        '<input type="text" id="color-text" value="' + cfg.color + '"></div>' +
        '<div class="presets">' + presetButtons + '</div></div>' +
        '<div class="row"><label>Glow: <span id="glow-value">' + cfg.glow + '</span></label>' +
        '<input type="range" id="glow" min="0" max="40" step="1" value="' + cfg.glow + '"></div>' +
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
        '<div class="row"><label>Label text (optional, overrides state label)</label>' +
        '<input type="text" id="label" value="' + cfg.label.replace(/"/g, '&quot;') + '"></div>' +
        '<label class="check"><input type="checkbox" id="show_label"' +
        (cfg.show_label ? ' checked' : '') + '> Show label</label>' +
        '<label class="check"><input type="checkbox" id="dim_when_idle"' +
        (cfg.dim_when_idle ? ' checked' : '') + '> Dim when idle</label>' +
        '<label class="check"><input type="checkbox" id="hide_when_idle"' +
        (cfg.hide_when_idle ? ' checked' : '') + '> Hide when idle</label>' +
        '<label class="check"><input type="checkbox" id="demo"' +
        (cfg.demo ? ' checked' : '') + '> Demo mode (cycles states, ignores satellite)</label>';

      // Entity picker: native HA picker when available, text field otherwise.
      const slot = this.shadowRoot.getElementById('entity-slot');
      if (customElements.get('ha-entity-picker')) {
        const picker = document.createElement('ha-entity-picker');
        picker.hass = this._hass;
        picker.value = cfg.entity || '';
        picker.label = 'Voice satellite';
        picker.includeDomains = ['assist_satellite'];
        picker.allowCustomEntity = true;
        picker.addEventListener('value-changed', (ev) => {
          this._emit({ entity: (ev.detail && ev.detail.value) || '' });
        });
        slot.appendChild(picker);
      } else {
        const input = document.createElement('input');
        input.type = 'text';
        input.placeholder = 'assist_satellite.voice_pe';
        input.value = cfg.entity || '';
        input.addEventListener('change', () => this._emit({ entity: input.value.trim() }));
        slot.appendChild(input);
      }

      const $ = (id) => this.shadowRoot.getElementById(id);
      $('entities').addEventListener('change', (ev) =>
        this._emit({ entities: assistEyesNormalizeEntities(ev.target.value) })
      );
      $('color-picker').addEventListener('input', (ev) => {
        $('color-text').value = ev.target.value;
        this._emit({ color: ev.target.value });
      });
      $('color-text').addEventListener('change', (ev) => {
        const value = ev.target.value.trim();
        this._emit({ color: assistEyesIsValidColor(value) ? value : ASSIST_EYES_DEFAULTS.color });
        this._render();
      });
      this.shadowRoot.querySelectorAll('.preset').forEach((btn) => {
        btn.addEventListener('click', () => {
          this._emit({ color: btn.dataset.color });
          this._render();
        });
      });
      $('glow').addEventListener('input', (ev) => {
        $('glow-value').textContent = ev.target.value;
        this._emit({ glow: assistEyesClampGlow(ev.target.value) });
      });
      $('size').addEventListener('change', (ev) => this._emit({ size: ev.target.value }));
      $('background').addEventListener('change', (ev) =>
        this._emit({ background: ev.target.value })
      );
      $('label').addEventListener('change', (ev) => this._emit({ label: ev.target.value }));
      ['show_label', 'dim_when_idle', 'hide_when_idle', 'demo'].forEach((id) => {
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
      description: 'Animated eyes for your voice satellite: idle, listening, thinking, speaking.',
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
