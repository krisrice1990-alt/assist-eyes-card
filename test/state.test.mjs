// Assist Eyes logic + static checks. Run: node test/state.test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const logic = require(join(here, '..', 'assist-eyes-card.js'));
const source = readFileSync(join(here, '..', 'assist-eyes-card.js'), 'utf8');

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log('ok -', name);
}

// State normalisation
check('known states pass through', () => {
  for (const s of ['idle', 'listening', 'processing', 'responding']) {
    assert.equal(logic.normalizeState(s), s);
  }
  assert.equal(logic.normalizeState(' Listening '), 'listening');
});
check('unknown/missing states become unavailable', () => {
  for (const s of ['unavailable', 'unknown', 'playing', '', null, undefined, 42]) {
    assert.equal(logic.normalizeState(s), 'unavailable');
  }
});

// Priority across satellites
check('priority responding > listening > processing > idle > unavailable', () => {
  assert.equal(logic.pickState(['idle', 'responding', 'listening']), 'responding');
  assert.equal(logic.pickState(['idle', 'listening', 'processing']), 'listening');
  assert.equal(logic.pickState(['idle', 'processing']), 'processing');
  assert.equal(logic.pickState(['unavailable', 'idle']), 'idle');
  assert.equal(logic.pickState(['unavailable', 'unknown']), 'unavailable');
  assert.equal(logic.pickState([]), 'unavailable');
  assert.equal(logic.pickState(null), 'unavailable');
});

// Config normalisation / defensive defaults
check('empty config gets defaults', () => {
  const cfg = logic.normalizeConfig({});
  assert.equal(cfg.color, '#38bdf8');
  assert.equal(cfg.glow, 12);
  assert.equal(cfg.size, 'auto');
  assert.equal(cfg.background, 'card');
  assert.equal(cfg.dim_when_idle, true);
  assert.equal(cfg.show_label, true);
  assert.equal(cfg.hide_when_idle, false);
  assert.deepEqual(cfg.tap_action, { action: 'more-info' });
});
check('invalid config values fall back, never throw', () => {
  const cfg = logic.normalizeConfig({
    color: 'red; background:url(evil)',
    glow: 'banana',
    size: 'huge',
    background: 'sparkles',
    entity: 123,
    entities: 'not an entity, assist_satellite.kitchen',
    tap_action: { action: 'delete-everything' },
  });
  assert.equal(cfg.color, '#38bdf8');
  assert.equal(cfg.glow, 12);
  assert.equal(cfg.size, 'auto');
  assert.equal(cfg.background, 'card');
  assert.equal(cfg.entity, '');
  assert.deepEqual(cfg.entities, ['assist_satellite.kitchen']);
  assert.deepEqual(cfg.tap_action, { action: 'more-info' });
  assert.doesNotThrow(() => logic.normalizeConfig(null));
  assert.doesNotThrow(() => logic.normalizeConfig('junk'));
});
check('glow is clamped 0-40', () => {
  assert.equal(logic.clampGlow(-5), 0);
  assert.equal(logic.clampGlow(99), 40);
  assert.equal(logic.clampGlow(17.6), 18);
});
check('valid colours accepted, injection rejected', () => {
  for (const c of ['#38bdf8', '#abc', 'rgb(56, 189, 248)', 'hsl(200, 90%, 60%)',
                   'tomato', 'var(--primary-color)']) {
    assert.equal(logic.isValidColor(c), true, c);
  }
  for (const c of ['#38bdf8; } body{display:none}', 'url(x)', '', null, 'a b']) {
    assert.equal(logic.isValidColor(c), false, String(c));
  }
});

// Entity resolution
const hass = {
  states: {
    'assist_satellite.zed': { state: 'idle' },
    'assist_satellite.alpha': { state: 'listening' },
    'light.kitchen': { state: 'on' },
  },
};
check('auto-find picks first assist_satellite alphabetically', () => {
  assert.equal(logic.findSatellite(hass), 'assist_satellite.alpha');
  assert.equal(logic.findSatellite(null), '');
  assert.equal(logic.findSatellite({}), '');
  const resolved = logic.resolveState({}, hass);
  assert.equal(resolved.entityId, 'assist_satellite.alpha');
  assert.equal(resolved.state, 'listening');
});
check('configured entity + extras use priority', () => {
  const resolved = logic.resolveState(
    { entity: 'assist_satellite.zed', entities: ['assist_satellite.alpha'] },
    hass
  );
  assert.equal(resolved.state, 'listening');
  assert.deepEqual(resolved.entityIds, ['assist_satellite.zed', 'assist_satellite.alpha']);
});
check('missing entity is unavailable, no throw', () => {
  assert.equal(logic.resolveState({ entity: 'assist_satellite.gone' }, hass).state, 'unavailable');
  assert.equal(logic.resolveState({ entity: 'assist_satellite.gone' }, null).state, 'unavailable');
  assert.equal(logic.resolveState({}, null).state, 'unavailable');
});
check('made-up colour keyword falls back to default', () => {
  assert.equal(logic.isValidColor('notacolor'), false);
  assert.equal(logic.isValidColor('bluish'), false);
  assert.equal(logic.normalizeConfig({ color: 'notacolor' }).color, '#38bdf8');
  // Real keywords (any case), hex, rgb/hsl and theme var still work.
  for (const c of ['tomato', 'RebeccaPurple', 'transparent', '#38bdf8',
                   'rgb(56, 189, 248)', 'hsl(200, 90%, 60%)', 'var(--primary-color)']) {
    assert.equal(logic.isValidColor(c), true, c);
    assert.equal(logic.normalizeConfig({ color: c }).color, c);
  }
});
check('navigate tap_action only accepts same-origin paths', () => {
  assert.equal(logic.isSafeNavigationPath('/lovelace/voice'), true);
  assert.equal(logic.isSafeNavigationPath('/lovelace/0?x=1#y'), true);
  for (const p of ['javascript:alert(1)', 'https://evil.example/', '//evil.example/',
                   '/\\evil.example', 'lovelace/voice', '', null, 42, '/a b']) {
    assert.equal(logic.isSafeNavigationPath(p), false, String(p));
  }
  assert.deepEqual(
    logic.normalizeConfig({ tap_action: { action: 'navigate', navigation_path: '/lovelace/voice' } }).tap_action,
    { action: 'navigate', navigation_path: '/lovelace/voice' }
  );
  for (const p of ['javascript:alert(1)', 'https://evil.example/', undefined]) {
    assert.deepEqual(
      logic.normalizeConfig({ tap_action: { action: 'navigate', navigation_path: p } }).tap_action,
      { action: 'none' }
    );
  }
});
check('hide_when_idle hidden logic', () => {
  assert.equal(logic.isHidden({ hide_when_idle: true }, 'idle'), true);
  assert.equal(logic.isHidden({ hide_when_idle: true }, 'listening'), false);
  assert.equal(logic.isHidden({ hide_when_idle: true }, 'unavailable'), false);
  assert.equal(logic.isHidden({ hide_when_idle: false }, 'idle'), false);
  assert.equal(logic.isHidden({}, 'idle'), false);
  // Host collapse is wired in the card, not just the inner ha-card.
  assert.ok(source.includes("this.style.display = hidden ? 'none' : '';"));
});
check('labels', () => {
  assert.equal(logic.labelFor({}, 'processing'), 'Thinking');
  assert.equal(logic.labelFor({}, 'unavailable'), 'Offline');
  assert.equal(logic.labelFor({ label: 'Kitchen' }, 'idle'), 'Kitchen');
});

