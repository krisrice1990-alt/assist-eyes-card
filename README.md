# Assist Eyes

[![Downloads](https://img.shields.io/github/downloads/krisrice1990-alt/assist-eyes-card/latest/total.svg?label=downloads&cacheSeconds=300)](https://github.com/krisrice1990-alt/assist-eyes-card/releases/latest)
[![Support](https://img.shields.io/badge/support-PayPal-00457C?logo=paypal&logoColor=white)](https://paypal.me/ricearoni420)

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

Tap the card to open the satellite's more-info dialog (hold and
double-tap can do their own thing — see Tap actions).

## Optional extras

Every extra is **off by default** and has its own on/off toggle in the
visual editor, in its own section. Turn on only what you want:

- **Eye styles** — Round, Robot ring, Cat, Sleepy. Blink speed slider,
  look-around on/off.
- **Colour per state** — a different eye colour for idle / listening /
  thinking / speaking / offline.
- **Timer eyes** — a countdown ring around the eyes plus the time left
  underneath while a timer runs. Pick a timer entity, or leave it empty
  to auto-find an active `timer.*` or a voice satellite Timer list
  entity (Home Assistant 2026.12).
- **Music eyes** — pick a media player; while it plays and the satellite
  is idle, the eyes dance with equalizer bars.
- **Alert eyes** — pick a doorbell / motion / alarm entity; while it is
  on, the eyes flash red and the label shows its name.
- **Pop-up mode** — for wall tablets: the eyes go full screen when the
  satellite wakes, and hide again a set number of seconds after it goes
  back to idle.
- **Night dim** — dim the eyes to a set brightness inside a night window
  (overnight windows like 22:00 → 07:00 work).
- **Tap actions** — tap, hold and double-tap can each open more-info, go
  to a dashboard page, or do nothing.
- **Room name** — show the name of the satellite that is active.
- **Mute overlay** — pick a mute switch / binary sensor / input boolean;
  while it is on, a red slash + muted badge show over the eyes in any
  state, with an optional "Muted" label.
- **Weather eyes** — pick a weather entity; while idle the eyes peek at
  the weather every so often (sun, moon, cloud, rain, snow, storm, fog,
  wind) and react shortly after the weather changes.
- **Auto-sleep** — after a set number of idle minutes the eyes doze off
  (droopy lids, slow breathing, Z). Wakes on satellite activity, alert,
  event or tap. Never in demo mode.
- **Arrival greeting** — pick a person / device tracker; when they come
  home the eyes go happy with a "Welcome home!" label (custom text
  optional). No greeting on first load.
- **Mouth & expressions** — a mouth in every state (smile, talking, sad,
  flat) and expression brows (happy / alert / sad). The speaking mouth
  already shows while responding either way.
- **Clock & song title** — time (optional date) under the eyes, and the
  playing song's title + artist from the Music eyes media player. Long
  titles scroll, unless your device asks for reduced motion.
- **Event bridge** — automations fire an event and the eyes show the
  message + expression for a few seconds. See the example below.
- **Holiday theme** — one setting: **Off** (the default), **Auto**
  (changes automatically on each holiday in your country, back to
  normal after), or pick any single holiday yourself. Christmas,
  New Year, Valentine's, St Patrick's, Easter, Halloween, Canada Day,
  Thanksgiving, Birthday, Winter snow, Summer sun and a generic
  Celebration (national days) — professional Twemoji artwork (trees,
  pumpkins, cakes, sunglasses on the eyes…) embedded in the file, with
  falling snow/confetti and sparkle animations (animations respect
  your device's reduced-motion setting). See Credits.
- **Language & country** — the card and its editor speak 16 languages
  and holiday Auto follows your country's calendar. Both default to
  **Auto** (your Home Assistant language/country); pick either one
  yourself in the editor. See Language & country below.
- **Auto size** — the card detects your screen (phone, tablet, wall
  panel or desktop) and sizes itself to fit. See Size below.
- **Touch** — eyes follow your finger/cursor, and/or "pet it": tap the
  eyes for a happy blink + hearts. Petting happens in addition to the
  tap action — tap / hold / double-tap actions still run as configured.
- **Presets** — save the current settings under a name, load them back
  in one tap, or start from a built-in look (Jarvis, HAL, Cat, Sleepy
  Night, Party, Minimal, Wall Tablet, Christmas). See Presets below.

### What wins when several things happen at once

1. **Listening / thinking / speaking** — the voice assistant always wins.
2. **Alert** — beats everything below, never interrupts the assistant.
3. **Event message** — from the event bridge.
4. **Arrival greeting.**
5. **Music** — only while the satellite is idle.
6. **Weather peek** — brief, while idle.
7. **Auto-sleep** — long plain idle.
8. **Idle / offline.**

The timer ring + countdown and the mute overlay sit on top of any of
these. `hide_when_idle` only hides plain idle — alert, event, greeting,
music, weather, sleep eyes and a visible pop-up stay on screen.

### Holiday theme: Auto windows

With `seasonal_theme: auto` the theme changes by date, stays on for the
whole holiday, then goes back to normal after. Each holiday has a base
window (the holiday itself), and `holiday_lead_days` (0–30, default 7)
controls how many days before it the theme starts: 0 = only on the
holiday, 7 = a week of build-up, 30 = a whole month (Christmas from
Nov 24).

| Theme | Base window | With the default 7 lead days |
| --- | --- | --- |
| Christmas | Dec 24–26 | Dec 17–26 |
| New Year | Dec 31 – Jan 1 | Dec 27 – Jan 1 (Christmas wins Dec 24–26) |
| Valentine's | Feb 14 | Feb 7–14 |
| St Patrick's | Mar 17 | Mar 10–17 |
| Easter | Good Friday – Easter Monday | 7 days before Good Friday – Easter Monday (Easter Sunday computed properly) |
| Canada Day | Jul 1 | Jun 24 – Jul 1 |
| Halloween | Oct 31 | Oct 24–31 |
| Thanksgiving | Canada: Sat before – 2nd Mon of Oct · US: 4th Thu of Nov – Sun | 7 days before each |
| Summer sun | Jun 21 – Aug 31 | Same (seasons don't get lead days) |
| Winter snow | Dec – Feb, outside the holidays above | Same |
| Birthday | Manual only | Pick it yourself; a manual pick stays until you change it |

When big lead days make windows overlap, the holiday higher in the
table wins. The theme tints the eyes and adds its hat/accent. Alert red,
an event colour and colour-per-state still win over the theme tint, and
offline stays grey.

The theme is a temporary overlay only — it never changes your settings.
When the holiday ends (or you switch Auto/manual back to Off), the eyes
go back to exactly what you picked: your colour, style, state colours
and every other setting, just as configured.

### Language & country

Two settings at the top of the editor, both **Auto** by default:

- **`language`** — `auto` follows your Home Assistant language, or pick
  one yourself: English, Français, Deutsch, Español, Português,
  Italiano, Nederlands, Polski, Svenska, Dansk, Norsk, Suomi, Čeština,
  Українська, 日本語， 简体中文. State labels, the Muted label, the
  greeting, weather labels, holiday names, the whole editor and the
  clock date all use it. An unsupported Home Assistant language falls
  back to English. Your own custom label/greeting text always wins.
- **`country`** — `auto` follows your Home Assistant country (then the
  region in your language, e.g. fr-CA → Canada), or pick one yourself.
  Holiday **Auto** then follows that country's calendar. If no country
  is known anywhere, Auto keeps the original worldwide set (including
  Canada Day and both Thanksgivings), so existing setups do not change.
  **International** is the widely celebrated set only: New Year,
  Valentine's, Easter, Halloween, Christmas, plus the seasons.

Per-country Auto calendars (base windows; `holiday_lead_days` extends
the start the same way for every holiday):

| Country | Extra holidays beyond the shared set* |
| --- | --- |
| Canada | Canada Day Jul 1, St Patrick's, Thanksgiving (2nd Mon Oct) |
| United States | Independence Day Jul 4, St Patrick's, Thanksgiving (4th Thu Nov) |
| United Kingdom | St Patrick's, St George's Day Apr 23, Bonfire Night Nov 5 |
| Ireland | St Patrick's Day Mar 17 |
| Australia | Australia Day Jan 26, St Patrick's, seasons swapped (summer Dec–Feb) |
| New Zealand | Waitangi Day Feb 6, St Patrick's, seasons swapped |
| Germany | Carnival (Mon–Tue before Ash Wednesday), Epiphany Jan 6, Unity Day Oct 3 |
| France | Carnival, Bastille Day Jul 14 |
| Spain | Three Kings Jan 6, Carnival, National Day Oct 12 |
| Italy | Epiphany Jan 6, Carnival, Republic Day Jun 2 |
| Netherlands | Carnival, King's Day Apr 27 (orange), Sinterklaas Dec 5 |
| Belgium | Carnival, National Day Jul 21, Sinterklaas Dec 6 |
| Poland | Epiphany Jan 6, Constitution Day May 3, Independence Day Nov 11 |
| Sweden | Epiphany Jan 6, National Day Jun 6, Midsummer (Fri Jun 19–25), Lucia Dec 13 |
| Denmark | Constitution Day Jun 5, Lucia Dec 13 |
| Norway | Constitution Day May 17, Lucia Dec 13 |
| Finland | Epiphany Jan 6, Midsummer (Sat Jun 20–26), Independence Day Dec 6, Lucia Dec 13 |
| Portugal | Carnival, Portugal Day Jun 10 |
| Brazil | Carnival, Independence Day Sep 7, seasons swapped |
| Mexico | Independence Day Sep 16, Day of the Dead Nov 1–2 |
| Japan | Setsubun Feb 3, National Foundation Day Feb 11, Tanabata Jul 7, New Year Jan 1–3 |
| India | Republic Day Jan 26, Independence Day Aug 15 |
| South Africa | Freedom Day Apr 27, Heritage Day Sep 24, seasons swapped |
| Czechia | St Nicholas Dec 6, Epiphany Jan 6, Independence Day Oct 28 |
| Ukraine | Orthodox Easter (computed), Independence Day Aug 24 |

\* Shared set: Christmas Dec 24–26, New Year Dec 31–Jan 1, Valentine's
Feb 14, Easter (Good Friday–Easter Monday, computed; Orthodox computus
for Ukraine) and Halloween Oct 31 (not in India/South Africa), plus
Winter/Summer seasons for your hemisphere. National days use the
Celebration art with a flag-colour tint. Movable feasts are computed
(Easter, carnival = Easter − 47 days, nth-weekday and midsummer rules).
Lunar/religious dates that cannot be computed reliably — Diwali, Holi,
Ramadan/Eid, Lunar New Year, Matariki — are **not guessed**; pick a
theme manually for those, or fire the event bridge from an automation.

### Presets: save your looks

Open the **Presets** section in the editor:

- **Save** — set the eyes up how you like them, type a name, tap
  **Save**. Presets are stored inside this card's own settings (the
  `presets` option), so they travel with your dashboard — copy the
  card and its presets come with it. Up to 24 presets, names up to
  40 characters. Saving with a name you already used **replaces**
  that preset (the editor warns you while you type).
- **Load / Delete** — your saved presets are listed with one-tap
  **Load** and **Delete**.
- **Built-in presets** — Jarvis (robot rings, cyan), HAL (red pop-up
  takeover), Cat, Sleepy Night, Party, Minimal, Wall Tablet and
  Christmas. One tap loads one; tweak it, then save it under your
  own name.

Loading any preset changes the look and behaviour only. Your
satellite and entity picks (timer, media player, alert, mute,
weather, greeting), your saved presets list and demo mode are kept
exactly as they are — a preset never moves your entities. Anything
a preset does not mention goes back to its default, so a built-in
always looks the way it is described.

In YAML a preset is just a named bundle of the normal options:

```yaml
presets:
  Kitchen night:
    eye_style: sleepy
    color: "#93c5fd"
    night_dim: true
    auto_sleep: true
```

### Event bridge example

Turn on **Event bridge** in the editor, then fire the event from any
automation or script:

```yaml
action: event.fire   # or Developer tools → Events
event_type: assist_eyes_message
event_data:
  message: "Dinner's ready!"
  expression: happy   # happy, alert, sleepy, sad, talking, normal
  color: "#4ade80"    # optional, any CSS colour
```

The message shows for `event_seconds`, then the eyes go back to normal.
An event also wakes auto-sleep. Event text is shown as plain text only.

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

Everything is in the visual editor — no YAML needed. The editor is split
into sections (Language & country, Voice satellite, Presets, Look,
Colour per state, Timer eyes,
Music eyes, Alert eyes, Mute overlay, Weather eyes, Auto-sleep,
Arrival greeting, Mouth & expressions, Clock & song title, Event bridge,
Holiday theme, Pop-up mode, Night dim, Touch, Tap actions,
Label & demo); tap a heading to open it. Every extra has its own on/off
toggle in its section.

If you don't pick a satellite, the card auto-finds the first
`assist_satellite.*` entity in your Home Assistant.

## Configuration

| Option | Default | What it does |
| --- | --- | --- |
| `entity` | auto-find | Voice satellite entity, e.g. `assist_satellite.voice_pe` |
| `entities` | — | Extra satellites to watch. Most active state wins: responding > listening > processing > idle |
| `color` | `#38bdf8` | Any CSS colour: hex, `rgb(...)`, a colour name, or `var(--primary-color)` |
| `glow` | `12` | Glow strength, 0–40 |
| `size` | `auto` | `auto` (detect my screen), `small`, `medium`, `large` or `fill` (fill the card) |
| `background` | `card` | `card` or `transparent` |
| `hide_when_idle` | `false` | Hide the card while the satellite is idle |
| `dim_when_idle` | `true` | Dim the eyes while idle |
| `show_label` | `true` | Show the state label under the eyes |
| `label` | — | Custom label text, overrides the state label |
| `demo` | `false` | Cycle through all states, ignore the satellite |
| `tap_action` | more-info | `{action: more-info}`, `{action: none}`, or `{action: navigate, navigation_path: /lovelace/voice}` |
| `eye_style` | `round` | `round`, `robot`, `cat` or `sleepy` |
| `blink_speed` | `1` | Blink speed multiplier, 0.25–3 |
| `look_around` | `true` | Pupils wander while idle |
| `state_colors` | `false` | Use the per-state colours below instead of `color` |
| `color_idle` | `#38bdf8` | Eye colour while idle (needs `state_colors`) |
| `color_listening` | `#4ade80` | Eye colour while listening |
| `color_processing` | `#fbbf24` | Eye colour while thinking |
| `color_responding` | `#38bdf8` | Eye colour while speaking |
| `color_offline` | `#aeb9c6` | Eye colour while offline |
| `timer_eyes` | `false` | Countdown ring + time left while a timer runs |
| `timer_entity` | auto-find | Timer entity, e.g. `timer.kitchen`, or a Timer list entity. Empty = auto-find |
| `music_eyes` | `false` | Dance + equalizer bars while music plays |
| `media_player_entity` | — | Media player to watch, e.g. `media_player.living_room` |
| `alert_eyes` | `false` | Flash red while the alert entity is on |
| `alert_entity` | — | Alert entity, e.g. `binary_sensor.doorbell` (a numeric sensor alerts while above 0) |
| `popup_mode` | `false` | Full-screen eyes while the satellite is busy |
| `popup_hide_delay` | `5` | Seconds the pop-up stays up after the satellite goes idle, 0–120 |
| `night_dim` | `false` | Dim the eyes inside the night window |
| `night_start` | `22:00` | Night window start, 24h `HH:MM` |
| `night_end` | `07:00` | Night window end, 24h `HH:MM` (can be after midnight) |
| `night_dim_level` | `40` | Night brightness percent, 5–100 |
| `hold_action` | none | Long-press action, same shapes as `tap_action` |
| `double_tap_action` | none | Double-tap action, same shapes as `tap_action` |
| `show_room_name` | `false` | Show the active satellite's name under the label |
| `mute_overlay` | `false` | Red slash + muted badge while the mute entity is on |
| `mute_entity` | — | Mute switch / binary sensor / input boolean, e.g. `switch.voice_pe_mute` |
| `mute_show_label` | `true` | Show the "Muted" label (busy/alert/event/greeting labels win) |
| `weather_eyes` | `false` | Weather face peeks while idle |
| `weather_entity` | — | Weather entity, e.g. `weather.home` |
| `weather_peek_interval` | `60` | Seconds between weather peeks, 10–3600 |
| `weather_peek_seconds` | `6` | How long each peek lasts, 2–30 |
| `auto_sleep` | `false` | Doze off after long plain idle |
| `auto_sleep_minutes` | `5` | Idle minutes before sleeping (fractions allowed) |
| `arrival_greeting` | `false` | Happy eyes when the person/tracker comes home |
| `greeting_entity` | — | Person / device tracker, e.g. `person.kris` |
| `greeting_seconds` | `10` | How long the greeting lasts, 3–60 |
| `greeting_text` | — | Custom greeting; empty = "Welcome home, \<name\>!" |
| `show_mouth` | `false` | Mouth in every state (smile / talking / sad / flat) |
| `show_expressions` | `false` | Expression brows (happy / alert / sad) |
| `show_clock` | `false` | Time under the eyes |
| `clock_show_date` | `false` | Include the date with the clock |
| `show_now_playing` | `false` | Song title + artist while the media player plays |
| `event_bridge` | `false` | Automations can put a message on the eyes |
| `event_type` | `assist_eyes_message` | Event type to listen for |
| `event_seconds` | `8` | How long an event message lasts, 2–60 |
| `seasonal_theme` | `off` | `off`, `auto` (your country's calendar), or a manual pick: `christmas`, `new_year`, `valentines`, `st_patricks`, `easter`, `halloween`, `canada_day`, `thanksgiving`, `birthday`, `winter`, `summer`, `celebration` |
| `holiday_lead_days` | `7` | Auto theme starts this many days before each holiday, 0–30 |
| `follow_pointer` | `false` | Pupils follow your finger/cursor over the card |
| `pet_eyes` | `false` | Tap for happy blink + hearts (tap action still runs) |
| `presets` | — | Saved settings presets: `{name: {…settings}}`, managed in the editor's Presets section |
| `language` | `auto` | `auto` (Home Assistant language) or `en`, `fr`, `de`, `es`, `pt`, `it`, `nl`, `pl`, `sv`, `da`, `nb`, `fi`, `cs`, `uk`, `ja`, `zh` |
| `country` | `auto` | `auto` (Home Assistant country), a country code (`CA`, `US`, `GB`, `IE`, `AU`, `NZ`, `DE`, `FR`, `ES`, `IT`, `NL`, `BE`, `PL`, `SE`, `DK`, `NO`, `FI`, `PT`, `BR`, `MX`, `JP`, `IN`, `ZA`, `CZ`, `UA`), or `INTL` for the widely celebrated set |

A v0.1.0 config keeps working unchanged — every new option defaults to
the old behaviour.

### YAML example

```yaml
type: custom:assist-eyes-card
entity: assist_satellite.voice_pe
color: "#a78bfa"
glow: 16
size: large
eye_style: robot
timer_eyes: true
music_eyes: true
media_player_entity: media_player.living_room
alert_eyes: true
alert_entity: binary_sensor.doorbell
popup_mode: true
popup_hide_delay: 8
night_dim: true
night_start: "22:30"
night_end: "06:30"
show_room_name: true
mute_overlay: true
mute_entity: switch.voice_pe_mute
weather_eyes: true
weather_entity: weather.home
auto_sleep: true
auto_sleep_minutes: 10
arrival_greeting: true
greeting_entity: person.kris
show_mouth: true
show_expressions: true
show_clock: true
show_now_playing: true
event_bridge: true
seasonal_theme: auto
holiday_lead_days: 14
language: auto   # or fr, de, es, …
country: auto    # or CA, US, DE, … / INTL
follow_pointer: true
pet_eyes: true
hold_action:
  action: navigate
  navigation_path: /lovelace/voice
```

## Demo without Home Assistant

Open `demo.html` in a browser. It loads the real card file with fake
entities (satellite, timer, media player, doorbell, mute switch, weather,
person) and lets you switch states, styles and every extra on and off,
fire a test event, send the person away/home, pick a holiday theme,
language and country, and load the built-in presets.
URL params work too, e.g.
`demo.html?mute=1&weather=1&seasonal=auto&country=NL&lang=nl&clock=1`.

Preview images in `preview/` are rendered from the card's own SVG
(the holiday ones from the real embedded Twemoji art), not browser
screenshots — good for the look, not proof of rendering.
There is a preview for every seasonal holiday theme (`seasonal-*-dark.png`); the Celebration theme shares the New Year art with your country's colours.

## Size — auto detects your screen

`size: auto` (the default) detects the screen itself — screen and
window size, pixel ratio, and whether the pointer is touch or mouse —
classifies the device, and picks the size for that screen:

| Detected | How | Eyes up to | Text |
| --- | --- | --- | --- |
| Phone | short side ≤ 480px | 500px (same as Medium) | normal |
| Tablet | touch, smaller than a wall panel | 680px | a bit bigger |
| Wall panel | touch, long side ≥ 1600px | 920px | big, read-across-the-room |
| Desktop / TV | mouse pointer | 680px | a bit bigger |

The editor shows what was detected (e.g. "Detected: tablet,
1280×800"). Detection re-runs live on resize and rotation. The card's
spot on the dashboard always caps the size, so the eyes never overflow
their slot — a narrow phone column stays narrow, a wide wall section
gets big eyes. In Home Assistant's sections view the card also reports
grid options (12 columns, rows by detected device) and a masonry card
size, so it lands right-sized by default.

Manual sizes still work: `small`, `medium`, `large`, and `fill` (eyes
fill whatever width the card gets). Existing cards with a size set keep
it exactly; cards with no size set now use Auto — on a phone that is
the same look as the old Medium default, on bigger screens the eyes
grow.

## Honest limits

- v0.2.1. **Not yet proven on a live Home Assistant** — logic tests and
  a standalone demo pass, but the real test is installing it and talking
  to a satellite.
- Timer eyes read a plain `timer.*` entity (finish time + duration) and
  best-effort shapes of the Home Assistant 2026.12 Timer list entity
  (a `timers` attribute list). If your timer entity exposes something
  else, the ring simply won't show — tell us what it looks like. When
  the total length is unknown, the ring spins instead of faking a
  fraction.
- Music eyes need a media player entity you pick; the satellite itself
  has no "playing" state.
- The event bridge needs Home Assistant's event connection
  (`hass.connection`); where that is unavailable it silently does
  nothing. Weather faces cover the standard HA conditions; an unknown
  condition shows normal eyes.
- Holiday Auto follows the country calendars in the table above.
  Lunar/religious dates that cannot be computed reliably (Diwali,
  Holi, Ramadan/Eid, Lunar New Year, Matariki) are not guessed — pick
  a theme manually for those. Translations cover the card and editor;
  entity names and your custom text stay as you wrote them.
- The card only displays state. It does not listen, record, or control
  anything, and it needs an existing voice satellite to react to
  (or demo mode).

## Credits

Holiday artwork: Twemoji graphics © Twitter, Inc and other
contributors, licensed CC-BY 4.0
(https://creativecommons.org/licenses/by/4.0/), via
https://github.com/jdecked/twemoji — embedded and repositioned.

## Licence

MIT — see [LICENSE](LICENSE). The embedded Twemoji artwork above is
CC-BY 4.0, not MIT.
