# Assist Eyes

[![Downloads](https://img.shields.io/github/downloads/krisrice1990-alt/assist-eyes-card/latest/total.svg?label=downloads&cacheSeconds=300)](https://github.com/krisrice1990-alt/assist-eyes-card/releases/latest)

Animated eyes for your Home Assistant voice satellite, on your dashboard.

The eyes are drawn in code (SVG + CSS) in one small JavaScript file.
No image files, nothing else to download, any colour you want.

| Satellite state | Eyes |
| --- | --- |
| `idle` | Slow blink, looks around, dimmed (optional) |
| `listening` | Eyes wide, soft pulse rings |
| `processing` | Pupils scan side to side, thinking dots |
| `responding` | Bounce and squint, mouth shows |
| unavailable / missing | Eyes closed, grey, "Offline" |

Tap the card to open the satellite's more-info dialog.

## Install

### HACS / Marketplace (custom repository)

1. Open **HACS** (Home Assistant 2026.11 and later: **Settings → Marketplace**).
2. Menu (⋮) → **Custom repositories**.
3. Add `https://github.com/krisrice1990-alt/assist-eyes-card`, category **Dashboard**.
4. Find **Assist Eyes**, download it, reload your browser.
5. Edit a dashboard → Add card → search **Assist Eyes**.

### Manual

1. Copy `assist-eyes-card.js` to your Home Assistant `config/www/` folder.
   If the `www` folder does not exist yet, creating it is normal.
2. Settings → Dashboards → ⋮ → Resources → Add resource:
   - URL: `/local/assist-eyes-card.js`
   - Type: JavaScript module
3. Edit a dashboard → Add card → search **Assist Eyes**.

## Setup

Everything is in the visual editor — no YAML needed. Pick your voice
satellite, colour, glow, size and toggles.

If you don't pick a satellite, the card auto-finds the first
`assist_satellite.*` entity in your Home Assistant.

## Configuration

| Option | Default | What it does |
| --- | --- | --- |
| `entity` | auto-find | Voice satellite entity, e.g. `assist_satellite.voice_pe` |
| `entities` | — | Extra satellites to watch. Most active state wins: responding > listening > processing > idle |
| `color` | `#38bdf8` | Any CSS colour: hex, `rgb(...)`, a colour name, or `var(--primary-color)` |
| `glow` | `12` | Glow strength, 0–40 |
| `size` | `medium` | `small`, `medium` or `large` |
| `background` | `card` | `card` or `transparent` |
| `hide_when_idle` | `false` | Hide the card while the satellite is idle |
| `dim_when_idle` | `true` | Dim the eyes while idle |
| `show_label` | `true` | Show the state label under the eyes |
| `label` | — | Custom label text, overrides the state label |
| `demo` | `false` | Cycle through all states, ignore the satellite |
| `tap_action` | more-info | `{action: more-info}`, `{action: none}`, or `{action: navigate, navigation_path: /lovelace/voice}` |

### YAML example

```yaml
type: custom:assist-eyes-card
entity: assist_satellite.voice_pe
color: "#a78bfa"
glow: 16
size: large
```

## Demo without Home Assistant

Open `demo.html` in a browser. It loads the real card file with a fake
satellite and lets you switch states, colour, glow and size.

## Honest limits

- v0.1.0, first build. **Not yet proven on a live Home Assistant** —
  logic tests and a standalone demo pass, but the real test is installing
  it and talking to a satellite.
- Eyes only: no timer/alarm, music equalizer or mute overlay yet.
  Those need extra entities and are planned only if wanted.
- The card only displays state. It does not listen, record, or control
  anything, and it needs an existing voice satellite to react to
  (or demo mode).

## Support

- Donate: [PayPal](https://paypal.me/ricearoni420)

## Licence

MIT — see [LICENSE](LICENSE).