// Static checks on the shipped file
check('card registration, editor and states present in source', () => {
  for (const needle of [
    "customElements.define('assist-eyes-card'",
    "customElements.define('assist-eyes-card-editor'",
    'getConfigElement',
    'getStubConfig',
    'getCardSize',
    'getGridOptions',
    'window.customCards',
    'preview: true',
    'ha-entity-picker',
    'config-changed',
    'hass-more-info',
    'IntersectionObserver',
    'prefers-reduced-motion',
    'data-state="idle"',
    'data-state="listening"',
    'data-state="processing"',
    'data-state="responding"',
    'data-state="unavailable"',
  ]) {
    assert.ok(source.includes(needle), 'missing: ' + needle);
  }
});
check('no external assets, imports or copied branding', () => {
  assert.ok(!/^\s*import\s/m.test(source), 'has an import');
  // Allowed URLs: documentationURL pointing at the repo, plus the
  // Twemoji CC-BY 4.0 credit links (comments only, never fetched).
  const repoUrl = 'https://github.com/krisrice1990-alt/assist-eyes-card';
  assert.ok(source.includes("documentationURL: '" + repoUrl + "'"), 'missing documentationURL');
  let stripped = source.split(repoUrl).join('');
  for (const credit of ['https://creativecommons.org/licenses/by/4.0/',
                        'https://github.com/jdecked/twemoji']) {
    assert.ok(stripped.includes(credit), 'missing credit URL: ' + credit);
    stripped = stripped.split(credit).join('');
  }
  assert.ok(!/https?:\/\//.test(stripped), 'has another external URL');
  const readme = readFileSync(join(here, '..', 'README.md'), 'utf8');
  assert.ok(readme.includes(repoUrl), 'README install steps missing repo URL');
  assert.ok(!/\.gif|\.png|\.jpg|\.mp4/i.test(source), 'references an image/video asset');
  assert.ok(!/nabu/i.test(source), 'mentions Nabu');
});
check('holiday art: Twemoji embedded inline, credited, no external art', () => {
  assert.ok(source.includes('Holiday artwork: Twemoji graphics'), 'missing art credit');
  assert.ok(source.includes('CC-BY 4.0'), 'missing licence in credit');
  assert.ok(!/<image/i.test(source), 'art must not use <image>');
  for (const id of ['ae-tw-tree', 'ae-tw-pumpkin', 'ae-tw-cake', 'ae-tw-maple',
                    'ae-tw-snowman', 'ae-tw-sunglasses', 'ae-tw-popper']) {
    assert.ok(source.includes('id="' + id + '"'), 'missing embedded art: ' + id);
    assert.ok(source.includes('href="#' + id + '"'), 'art never used: ' + id);
  }
  for (const theme of logic.seasonalThemes) {
    if (theme === 'off' || theme === 'auto') continue;
    const cls = theme === 'celebration' ? 'season-new_year' : 'season-' + theme;
    assert.ok(source.includes('season-part ' + cls), 'missing theme art: ' + theme);
  }
});

// ---- v0.2.0 upgrades ----

check('v0.2.0 defaults: every extra off, v0.1.0 look preserved', () => {
  const cfg = logic.normalizeConfig({});
  assert.equal(logic.version, '0.2.1');
  for (const k of ['state_colors', 'timer_eyes', 'music_eyes', 'alert_eyes',
                   'popup_mode', 'night_dim', 'show_room_name']) {
    assert.equal(cfg[k], false, k);
  }
  assert.equal(cfg.eye_style, 'round');
  assert.equal(cfg.blink_speed, 1);
  assert.equal(cfg.look_around, true); // v0.1.0 always looked around
  assert.deepEqual(cfg.hold_action, { action: 'none' });
  assert.deepEqual(cfg.double_tap_action, { action: 'none' });
  assert.equal(cfg.popup_hide_delay, 5);
  assert.equal(cfg.night_start, '22:00');
  assert.equal(cfg.night_end, '07:00');
  assert.equal(cfg.night_dim_level, 40);
});

check('new settings normalize, invalid values fall back', () => {
  const cfg = logic.normalizeConfig({
    eye_style: 'dragon', blink_speed: 99, look_around: 'false',
    state_colors: 'true', color_listening: 'notacolor', color_idle: '#00ff00',
    timer_eyes: true, timer_entity: 'not an entity',
    music_eyes: 1, media_player_entity: 'media_player.tv',
    alert_eyes: true, alert_entity: 'binary_sensor.doorbell',
    popup_mode: true, popup_hide_delay: -3,
    night_dim: true, night_start: '25:99', night_end: '6:30', night_dim_level: 500,
    show_room_name: true,
  });
  assert.equal(cfg.eye_style, 'round');
  assert.equal(cfg.blink_speed, 3);
  assert.equal(cfg.look_around, false);
  assert.equal(cfg.state_colors, true);
  assert.equal(cfg.color_listening, '#4ade80'); // default, invalid rejected
  assert.equal(cfg.color_idle, '#00ff00');
  assert.equal(cfg.timer_entity, '');
  assert.equal(cfg.music_eyes, false); // only real booleans / "true"
  assert.equal(cfg.media_player_entity, 'media_player.tv');
  assert.equal(cfg.alert_entity, 'binary_sensor.doorbell');
  assert.equal(cfg.popup_hide_delay, 0);
  assert.equal(cfg.night_start, '22:00');
  assert.equal(cfg.night_end, '06:30');
  assert.equal(cfg.night_dim_level, 100);
  assert.equal(logic.normalizeConfig({ eye_style: 'cat' }).eye_style, 'cat');
  assert.equal(logic.normalizeConfig({ blink_speed: 'banana' }).blink_speed, 1);
  assert.equal(logic.normalizeConfig({ blink_speed: 0.01 }).blink_speed, 0.25);
  assert.equal(logic.normalizeConfig({ popup_hide_delay: 9999 }).popup_hide_delay, 120);
  assert.equal(logic.normalizeConfig({ night_dim_level: 0 }).night_dim_level, 5);
});

check('hold / double-tap actions normalize like tap, default none', () => {
  assert.deepEqual(logic.normalizeAction(undefined, 'none'), { action: 'none' });
  assert.deepEqual(logic.normalizeAction({ action: 'navigate', navigation_path: '/lovelace/0' }, 'none'),
    { action: 'navigate', navigation_path: '/lovelace/0' });
  assert.deepEqual(logic.normalizeAction({ action: 'navigate', navigation_path: 'https://evil.example' }, 'none'),
    { action: 'none' });
  assert.deepEqual(logic.normalizeAction('more-info', 'none'), { action: 'more-info' });
  assert.deepEqual(logic.normalizeAction({ action: 'delete' }, 'none'), { action: 'none' });
  const cfg = logic.normalizeConfig({
    hold_action: { action: 'more-info' },
    double_tap_action: { action: 'navigate', navigation_path: '/lovelace/voice' },
  });
  assert.deepEqual(cfg.hold_action, { action: 'more-info' });
  assert.deepEqual(cfg.double_tap_action, { action: 'navigate', navigation_path: '/lovelace/voice' });
  // Existing v0.1.0 tap_action config keeps working untouched.
  assert.deepEqual(logic.normalizeConfig({ tap_action: { action: 'none' } }).tap_action,
    { action: 'none' });
});

check('night window incl. overnight wrap', () => {
  const at = (h, m) => h * 60 + m;
  assert.equal(logic.isNight(at(23, 0), '22:00', '07:00'), true);
  assert.equal(logic.isNight(at(3, 0), '22:00', '07:00'), true);
  assert.equal(logic.isNight(at(12, 0), '22:00', '07:00'), false);
  assert.equal(logic.isNight(at(22, 0), '22:00', '07:00'), true);  // start inclusive
  assert.equal(logic.isNight(at(7, 0), '22:00', '07:00'), false);  // end exclusive
  assert.equal(logic.isNight(at(21, 59), '22:00', '07:00'), false);
  // Same-day window.
  assert.equal(logic.isNight(at(13, 0), '12:00', '14:00'), true);
  assert.equal(logic.isNight(at(15, 0), '12:00', '14:00'), false);
  // Degenerate / invalid windows are never night.
  assert.equal(logic.isNight(at(23, 0), '22:00', '22:00'), false);
  assert.equal(logic.isNight(at(23, 0), 'junk', '07:00'), false);
  assert.equal(logic.parseTime('24:00'), null);
  assert.equal(logic.parseTime('7:05'), 425);
});

check('timer math: finishes_at, duration, fraction, format', () => {
  const now = Date.parse('2026-12-22T12:00:00Z');
  const t = logic.parseTimerEntity({
    entity_id: 'timer.tea', state: 'active',
    attributes: { finishes_at: '2026-12-22T12:02:05Z', duration: '0:05:00',
                  friendly_name: 'Tea' },
  }, now);
  assert.equal(Math.round(t.remainingSeconds), 125);
  assert.equal(t.totalSeconds, 300);
  assert.ok(Math.abs(t.fraction - 125 / 300) < 0.01);
  assert.equal(logic.formatDuration(125), '2:05');
  assert.equal(logic.formatDuration(3725), '1:02:05');
  assert.equal(logic.formatDuration(0), '0:00');
  assert.equal(logic.formatDuration(59.2), '1:00');
  // Paused timer keeps its remaining time.
  const p = logic.parseTimerEntity({
    entity_id: 'timer.tea', state: 'paused',
    attributes: { remaining: '0:01:30', duration: '0:05:00' },
  }, now);
  assert.equal(p.paused, true);
  assert.equal(p.remainingSeconds, 90);
  // Idle / finished / missing timers show nothing.
  assert.equal(logic.parseTimerEntity({ state: 'idle', attributes: {} }, now), null);
  assert.equal(logic.parseTimerEntity({
    state: 'active', attributes: { finishes_at: '2026-12-22T11:59:00Z' },
  }, now), null);
  assert.equal(logic.parseTimerEntity(null, now), null);
  assert.equal(logic.parseTimerEntity({ state: 'active', attributes: {} }, now), null);
});

check('timer list entity + auto-find + numeric sensor', () => {
  const now = Date.parse('2026-12-22T12:00:00Z');
  const listHass = { states: {
    'sensor.voice_pe_timers': { entity_id: 'sensor.voice_pe_timers', state: '2',
      attributes: { timers: [
        { name: 'Pasta', seconds_left: 600, total_seconds: 900 },
        { name: 'Eggs', seconds_left: 180, total_seconds: 300 },
        { name: 'Done', seconds_left: 0 },
      ] } },
    'assist_satellite.voice_pe': { state: 'idle', attributes: {} },
  } };
  const t = logic.resolveTimer({ timer_eyes: true }, listHass, now);
  assert.equal(t.entityId, 'sensor.voice_pe_timers');
  assert.equal(t.name, 'Eggs'); // soonest wins
  assert.equal(t.remainingSeconds, 180);
  // Toggle off = no timer, whatever is running.
  assert.equal(logic.resolveTimer({ timer_eyes: false }, listHass, now), null);
  assert.equal(logic.resolveTimer({}, listHass, now), null);
  // Picked entity wins over auto-find; missing picked entity = nothing.
  const picked = logic.resolveTimer(
    { timer_eyes: true, timer_entity: 'sensor.countdown' },
    { states: { 'sensor.countdown': { entity_id: 'sensor.countdown', state: '95',
      attributes: { friendly_name: 'Countdown' } } } }, now);
  assert.equal(picked.remainingSeconds, 95);
  assert.equal(picked.fraction, null); // total unknown, no fake fraction
  assert.equal(logic.resolveTimer(
    { timer_eyes: true, timer_entity: 'timer.gone' }, listHass, now), null);
  // An active timer.* is auto-found before a timers-list sensor.
  const both = { states: Object.assign({}, listHass.states, {
    'timer.tea': { entity_id: 'timer.tea', state: 'active',
      attributes: { finishes_at: '2026-12-22T12:01:00Z', duration: '0:03:00' } },
  }) };
  assert.equal(logic.findTimerEntity(both, now), 'timer.tea');
  assert.equal(logic.findTimerEntity({ states: {} }, now), '');
  assert.equal(logic.findTimerEntity(null, now), '');
});

check('display priority: voice > alert > music > idle', () => {
  const mk = (satState, extra) => ({ states: Object.assign({
    'assist_satellite.kitchen': { state: satState, attributes: { friendly_name: 'Kitchen' } },
    'media_player.tv': { state: 'playing', attributes: {} },
    'binary_sensor.doorbell': { state: 'on', attributes: { friendly_name: 'Doorbell' } },
  }, extra || {}) });
  const cfg = { music_eyes: true, media_player_entity: 'media_player.tv',
                alert_eyes: true, alert_entity: 'binary_sensor.doorbell' };
  assert.equal(logic.resolveDisplay(cfg, mk('listening')).mode, 'listening');
  assert.equal(logic.resolveDisplay(cfg, mk('processing')).mode, 'processing');
  assert.equal(logic.resolveDisplay(cfg, mk('responding')).mode, 'responding');
  const alert = logic.resolveDisplay(cfg, mk('idle'));
  assert.equal(alert.mode, 'alert'); // alert beats music
  assert.equal(alert.label, 'Doorbell');
  assert.equal(alert.color, '#ef4444');
  const music = logic.resolveDisplay(cfg, mk('idle',
    { 'binary_sensor.doorbell': { state: 'off', attributes: {} } }));
  assert.equal(music.mode, 'music');
  assert.equal(music.label, 'Music');
  // Music never shows over offline, and needs the toggle + playing state.
  assert.equal(logic.resolveDisplay(cfg, mk('unavailable',
    { 'binary_sensor.doorbell': { state: 'off', attributes: {} } })).mode, 'unavailable');
  assert.equal(logic.resolveDisplay({ media_player_entity: 'media_player.tv' }, mk('idle',
    { 'binary_sensor.doorbell': { state: 'off', attributes: {} } })).mode, 'idle');
  assert.equal(logic.resolveDisplay(cfg, mk('idle', {
    'binary_sensor.doorbell': { state: 'off', attributes: {} },
    'media_player.tv': { state: 'paused', attributes: {} },
  })).mode, 'idle');
  // Numeric alert sensor above zero alerts; zero does not.
  const numCfg = { alert_eyes: true, alert_entity: 'sensor.alarm_level' };
  assert.equal(logic.isAlertActive(numCfg,
    { states: { 'sensor.alarm_level': { state: '3' } } }), true);
  assert.equal(logic.isAlertActive(numCfg,
    { states: { 'sensor.alarm_level': { state: '0' } } }), false);
  assert.equal(logic.isAlertActive(numCfg, { states: {} }), false);
});

check('colour per state, room name, night opacity in display', () => {
  const hass = { states: {
    'assist_satellite.kitchen': { state: 'listening', attributes: { friendly_name: 'Kitchen' } },
    'assist_satellite.bedroom': { state: 'idle', attributes: { friendly_name: 'Bedroom' } },
  } };
  const cfg = { entity: 'assist_satellite.bedroom',
                entities: ['assist_satellite.kitchen'],
                state_colors: true, color_listening: '#00ff00',
                show_room_name: true };
  const d = logic.resolveDisplay(cfg, hass);
  assert.equal(d.color, '#00ff00');
  assert.equal(d.entityId, 'assist_satellite.kitchen'); // winning satellite
  assert.equal(d.roomName, 'Kitchen');
  // Toggle off: single colour; offline grey as in v0.1.0.
  assert.equal(logic.resolveDisplay({ color: '#a78bfa' }, hass).color, '#a78bfa');
  assert.equal(logic.resolveDisplay({}, { states: {} }).color, '#aeb9c6');
  assert.equal(logic.resolveDisplay(
    { state_colors: true, color_offline: '#123456' }, { states: {} }).color, '#123456');
  // Room name falls back to a prettified entity id, off = empty.
  assert.equal(logic.friendlyName('assist_satellite.living_room', { states: {} }),
    'Living Room');
  assert.equal(logic.resolveDisplay({}, hass).roomName, '');
  // Night dim applies inside the window only.
  const nightCfg = { night_dim: true, night_start: '22:00', night_end: '07:00',
                     night_dim_level: 30 };
  const atNight = new Date(2026, 11, 22, 23, 30).getTime();
  const atNoon = new Date(2026, 11, 22, 12, 0).getTime();
  assert.equal(logic.resolveDisplay(nightCfg, hass, { nowMs: atNight }).nightOpacity, 0.3);
  assert.equal(logic.resolveDisplay(nightCfg, hass, { nowMs: atNoon }).nightOpacity, 1);
  assert.equal(logic.resolveDisplay({}, hass, { nowMs: atNight }).nightOpacity, 1);
});

check('editor sections + every new toggle present in source', () => {
  for (const needle of [
    'Voice satellite', 'Look', 'Colour per state', 'Timer eyes', 'Music eyes',
    'Alert eyes', 'Pop-up mode', 'Night dim', 'Tap actions', 'Label & demo',
    "check('timer_eyes'", "check('music_eyes'", "check('alert_eyes'",
    "check('popup_mode'", "check('night_dim'", "check('state_colors'",
    "check('look_around'", "check('show_room_name'",
    'eye_style', 'blink_speed', 'popup_hide_delay', 'night_start', 'night_end',
    'night_dim_level', 'hold_action', 'double_tap_action',
    'data-style="robot"', 'data-style="cat"', 'data-style="sleepy"',
    'data-mode="music"', 'data-mode="alert"',
    'timer-ring', 'eq-bar', 'ha-card.popup',
    'disconnectedCallback', '_clearPopupTimer', '_stopTick',
    'pointerdown', '550', '280',
  ]) {
    assert.ok(source.includes(needle), 'missing: ' + needle);
  }
  // README documents every new setting.
  const readme = readFileSync(join(here, '..', 'README.md'), 'utf8');
  for (const key of ['eye_style', 'blink_speed', 'look_around', 'state_colors',
                     'color_listening', 'timer_eyes', 'timer_entity', 'music_eyes',
                     'media_player_entity', 'alert_eyes', 'alert_entity',
                     'popup_mode', 'popup_hide_delay', 'night_dim', 'night_start',
                     'night_end', 'night_dim_level', 'hold_action',
                     'double_tap_action', 'show_room_name']) {
    assert.ok(readme.includes('`' + key + '`'), 'README missing ' + key);
  }
});

// ---- v0.2.0 world-search extras + holiday themes ----

check('extras defaults: everything off, seasonal off', () => {
  const cfg = logic.normalizeConfig({});
  for (const k of ['mute_overlay', 'weather_eyes', 'auto_sleep', 'arrival_greeting',
                   'show_mouth', 'show_expressions', 'show_clock', 'clock_show_date',
                   'show_now_playing', 'event_bridge', 'follow_pointer', 'pet_eyes']) {
    assert.equal(cfg[k], false, k);
  }
  assert.equal(cfg.mute_show_label, true);
  assert.equal(cfg.weather_peek_interval, 60);
  assert.equal(cfg.weather_peek_seconds, 6);
  assert.equal(cfg.auto_sleep_minutes, 5);
  assert.equal(cfg.greeting_seconds, 10);
  assert.equal(cfg.event_type, 'assist_eyes_message');
  assert.equal(cfg.event_seconds, 8);
  assert.equal(cfg.seasonal_theme, 'off');
});

check('extras settings normalize, invalid values fall back', () => {
  const cfg = logic.normalizeConfig({
    mute_overlay: true, mute_entity: 'switch.mic_mute', mute_show_label: 'false',
    weather_eyes: true, weather_entity: 'weather.home',
    weather_peek_interval: 1, weather_peek_seconds: 999,
    auto_sleep: true, auto_sleep_minutes: 'banana',
    arrival_greeting: true, greeting_entity: 'person.kris',
    greeting_seconds: 0, greeting_text: 'x'.repeat(200),
    show_mouth: true, show_expressions: 1, show_clock: true,
    clock_show_date: true, show_now_playing: true,
    event_bridge: true, event_type: 'bad type!', event_seconds: 500,
    seasonal_theme: 'christmas', follow_pointer: true, pet_eyes: true,
  });
  assert.equal(cfg.mute_entity, 'switch.mic_mute');
  assert.equal(cfg.mute_show_label, false);
  assert.equal(cfg.weather_peek_interval, 10);
  assert.equal(cfg.weather_peek_seconds, 30);
  assert.equal(cfg.auto_sleep_minutes, 5);
  assert.equal(cfg.greeting_seconds, 3);
  assert.equal(cfg.greeting_text.length, 80);
  assert.equal(cfg.show_expressions, false); // only real booleans / "true"
  assert.equal(cfg.event_type, 'assist_eyes_message');
  assert.equal(cfg.event_seconds, 60);
  assert.equal(cfg.seasonal_theme, 'christmas');
  assert.equal(logic.normalizeConfig({ seasonal_theme: 'dragon' }).seasonal_theme, 'off');
  assert.equal(logic.normalizeConfig({ seasonal_theme: 'auto' }).seasonal_theme, 'auto');
  assert.equal(logic.normalizeConfig({ event_type: 'my.custom-event_1' }).event_type,
    'my.custom-event_1');
  assert.equal(logic.normalizeConfig({ auto_sleep_minutes: 0.05 }).auto_sleep_minutes, 0.05);
  assert.equal(logic.normalizeConfig({ weather_entity: 'not an entity' }).weather_entity, '');
  assert.equal(logic.normalizeConfig({ greeting_entity: 42 }).greeting_entity, '');
});

check('mute overlay reads switch/binary/input_boolean states', () => {
  const cfg = { mute_overlay: true, mute_entity: 'switch.mic_mute' };
  const mk = (s) => ({ states: { 'switch.mic_mute': { state: s } } });
  assert.equal(logic.isMuted(cfg, mk('on')), true);
  assert.equal(logic.isMuted(cfg, mk('off')), false);
  assert.equal(logic.isMuted(cfg, { states: {} }), false);
  assert.equal(logic.isMuted({ mute_entity: 'switch.mic_mute' }, mk('on')), false);
  // Muted shows in display in any state; label yields to busy states.
  const hass = { states: {
    'assist_satellite.k': { state: 'idle', attributes: {} },
    'switch.mic_mute': { state: 'on', attributes: {} } } };
  const d = logic.resolveDisplay(cfg, hass);
  assert.equal(d.muted, true);
  assert.equal(d.label, 'Muted');
  hass.states['assist_satellite.k'].state = 'listening';
  const busy = logic.resolveDisplay(cfg, hass);
  assert.equal(busy.muted, true);
  assert.equal(busy.label, 'Listening');
  assert.equal(logic.resolveDisplay(
    Object.assign({}, cfg, { mute_show_label: false }),
    { states: { 'assist_satellite.k': { state: 'idle', attributes: {} },
                'switch.mic_mute': { state: 'on', attributes: {} } } }).label, 'Idle');
});

check('weather mapping: HA conditions to faces, unknown is normal', () => {
  const cases = { sunny: 'sun', 'clear-night': 'moon', partlycloudy: 'cloud',
    cloudy: 'cloud', fog: 'fog', rainy: 'rain', pouring: 'rain',
    snowy: 'snow', 'snowy-rainy': 'snow', hail: 'snow',
    lightning: 'storm', 'lightning-rainy': 'storm',
    windy: 'wind', 'windy-variant': 'wind' };
  for (const [cond, face] of Object.entries(cases)) {
    assert.equal(logic.weatherFace(cond), face, cond);
  }
  for (const cond of ['exceptional', 'unknown', 'unavailable', '', null, 42]) {
    assert.equal(logic.weatherFace(cond), null, String(cond));
  }
  const cfg = { weather_eyes: true, weather_entity: 'weather.home' };
  const hass = { states: { 'weather.home': { state: 'rainy', attributes: {} } } };
  assert.deepEqual(logic.resolveWeather(cfg, hass),
    { condition: 'rainy', face: 'rain', label: 'Rainy', color: '#60a5fa' });
  assert.equal(logic.resolveWeather({}, hass), null);
  assert.equal(logic.resolveWeather(cfg, { states: {} }), null);
  // Peek scheduling helper.
  assert.equal(logic.weatherPeekDue(cfg, 100000, 90000, 0), true);
  assert.equal(logic.weatherPeekDue(cfg, 100000, 110000, 0), false);
  assert.equal(logic.weatherPeekDue(cfg, 100000, 90000, 105000), false);
  assert.equal(logic.weatherPeekDue({}, 100000, 90000, 0), false);
});

check('auto-sleep due math + arrival transition (no first-load greeting)', () => {
  const cfg = { auto_sleep: true, auto_sleep_minutes: 5 };
  assert.equal(logic.isSleepDue(cfg, 0, 5 * 60000), true);
  assert.equal(logic.isSleepDue(cfg, 1000, 5 * 60000), false);
  assert.equal(logic.isSleepDue(cfg, null, 99999999), false);
  assert.equal(logic.isSleepDue({}, 0, 99999999), false);
  assert.equal(logic.isArrival('not_home', 'home'), true);
  assert.equal(logic.isArrival('home', 'home'), false);
  assert.equal(logic.isArrival(undefined, 'home'), false);
  assert.equal(logic.isArrival('unknown', 'home'), false);
  assert.equal(logic.isArrival('unavailable', 'home'), false);
  assert.equal(logic.isArrival('not_home', 'not_home'), false);
  const hass = { states: { 'person.kris': { state: 'home',
    attributes: { friendly_name: 'Kris' } } } };
  assert.equal(logic.greetingLabel({ greeting_entity: 'person.kris' }, hass),
    'Welcome home, Kris!');
  assert.equal(logic.greetingLabel({ greeting_text: 'Hey!' }, hass), 'Hey!');
});

check('event message sanitizing: text capped, expression/colour whitelisted', () => {
  assert.deepEqual(
    logic.parseEventMessage({ message: '  Dinner!  ', expression: 'happy', color: '#00ff00' }),
    { message: 'Dinner!', expression: 'happy', color: '#00ff00' });
  assert.deepEqual(
    logic.parseEventMessage({ text: '<img src=x onerror=alert(1)>',
                              expression: 'evil', color: 'red; background:url(x)' }),
    { message: '<img src=x onerror=alert(1)>', expression: 'normal', color: '' });
  assert.equal(logic.parseEventMessage({ message: 'x'.repeat(300) }).message.length, 120);
  assert.deepEqual(logic.parseEventMessage(null),
    { message: '', expression: 'normal', color: '' });
  assert.deepEqual(logic.parseEventMessage('junk'),
    { message: '', expression: 'normal', color: '' });
  // Event text is only ever rendered via textContent, never innerHTML.
  assert.ok(!source.includes('labelEl.innerHTML'));
  assert.ok(source.includes('subscribeEvents'));
});

check('clock format + now playing + pointer offset', () => {
  const t = new Date(2026, 11, 22, 13, 5).getTime(); // Tue Dec 22 2026
  assert.equal(logic.formatClock(t, false), '1:05 PM');
  assert.equal(logic.formatClock(t, true), 'Tue, Dec 22 · 1:05 PM');
  assert.equal(logic.formatClock(new Date(2026, 0, 1, 0, 0).getTime(), false), '12:00 AM');
  const cfg = { show_now_playing: true, media_player_entity: 'media_player.tv' };
  const hass = { states: { 'media_player.tv': { state: 'playing',
    attributes: { media_title: 'Song', media_artist: 'Band' } } } };
  assert.equal(logic.nowPlaying(cfg, hass), 'Song — Band');
  hass.states['media_player.tv'].state = 'paused';
  assert.equal(logic.nowPlaying(cfg, hass), '');
  assert.equal(logic.nowPlaying({}, hass), '');
  const rect = { left: 0, top: 0, width: 200, height: 100 };
  assert.deepEqual(logic.pointerOffset(rect, 200, 100), { x: 14, y: 9 });
  assert.deepEqual(logic.pointerOffset(rect, 0, 0), { x: -14, y: -9 });
  assert.deepEqual(logic.pointerOffset(rect, 100, 50), { x: 0, y: 0 });
  assert.deepEqual(logic.pointerOffset(null, 1, 1), { x: 0, y: 0 });
});

check('Easter Sunday computus', () => {
  assert.deepEqual(logic.easterSunday(2024), { month: 3, day: 31 });
  assert.deepEqual(logic.easterSunday(2025), { month: 4, day: 20 });
  assert.deepEqual(logic.easterSunday(2026), { month: 4, day: 5 });
  assert.deepEqual(logic.easterSunday(2027), { month: 3, day: 28 });
  assert.deepEqual(logic.easterSunday(2030), { month: 4, day: 21 });
  assert.equal(logic.nthWeekday(2026, 10, 1, 2), 12); // CA Thanksgiving 2026
  assert.equal(logic.nthWeekday(2026, 11, 4, 4), 26); // US Thanksgiving 2026
});

check('holiday auto windows + lead days', () => {
  const on = (y, m, d, lead) =>
    logic.seasonalThemeForDate(new Date(y, m - 1, d), lead);
  // Default lead = 7 days before each holiday's base window.
  assert.equal(on(2026, 12, 16), 'winter');
  assert.equal(on(2026, 12, 17), 'christmas'); // Dec 24 base - 7
  assert.equal(on(2026, 12, 25), 'christmas');
  assert.equal(on(2026, 12, 26), 'christmas');
  assert.equal(on(2026, 12, 27), 'new_year'); // Christmas wins its window first
  assert.equal(on(2026, 12, 31), 'new_year');
  assert.equal(on(2027, 1, 1), 'new_year');
  assert.equal(on(2027, 1, 2), 'winter');
  assert.equal(on(2026, 2, 6), 'winter');
  assert.equal(on(2026, 2, 7), 'valentines');
  assert.equal(on(2026, 2, 14), 'valentines');
  assert.equal(on(2026, 2, 15), 'winter');
  assert.equal(on(2026, 3, 9), '');
  assert.equal(on(2026, 3, 10), 'st_patricks');
  assert.equal(on(2026, 3, 17), 'st_patricks');
  assert.equal(on(2026, 3, 18), '');
  assert.equal(on(2026, 3, 26), '');
  assert.equal(on(2026, 3, 27), 'easter'); // Good Friday Apr 3 - 7
  assert.equal(on(2026, 4, 3), 'easter');  // Good Friday 2026
  assert.equal(on(2026, 4, 5), 'easter');  // Easter Sunday 2026
  assert.equal(on(2026, 4, 6), 'easter');  // Easter Monday
  assert.equal(on(2026, 4, 7), '');
  assert.equal(on(2026, 6, 23), 'summer');
  assert.equal(on(2026, 6, 24), 'canada_day'); // Jul 1 - 7
  assert.equal(on(2026, 7, 1), 'canada_day');
  assert.equal(on(2026, 7, 2), 'summer');
  assert.equal(on(2026, 10, 2), '');
  assert.equal(on(2026, 10, 3), 'thanksgiving'); // Canada Sat Oct 10 - 7
  assert.equal(on(2026, 10, 12), 'thanksgiving'); // Canada 2nd Mon Oct
  assert.equal(on(2026, 10, 23), '');
  assert.equal(on(2026, 10, 24), 'halloween'); // Oct 31 - 7
  assert.equal(on(2026, 10, 31), 'halloween');
  assert.equal(on(2026, 11, 18), '');
  assert.equal(on(2026, 11, 19), 'thanksgiving'); // US Thu Nov 26 - 7
  assert.equal(on(2026, 11, 29), 'thanksgiving'); // US Sunday
  assert.equal(on(2026, 7, 15), 'summer');
  assert.equal(on(2026, 1, 15), 'winter');
  assert.equal(on(2026, 5, 10), '');
  // Lead 0 = only the holiday itself.
  assert.equal(on(2026, 12, 23, 0), 'winter');
  assert.equal(on(2026, 12, 24, 0), 'christmas');
  assert.equal(on(2026, 2, 13, 0), 'winter');
  assert.equal(on(2026, 2, 14, 0), 'valentines');
  assert.equal(on(2026, 10, 30, 0), '');
  assert.equal(on(2026, 10, 31, 0), 'halloween');
  assert.equal(on(2026, 4, 2, 0), '');
  assert.equal(on(2026, 4, 3, 0), 'easter');
  // Lead 30 = a month of build-up; overlaps resolve by priority order.
  assert.equal(on(2026, 11, 23, 30), 'thanksgiving'); // US window still ahead
  assert.equal(on(2026, 11, 24, 30), 'christmas'); // Dec 24 - 30, beats Thanksgiving
  assert.equal(on(2026, 10, 1, 30), 'halloween'); // Oct 31 - 30
  // Seasons do not get lead days.
  assert.equal(on(2026, 6, 20, 30), 'canada_day'); // holiday lead, not summer
  assert.equal(on(2026, 9, 15, 30), 'thanksgiving'); // Canada window Oct 10-12, lead 30 starts Sep 10
  // Birthday never auto-fires; manual picks stay; off is off.
  assert.equal(logic.resolveSeasonal({ seasonal_theme: 'birthday' },
    new Date(2026, 6, 15).getTime()), 'birthday');
  assert.equal(logic.resolveSeasonal({ seasonal_theme: 'christmas' },
    new Date(2026, 6, 15).getTime()), 'christmas'); // manual stays in July
  assert.equal(logic.resolveSeasonal({ seasonal_theme: 'auto' },
    new Date(2026, 11, 25).getTime()), 'christmas');
  assert.equal(logic.resolveSeasonal(
    { seasonal_theme: 'auto', holiday_lead_days: 0 },
    new Date(2026, 11, 20).getTime()), 'winter');
  assert.equal(logic.resolveSeasonal({}, new Date(2026, 11, 25).getTime()), '');
  // Lead-days config clamps 0-30, default 7.
  assert.equal(logic.normalizeConfig({}).holiday_lead_days, 7);
  assert.equal(logic.normalizeConfig({ holiday_lead_days: 99 }).holiday_lead_days, 30);
  assert.equal(logic.normalizeConfig({ holiday_lead_days: -2 }).holiday_lead_days, 0);
  assert.equal(logic.normalizeConfig({ holiday_lead_days: 'banana' }).holiday_lead_days, 7);
  // Theme tint applies over main colour, not over offline grey/alert.
  const idle = { states: { 'assist_satellite.k': { state: 'idle', attributes: {} } } };
  const themed = logic.resolveDisplay({ seasonal_theme: 'halloween' }, idle);
  assert.equal(themed.seasonal, 'halloween');
  assert.equal(themed.color, '#fb923c');
  assert.equal(logic.resolveDisplay({ seasonal_theme: 'halloween' },
    { states: {} }).color, '#aeb9c6');
  assert.equal(logic.resolveDisplay(
    { seasonal_theme: 'christmas', state_colors: true, color_idle: '#00ff00' },
    idle).color, '#00ff00');
});

check('holiday theme is a temporary overlay: user config untouched, settings return', () => {
  const idle = { states: { 'assist_satellite.k': { state: 'idle', attributes: {} } } };
  const userCfg = { color: '#a78bfa', eye_style: 'cat', glow: 20,
    seasonal_theme: 'auto', holiday_lead_days: 7 };
  const snapshot = JSON.stringify(userCfg);
  const during = logic.resolveDisplay(userCfg, idle,
    { nowMs: new Date(2026, 11, 25).getTime() });
  assert.equal(during.seasonal, 'christmas');
  assert.equal(during.color, '#f87171'); // theme tint while it runs
  assert.equal(JSON.stringify(userCfg), snapshot); // config never overwritten
  // After the window: exactly the user's colour again, no defaults.
  const after = logic.resolveDisplay(userCfg, idle,
    { nowMs: new Date(2026, 4, 10).getTime() });
  assert.equal(after.seasonal, '');
  assert.equal(after.color, '#a78bfa');
  assert.equal(JSON.stringify(userCfg), snapshot);
  // Manual -> Off: same return to user settings.
  const manual = Object.assign({}, userCfg, { seasonal_theme: 'halloween' });
  assert.equal(logic.resolveDisplay(manual, idle).color, '#fb923c');
  const off = Object.assign({}, manual, { seasonal_theme: 'off' });
  const offDisplay = logic.resolveDisplay(off, idle);
  assert.equal(offDisplay.seasonal, '');
  assert.equal(offDisplay.color, '#a78bfa');
  // Style and other settings are never touched by the theme.
  const normalized = logic.normalizeConfig(userCfg);
  assert.equal(normalized.eye_style, 'cat');
  assert.equal(normalized.glow, 20);
  // Colour-per-state wins even during a holiday, and returns after.
  const stateCfg = Object.assign({}, userCfg,
    { state_colors: true, color_idle: '#00ff00' });
  assert.equal(logic.resolveDisplay(stateCfg, idle,
    { nowMs: new Date(2026, 11, 25).getTime() }).color, '#00ff00');
});

check('full priority: voice > alert > event > greeting > music > weather > sleep > idle', () => {
  const now = 1000000;
  const mk = (satState) => ({ states: {
    'assist_satellite.k': { state: satState, attributes: {} },
    'media_player.tv': { state: 'playing', attributes: { media_title: 'Song' } },
    'binary_sensor.doorbell': { state: 'on', attributes: { friendly_name: 'Doorbell' } },
    'weather.home': { state: 'sunny', attributes: {} },
  } });
  const cfg = { music_eyes: true, media_player_entity: 'media_player.tv',
    alert_eyes: true, alert_entity: 'binary_sensor.doorbell',
    weather_eyes: true, weather_entity: 'weather.home',
    auto_sleep: true, event_bridge: true, arrival_greeting: true };
  const opts = { nowMs: now, weatherPeek: true, sleeping: true,
    event: { message: 'Hi', expression: 'happy', color: '', until: now + 5000 },
    greeting: { label: 'Welcome home!', until: now + 5000 } };
  assert.equal(logic.resolveDisplay(cfg, mk('listening'), opts).mode, 'listening');
  assert.equal(logic.resolveDisplay(cfg, mk('idle'), opts).mode, 'alert');
  const noAlert = mk('idle');
  noAlert.states['binary_sensor.doorbell'].state = 'off';
  const ev = logic.resolveDisplay(cfg, noAlert, opts);
  assert.equal(ev.mode, 'event');
  assert.equal(ev.label, 'Hi');
  assert.equal(ev.expression, 'happy');
  const noEvent = Object.assign({}, opts, { event: null });
  assert.equal(logic.resolveDisplay(cfg, noAlert, noEvent).mode, 'greeting');
  const noGreet = Object.assign({}, noEvent, { greeting: null });
  assert.equal(logic.resolveDisplay(cfg, noAlert, noGreet).mode, 'music');
  const noMusic = mk('idle');
  noMusic.states['binary_sensor.doorbell'].state = 'off';
  noMusic.states['media_player.tv'].state = 'paused';
  const wx = logic.resolveDisplay(cfg, noMusic, noGreet);
  assert.equal(wx.mode, 'weather');
  assert.equal(wx.label, 'Sunny');
  assert.equal(wx.weather.face, 'sun');
  const noPeek = Object.assign({}, noGreet, { weatherPeek: false });
  assert.equal(logic.resolveDisplay(cfg, noMusic, noPeek).mode, 'sleep');
  const awake = Object.assign({}, noPeek, { sleeping: false });
  assert.equal(logic.resolveDisplay(cfg, noMusic, awake).mode, 'idle');
  // Expired event/greeting no longer win; demo never sleeps.
  const expired = Object.assign({}, opts, {
    event: { message: 'Hi', expression: 'happy', color: '', until: now - 1 },
    greeting: { label: 'Welcome!', until: now - 1 } });
  assert.equal(logic.resolveDisplay(cfg, noAlert, expired).mode, 'music');
  assert.equal(logic.resolveDisplay(
    Object.assign({}, cfg, { demo: true }), noMusic,
    Object.assign({}, noPeek, { demoState: 'idle' })).mode, 'idle');
  // Clock + now playing ride along in display.
  const full = logic.resolveDisplay(
    Object.assign({}, cfg, { show_clock: true, show_now_playing: true }),
    noAlert, opts);
  assert.ok(full.clock.length > 0);
  assert.equal(full.nowPlaying, 'Song');
});

check('editor sections + toggles for extras and holidays in source', () => {
  for (const needle of [
    'Mute overlay', 'Weather eyes', 'Auto-sleep', 'Arrival greeting',
    'Mouth & expressions', 'Clock & song title', 'Event bridge',
    'Holiday theme', 'Touch',
    "check('mute_overlay'", "check('weather_eyes'", "check('auto_sleep'",
    "check('arrival_greeting'", "check('show_mouth'", "check('show_expressions'",
    "check('show_clock'", "check('show_now_playing'", "check('event_bridge'",
    "check('follow_pointer'", "check('pet_eyes'",
    'seasonal_theme', 'weather_peek_interval', 'auto_sleep_minutes',
    'greeting_seconds', 'event_type', 'event_seconds',
    'data-muted', 'data-weather', 'data-season', 'data-expression',
    'season-christmas', 'season-canada_day', 'season-halloween',
    'season-birthday', 'season-easter', 'mute-slash', 'weather-sun',
    'mouth-talk', 'brow-happy', 'hearts', 'now-playing', 'subscribeEvents',
    '_unsubscribeEvents', 'pointermove', 'following',
  ]) {
    assert.ok(source.includes(needle), 'missing: ' + needle);
  }
  const readme = readFileSync(join(here, '..', 'README.md'), 'utf8');
  for (const key of ['mute_overlay', 'mute_entity', 'mute_show_label',
                     'weather_eyes', 'weather_entity', 'weather_peek_interval',
                     'weather_peek_seconds', 'auto_sleep', 'auto_sleep_minutes',
                     'arrival_greeting', 'greeting_entity', 'greeting_seconds',
                     'greeting_text', 'show_mouth', 'show_expressions',
                     'show_clock', 'clock_show_date', 'show_now_playing',
                     'event_bridge', 'event_type', 'event_seconds',
                     'seasonal_theme', 'holiday_lead_days', 'follow_pointer', 'pet_eyes']) {
    assert.ok(readme.includes('`' + key + '`'), 'README missing ' + key);
  }
});

check('timer spin ring animation name matches its keyframes', () => {
  const spin = source.match(/\.timer-ring\.spin \{ animation: ([\w-]+)/);
  assert.ok(spin, 'spin rule present');
  assert.ok(source.includes('@keyframes ' + spin[1] + ' {'),
    'keyframes exist for ' + spin[1]);
  // Every animation name used in the card CSS has matching keyframes.
  const used = new Set();
  for (const m of source.matchAll(/animation: (ae-[\w-]+)/g)) used.add(m[1]);
  assert.ok(used.size >= 10);
  for (const name of used) {
    assert.ok(source.includes('@keyframes ' + name + ' {'),
      'missing keyframes: ' + name);
  }
});

check('weather peeks every 60s do not starve auto-sleep at 5min', () => {
  const cfg = { auto_sleep: true, auto_sleep_minutes: 5,
    weather_eyes: true, weather_entity: 'weather.home',
    weather_peek_interval: 60, weather_peek_seconds: 6 };
  // Simulate the card clock: plain idle from t=0, a 6s weather peek
  // every 60s. Sleep must be due at t=5min despite the peeks.
  let idleSince = null;
  let sleptAt = null;
  for (let t = 0; t <= 6 * 60000; t += 1000) {
    const peeking = t > 0 && (t % 60000) < 6000;
    const mode = peeking ? 'weather' : 'idle';
    idleSince = logic.nextIdleSince(idleSince, mode, 'idle', t);
    if (mode === 'idle' && logic.isSleepDue(cfg, idleSince, t)) {
      sleptAt = t;
      break;
    }
  }
  // Due at exactly 5:00 (a peek is on screen that second, so the
  // sleep face itself shows when the peek ends at 5:06).
  assert.equal(logic.isSleepDue(cfg, 0, 5 * 60000), true);
  assert.equal(sleptAt, 306000);
  // Busy / alert / music / event / greeting reset the clock (wake).
  for (const mode of ['listening', 'processing', 'responding', 'alert',
                      'music', 'event', 'greeting', 'unavailable']) {
    assert.equal(logic.nextIdleSince(0, mode, 'idle', 999000), null, mode);
  }
  // Weather and sleep modes keep the original start; idle starts it.
  assert.equal(logic.nextIdleSince(1234, 'weather', 'idle', 999000), 1234);
  assert.equal(logic.nextIdleSince(1234, 'sleep', 'idle', 999000), 1234);
  assert.equal(logic.nextIdleSince(null, 'idle', 'idle', 5000), 5000);
  assert.equal(logic.nextIdleSince(null, 'weather', 'idle', 5000), 5000);
});

check('presets: save/load/delete normalization + name sanitizing', () => {
  const base = { entity: 'assist_satellite.kitchen',
    entities: ['assist_satellite.bedroom'], color: '#a78bfa',
    eye_style: 'cat', glow: 20, timer_entity: 'timer.pasta',
    media_player_entity: 'media_player.tv', demo: true };
  const saved = logic.savePreset(base, '  Kitchen   night  ');
  assert.ok(saved);
  assert.deepEqual(Object.keys(saved.presets), ['Kitchen night']);
  const snap = saved.presets['Kitchen night'];
  assert.equal(snap.color, '#a78bfa');
  assert.equal(snap.eye_style, 'cat');
  assert.equal(snap.glow, 20);
  // Entity picks / demo are not saved into the preset.
  for (const k of logic.presetEntityKeys) assert.ok(!(k in snap), k);
  assert.ok(!('demo' in snap) && !('presets' in snap) && !('type' in snap));
  // Duplicate name (any casing) overwrites, does not add a second.
  const changed = Object.assign({}, saved, { color: '#4ade80' });
  const overwritten = logic.savePreset(changed, 'kitchen NIGHT');
  assert.deepEqual(Object.keys(overwritten.presets), ['kitchen NIGHT']);
  assert.equal(overwritten.presets['kitchen NIGHT'].color, '#4ade80');
  // Unusable names save nothing.
  assert.equal(logic.savePreset(base, ''), null);
  assert.equal(logic.savePreset(base, '   '), null);
  assert.equal(logic.savePreset(base, '<>"'), null);
  assert.equal(logic.sanitizePresetName('<b>Hi</b> "there"'), 'bHi/b there');
  assert.equal(logic.sanitizePresetName('x'.repeat(80)).length,
    logic.presetNameMax);
  // Delete removes only that preset.
  const two = logic.savePreset(saved, 'Party');
  assert.equal(Object.keys(two.presets).length, 2);
  const deleted = logic.deletePreset(two, 'kitchen night');
  assert.deepEqual(Object.keys(deleted.presets), ['Party']);
  // Cap: a new name past the cap is refused, overwriting still works.
  let full = {};
  for (let i = 0; i < logic.presetMax; i++) {
    full = logic.savePreset(full, 'Preset ' + i);
    assert.ok(full, 'save ' + i);
  }
  assert.equal(Object.keys(full.presets).length, logic.presetMax);
  assert.equal(logic.savePreset(full, 'One too many'), null);
  assert.ok(logic.savePreset(full, 'Preset 0'));
});

check('presets: load preserves entities + presets list + demo', () => {
  const current = { type: 'custom:assist-eyes-card',
    entity: 'assist_satellite.kitchen',
    entities: ['assist_satellite.bedroom'],
    timer_entity: 'timer.pasta', media_player_entity: 'media_player.tv',
    alert_entity: 'binary_sensor.doorbell', mute_entity: 'switch.mute',
    weather_entity: 'weather.home', greeting_entity: 'person.kris',
    demo: true, color: '#111111', popup_mode: true,
    presets: { Mine: { color: '#f472b6', eye_style: 'cat' } },
    custom_unknown_key: 'keep-me' };
  const loaded = logic.applyPreset(current,
    { color: '#22d3ee', eye_style: 'robot', glow: 24 });
  assert.equal(loaded.color, '#22d3ee');
  assert.equal(loaded.eye_style, 'robot');
  assert.equal(loaded.glow, 24);
  // Unspecified look settings go back to defaults (popup was on).
  assert.equal(loaded.popup_mode, false);
  // Entity picks, presets, demo, unknown keys survive the load.
  assert.equal(loaded.entity, 'assist_satellite.kitchen');
  assert.deepEqual(loaded.entities, ['assist_satellite.bedroom']);
  assert.equal(loaded.timer_entity, 'timer.pasta');
  assert.equal(loaded.media_player_entity, 'media_player.tv');
  assert.equal(loaded.alert_entity, 'binary_sensor.doorbell');
  assert.equal(loaded.mute_entity, 'switch.mute');
  assert.equal(loaded.weather_entity, 'weather.home');
  assert.equal(loaded.greeting_entity, 'person.kris');
  assert.equal(loaded.demo, true);
  assert.equal(loaded.custom_unknown_key, 'keep-me');
  assert.deepEqual(Object.keys(loaded.presets), ['Mine']);
  assert.equal(loaded.presets.Mine.color, '#f472b6');
  // Even a preset that (in YAML) carries entity keys cannot move them.
  const sneaky = logic.applyPreset(current,
    { entity: 'assist_satellite.evil', timer_entity: 'timer.evil',
      presets: { Evil: { color: '#000000' } }, demo: false,
      color: '#00ff00' });
  assert.equal(sneaky.entity, 'assist_satellite.kitchen');
  assert.equal(sneaky.timer_entity, 'timer.pasta');
  assert.deepEqual(Object.keys(sneaky.presets), ['Mine']);
  assert.equal(sneaky.demo, true);
  assert.equal(sneaky.color, '#00ff00');
});

check('presets: invalid preset data never crashes, built-ins valid', () => {
  assert.deepEqual(logic.normalizePresets(null), {});
  assert.deepEqual(logic.normalizePresets('junk'), {});
  assert.deepEqual(logic.normalizePresets([1, 2]), {});
  const messy = logic.normalizePresets({
    Good: { color: '#00ff00', glow: 'banana', eye_style: 'dragon',
            entity: 'assist_satellite.evil', junk_key: 1 },
    Bad: 'not an object',
    AlsoBad: 42,
    '<>': { color: '#ffffff' },
    '': { color: '#ffffff' },
  });
  assert.deepEqual(Object.keys(messy), ['Good']);
  assert.equal(messy.Good.color, '#00ff00');
  assert.equal(messy.Good.glow, 12); // invalid falls back
  assert.equal(messy.Good.eye_style, 'round');
  assert.ok(!('entity' in messy.Good) && !('junk_key' in messy.Good));
  assert.equal(logic.applyPreset({}, null), null);
  assert.equal(logic.applyPreset({}, 'junk'), null);
  assert.doesNotThrow(() => logic.normalizeConfig({ presets: 'junk' }));
  assert.deepEqual(logic.normalizeConfig({}).presets, {});
  // Built-in pack: a bunch, unique names, every one a valid config
  // that loads without touching entity picks.
  assert.ok(logic.builtinPresets.length >= 8);
  const names = logic.builtinPresets.map((p) => p.name);
  assert.equal(new Set(names).size, names.length);
  for (const p of logic.builtinPresets) {
    assert.ok(p.description && p.description.length > 0, p.name);
    const normalized = logic.normalizePresetSettings(p.settings);
    assert.ok(normalized, p.name);
    for (const k of Object.keys(p.settings)) {
      assert.ok(logic.presetSettingKeys.includes(k),
        p.name + ' uses non-setting key ' + k);
    }
    const loaded = logic.applyPreset(
      { entity: 'assist_satellite.kitchen', presets: { Mine: {} } },
      p.settings);
    assert.equal(loaded.entity, 'assist_satellite.kitchen', p.name);
    assert.deepEqual(Object.keys(loaded.presets), ['Mine'], p.name);
    assert.doesNotThrow(() => logic.normalizeConfig(loaded), p.name);
  }
  const jarvis = logic.builtinPresets.find((p) => p.name === 'Jarvis');
  assert.equal(jarvis.settings.eye_style, 'robot');
  const hal = logic.builtinPresets.find((p) => p.name === 'HAL');
  assert.equal(hal.settings.popup_mode, true);
  const christmas = logic.builtinPresets.find((p) => p.name === 'Christmas');
  assert.equal(christmas.settings.seasonal_theme, 'auto');
});

check('editor presets section + holiday artwork in source', () => {
  for (const needle of [
    "section(t('sec_presets')", 'id="preset-name"', 'id="preset-save"',
    'data-preset-load', 'data-preset-delete', 'data-builtin-load',
    'Save will replace it', 'Built-in presets', 'Your presets',
    'season-fall-a', 'season-twinkle', 'season-sway',
    '@keyframes ae-season-fall', 'ae-grad-red', 'season-christmas',
    'season-new_year', 'season-valentines', 'season-st_patricks',
    'season-thanksgiving', 'season-winter', 'season-summer',
  ]) {
    assert.ok(source.includes(needle), 'missing: ' + needle);
  }
  const readme = readFileSync(join(here, '..', 'README.md'), 'utf8');
  assert.ok(readme.includes('`presets`'), 'README missing presets');
  assert.ok(readme.includes('Jarvis'), 'README missing built-in presets');
});

check('language: auto from hass, manual wins, fallback English', () => {
  assert.equal(logic.resolveLanguage({}, null), 'en');
  assert.equal(logic.resolveLanguage({}, { language: 'fr' }), 'fr');
  assert.equal(logic.resolveLanguage({}, { language: 'fr-CA' }), 'fr');
  assert.equal(logic.resolveLanguage({}, { locale: { language: 'de' } }), 'de');
  assert.equal(logic.resolveLanguage({ language: 'es' }, { language: 'fr' }), 'es');
  assert.equal(logic.resolveLanguage({ language: 'pt-BR' }, null), 'pt');
  assert.equal(logic.resolveLanguage({ language: 'zh-Hans' }, null), 'zh');
  assert.equal(logic.resolveLanguage({ language: 'no' }, null), 'nb');
  assert.equal(logic.resolveLanguage({ language: 'xx' }, { language: 'it' }), 'it');
  assert.equal(logic.resolveLanguage({}, { language: 'xx-YY' }), 'en');
  assert.equal(logic.normalizeConfig({}).language, 'auto');
  assert.equal(logic.normalizeConfig({ language: 'FR' }).language, 'fr');
  assert.equal(logic.normalizeConfig({ language: 'klingon' }).language, 'auto');
  assert.equal(logic.normalizeConfig({ language: 42 }).language, 'auto');
});

check('language: every language has every key, labels translate', () => {
  const enKeys = Object.keys(logic.i18n.en).sort();
  assert.equal(logic.languageCodes.length, 16);
  for (const code of logic.languageCodes) {
    assert.deepEqual(Object.keys(logic.i18n[code]).sort(), enKeys, code);
    for (const k of enKeys) {
      assert.ok(typeof logic.i18n[code][k] === 'string' &&
        logic.i18n[code][k].length > 0, code + ' ' + k);
    }
  }
  // Sample labels per language (state, muted, greeting, weather).
  assert.equal(logic.labelFor({ language: 'fr' }, 'listening'), 'Écoute');
  assert.equal(logic.labelFor({ language: 'de' }, 'processing'), 'Nachdenken');
  assert.equal(logic.labelFor({ language: 'ja' }, 'unavailable'),
    logic.i18n.ja.offline);
  assert.notEqual(logic.i18n.ja.offline, 'Offline');
  assert.equal(logic.translate('es', 'muted'), 'Silenciado');
  assert.equal(logic.translate('xx', 'idle'), 'Idle'); // fallback, never blank
  assert.equal(logic.translate('fr', 'no_such_key'), 'no_such_key');
  const hass = { states: { 'person.kris': { state: 'home',
    attributes: { friendly_name: 'Kris' } } } };
  assert.equal(logic.greetingLabel(
    { language: 'fr', greeting_entity: 'person.kris' }, hass),
    'Bon retour à la maison, Kris !');
  // Custom text always wins over translations.
  assert.equal(logic.greetingLabel(
    { language: 'fr', greeting_text: 'Hey!' }, hass), 'Hey!');
  assert.equal(logic.labelFor({ language: 'fr', label: 'Cuisine' }, 'idle'),
    'Cuisine');
  const wx = { states: { 'weather.home': { state: 'rainy', attributes: {} } } };
  assert.equal(logic.resolveWeather(
    { language: 'de', weather_eyes: true, weather_entity: 'weather.home' },
    wx).label, 'Regnerisch');
  // Display resolution carries the language through.
  const idle = { language: 'nl', states: {
    'assist_satellite.k': { state: 'idle', attributes: {} } } };
  const d = logic.resolveDisplay({}, idle);
  assert.equal(d.language, 'nl');
  assert.equal(d.label, logic.i18n.nl.idle);
  // Clock uses the chosen locale (24h for German, no AM/PM).
  const t = new Date(2026, 11, 22, 13, 5).getTime();
  assert.ok(!/AM|PM/.test(logic.formatClock(t, true, 'de-DE')));
  assert.equal(logic.formatClock(t, false), '1:05 PM'); // English unchanged
});

check('country: auto from hass config / language region, manual wins', () => {
  assert.equal(logic.resolveCountry({}, null), '');
  assert.equal(logic.resolveCountry({}, { config: { country: 'CA' } }), 'CA');
  assert.equal(logic.resolveCountry({}, { config: { country: 'ca' } }), 'CA');
  assert.equal(logic.resolveCountry({}, { language: 'fr-CA' }), 'CA');
  assert.equal(logic.resolveCountry({}, { language: 'de-DE' }), 'DE');
  assert.equal(logic.resolveCountry({ country: 'US' },
    { config: { country: 'CA' } }), 'US');
  assert.equal(logic.resolveCountry({ country: 'INTL' }, null), 'INTL');
  assert.equal(logic.resolveCountry({ country: 'XX' },
    { config: { country: 'FR' } }), 'FR');
  assert.equal(logic.normalizeConfig({}).country, 'auto');
  assert.equal(logic.normalizeConfig({ country: 'us' }).country, 'US');
  assert.equal(logic.normalizeConfig({ country: 'narnia' }).country, 'auto');
  assert.ok(logic.countries.length >= 24);
});

check('country holidays: national days only in their country', () => {
  const on = (y, m, d, country, lead) =>
    logic.seasonalThemeForDate(new Date(y, m - 1, d), lead === undefined ? 0 : lead, country);
  assert.equal(on(2026, 7, 1, 'CA'), 'canada_day');
  assert.equal(on(2026, 7, 1, 'US'), 'summer'); // no Canada Day in the US
  assert.equal(on(2026, 7, 4, 'US'), 'celebration');
  assert.equal(on(2026, 7, 4, 'CA'), 'summer');
  assert.equal(on(2026, 1, 26, 'AU'), 'celebration');
  assert.equal(on(2026, 1, 26, 'CA'), 'winter');
  assert.equal(on(2026, 4, 27, 'NL'), 'celebration'); // King's Day
  assert.equal(on(2026, 7, 14, 'FR'), 'celebration'); // Bastille Day
  assert.equal(on(2026, 10, 3, 'DE'), 'celebration'); // German Unity
  assert.equal(on(2026, 3, 17, 'IE'), 'st_patricks');
  assert.equal(on(2026, 3, 17, 'DE'), ''); // not a German holiday here
  assert.equal(on(2026, 3, 17, 'INTL'), '');
  assert.equal(on(2026, 7, 1, 'INTL'), 'summer');
  assert.equal(on(2026, 12, 25, 'INTL'), 'christmas');
  assert.equal(on(2026, 10, 31, 'INTL'), 'halloween');
  // Thanksgiving follows the country.
  assert.equal(on(2026, 10, 12, 'CA'), 'thanksgiving');
  assert.equal(on(2026, 10, 12, 'US'), '');
  assert.equal(on(2026, 11, 26, 'US'), 'thanksgiving');
  assert.equal(on(2026, 11, 26, 'CA'), '');
  // Southern hemisphere seasons swap.
  assert.equal(on(2026, 12, 15, 'AU'), 'summer');
  assert.equal(on(2026, 7, 15, 'AU'), 'winter');
  assert.equal(on(2026, 12, 15, 'CA'), 'winter');
  // Carnival (Easter-47) and Orthodox Easter are computed, not guessed.
  assert.equal(on(2026, 2, 17, 'BR'), 'celebration'); // Shrove Tuesday 2026
  assert.deepEqual(
    (() => { const d = logic.orthodoxEaster(2026);
      return [d.getMonth() + 1, d.getDate()]; })(), [4, 12]);
  assert.equal(on(2026, 4, 12, 'UA'), 'easter');
  // Per-holiday tint rides along (King's Day orange).
  const kings = logic.seasonalInfoForDate(new Date(2026, 3, 27), 0, 'NL');
  assert.deepEqual(kings, { theme: 'celebration', color: '#fb923c' });
  // Lead days still apply to national days.
  assert.equal(on(2026, 6, 27, 'US', 7), 'celebration'); // Jul 4 - 7
  // Auto with hass country resolves through config.
  const ms = new Date(2026, 6, 4).getTime();
  assert.equal(logic.resolveSeasonal(
    { seasonal_theme: 'auto', holiday_lead_days: 0 }, ms,
    { config: { country: 'US' } }), 'celebration');
  assert.equal(logic.resolveSeasonal(
    { seasonal_theme: 'auto', holiday_lead_days: 0, country: 'CA' }, ms,
    { config: { country: 'US' } }), 'summer');
  // No country info anywhere: the original worldwide set, unchanged.
  assert.equal(logic.resolveSeasonal(
    { seasonal_theme: 'auto', holiday_lead_days: 0 },
    new Date(2026, 6, 1).getTime(), null), 'canada_day');
});

// Regression: holiday windows are local calendar days, not epoch ms.
// Raw ms-per-day math shifted windows by an hour across DST and dropped
// their last day (carnival in America/St_Johns). This suite is run
// under TZ=UTC, America/St_Johns, Australia/Sydney and
// Pacific/Kiritimati; every assertion below must hold in all of them.
check('holiday windows use local calendar days across DST', () => {
  const on = (y, m, d, country, lead) =>
    logic.seasonalThemeForDate(new Date(y, m - 1, d), lead === undefined ? 0 : lead, country);
  // Carnival = Easter-47 crosses spring-forward in the northern
  // hemisphere and fall-back in the southern (Sydney DST ends Apr 5).
  assert.equal(on(2026, 2, 16, 'BR'), 'celebration'); // Carnival Monday
  assert.equal(on(2026, 2, 17, 'BR'), 'celebration'); // Shrove Tuesday
  assert.equal(on(2026, 2, 18, 'BR'), 'summer'); // window has ended
  // Easter window edges (Good Friday Apr 3 - Easter Monday Apr 6, 2026).
  assert.equal(on(2026, 4, 3, 'CA'), 'easter');
  assert.equal(on(2026, 4, 6, 'CA'), 'easter');
  assert.equal(on(2026, 4, 7, 'CA'), '');
  // Orthodox Easter window edges (Apr 12, 2026).
  assert.equal(on(2026, 4, 10, 'UA'), 'easter');
  assert.equal(on(2026, 4, 13, 'UA'), 'easter');
  // Lead days crossing spring-forward (Mar 8, 2026 in CA/US):
  // St Patrick's Mar 17 with 14 lead days starts exactly Mar 3.
  assert.equal(on(2026, 3, 3, 'IE', 14), 'st_patricks');
  assert.equal(on(2026, 3, 2, 'IE', 14), '');
  // Lead days crossing fall-back (Nov 1, 2026 in CA/US):
  // Christmas Dec 24 with 30 lead days starts exactly Nov 24 and
  // outranks Thanksgiving's lead window the day before.
  assert.equal(on(2026, 11, 24, 'US', 30), 'christmas');
  assert.equal(on(2026, 11, 23, 'US', 30), 'thanksgiving');
  assert.equal(on(2026, 10, 31, 'US', 30), 'halloween');
  // National-day lead boundary (Jul 4 - 7 = Jun 27, exactly).
  assert.equal(on(2026, 6, 27, 'US', 7), 'celebration');
  assert.equal(on(2026, 6, 26, 'US', 7), 'summer');
  // Season end boundary: southern summer ends Feb 28, northern
  // winter ends Feb 28 (2026 is not a leap year).
  assert.equal(on(2026, 2, 28, 'AU'), 'summer');
  assert.equal(on(2026, 3, 1, 'AU'), '');
  assert.equal(on(2026, 2, 28, 'CA'), 'winter');
  assert.equal(on(2026, 3, 1, 'CA'), '');
});

check('editor language + country pickers in source', () => {
  for (const needle of [
    "t('sec_language_country')", 'id="language"', 'id="country"',
    'ASSIST_EYES_LANGUAGES', 'ASSIST_EYES_COUNTRIES', 'countryName',
    'hol_celebration', 'data-season="celebration"',
  ]) {
    assert.ok(source.includes(needle), 'missing: ' + needle);
  }
  const readme = readFileSync(join(here, '..', 'README.md'), 'utf8');
  for (const key of ['language', 'country']) {
    assert.ok(readme.includes('`' + key + '`'), 'README missing ' + key);
  }
});

check('screen detection: device classification probes', () => {
  const phone = logic.classifyScreen({ screenWidth: 390, screenHeight: 844, innerWidth: 390, innerHeight: 844, devicePixelRatio: 3, coarsePointer: true });
  assert.equal(phone.deviceClass, 'phone');
  assert.equal(phone.orientation, 'portrait');
  assert.equal(phone.devicePixelRatio, 3);
  assert.equal(logic.classifyScreen({ innerWidth: 844, innerHeight: 390, coarsePointer: true }).deviceClass, 'phone');
  assert.equal(logic.classifyScreen({ innerWidth: 320, innerHeight: 568, coarsePointer: true }).deviceClass, 'phone');
  const tablet = logic.classifyScreen({ innerWidth: 1280, innerHeight: 800, coarsePointer: true });
  assert.equal(tablet.deviceClass, 'tablet');
  assert.equal(tablet.orientation, 'landscape');
  assert.equal(logic.classifyScreen({ innerWidth: 1920, innerHeight: 1080, coarsePointer: true }).deviceClass, 'wall');
  assert.equal(logic.classifyScreen({ innerWidth: 2560, innerHeight: 1440, coarsePointer: false }).deviceClass, 'desktop');
  assert.equal(logic.classifyScreen({}).deviceClass, 'desktop');
  assert.equal(logic.classifyScreen(null).width, 1024);
});

check('auto size: target per device, container caps it', () => {
  const phone = logic.autoSize({ innerWidth: 390, innerHeight: 844, coarsePointer: true });
  assert.equal(phone.stageMaxWidth, 500); // same as old Medium: no shrink
  assert.equal(phone.textScale, 1);
  const wall = logic.autoSize({ innerWidth: 1920, innerHeight: 1080, coarsePointer: true });
  assert.equal(wall.stageMaxWidth, 920);
  assert.equal(wall.textScale, 1.5);
  const capped = logic.autoSize({ innerWidth: 1920, innerHeight: 1080, coarsePointer: true }, 300);
  assert.equal(capped.stageMaxWidth, 300);
  assert.equal(capped.targetStageMaxWidth, 920);
  assert.equal(logic.autoSize({ innerWidth: 1280, innerHeight: 800, coarsePointer: true }, 200).stageMaxWidth, 200);
});

check('size setting: auto/fill normalize, grid + card size', () => {
  assert.equal(logic.normalizeConfig({ size: 'auto' }).size, 'auto');
  assert.equal(logic.normalizeConfig({ size: 'fill' }).size, 'fill');
  assert.equal(logic.normalizeConfig({ size: 'large' }).size, 'large');
  assert.equal(logic.normalizeConfig({ size: 'huge' }).size, 'auto');
  const wallEnv = { innerWidth: 1920, innerHeight: 1080, coarsePointer: true };
  assert.equal(logic.cardSizeFor('auto', wallEnv), 8);
  assert.equal(logic.cardSizeFor('small', wallEnv), 3);
  assert.equal(logic.cardSizeFor('fill', wallEnv), 8);
  const grid = logic.gridOptions('auto', wallEnv);
  assert.equal(grid.columns, 12);
  assert.equal(grid.rows, 8);
  assert.ok(grid.min_columns <= 6 && grid.max_rows >= grid.rows);
  assert.equal(logic.gridOptions('medium', wallEnv).rows, 4);
  for (const needle of ['getGridOptions', 'getCardSize', 'visualViewport',
                        'orientationchange', "t('size_auto')", "t('size_detected'"]) {
    assert.ok(source.includes(needle), 'missing: ' + needle);
  }
});

console.log('\n' + passed + ' checks passed');
