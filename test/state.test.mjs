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
  assert.equal(cfg.size, 'medium');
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
  assert.equal(cfg.size, 'medium');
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
  // The one allowed URL is the documentationURL pointing at the repo.
  const repoUrl = 'https://github.com/krisrice1990-alt/assist-eyes-card';
  assert.ok(source.includes("documentationURL: '" + repoUrl + "'"), 'missing documentationURL');
  assert.ok(!/https?:\/\//.test(source.split(repoUrl).join('')), 'has another external URL');
  const readme = readFileSync(join(here, '..', 'README.md'), 'utf8');
  assert.ok(readme.includes(repoUrl), 'README install steps missing repo URL');
  assert.ok(!/\.gif|\.png|\.jpg|\.mp4/i.test(source), 'references an image/video asset');
  assert.ok(!/nabu/i.test(source), 'mentions Nabu');
});

console.log('\n' + passed + ' checks passed');
