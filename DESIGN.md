---
version: alpha
name: On This Water
description: A white conditions board with navy type, a red pill for the Saturday letter, and a pastel pencil skiff on the share card.
colors:
  # Role names. CSS --cream is the navy and --ink is the white. app/globals.css :root.
  primary: "#0b1f33" # --foreground and --cream. Body color is var(--cream). Also lib/viz.ts cream.
  on-primary: "#ffffff" # --ink and --background. Also lib/viz.ts ink.
  accent: "#e23b3b" # --copper. Kickers, rules, icons, and non-text accents. Also lib/viz.ts copper.
  on-accent: "#ffffff" # text-white on the copper-deep pill. components/site-footer.tsx. Not a custom property.
  ink: "#ffffff" # --ink. Legacy name for the white.
  cream: "#0b1f33" # --cream. Legacy name for the navy. Not a paper.
  copper: "#e23b3b" # --copper
  copper-deep: "#d92020" # --copper-deep. White-text CTA fill. White on this hex is 5.03:1.
  copper-deep-hover: "#c31d1d" # --copper-deep-hover. Darker hover of --copper-deep. White on this hex is 5.98:1.
  coral: "#ff6b4a" # --coral. Also lib/viz.ts coral.
  gold: "#e3b01c" # --gold. Also lib/viz.ts gold. Not the score gold.
  sea: "#1d7ec4" # --sea. Also lib/viz.ts sea and water.
  teal: "#1ea7a0" # lib/viz.ts teal, unused export. Same hex on wreck pins, components/coast-map.tsx.
  line: "rgba(11, 31, 51, 0.12)" # --line. Also lib/mail-ui.ts LINE.
  panel: "#f4f8fc" # --panel. Also lib/mail-ui.ts PANEL.
  wordmark: "#4a4742" # .wordmark, app/globals.css. Header also writes #4A4742. lib/house.ts CHARCOAL is #4A4742.
  background: "#ffffff" # --background
  foreground: "#0b1f33" # --foreground
  house:
    # lib/house.ts, except panel and line which are the HouseCardFrame rebind. components/house-frame.tsx.
    sky-pink: "#EECBCD"
    peach: "#EED2C5"
    sun: "#F3E095"
    teal: "#85BCB1"
    sand: "#E7D3A2"
    hull: "#99825E"
    green: "#9A9D56"
    charcoal: "#4A4742"
    paper: "#F4EBD8" # also themeColor PAPER, app/layout.tsx
    panel: "#F8F3E8"
    line: "rgba(74, 71, 66, 0.16)"
  score:
    # lib/viz.ts scoreHex / scoreInk
    gte-8: "#2dd4bf"
    gte-6-5: "#5eead4"
    gte-5: "#f0c14b"
    gte-3-5: "#ff6b4a"
    below: "#e23b3b"
    ink-gte-6-5: "#042f2e"
    ink-gte-5: "#3a2a00"
    ink-below: "#140404"
  map:
    # components/coast-map.tsx SOURCE_COLOR and KIND_COLOR
    structure: "#2f8fd6" # public-structure and gnis
    wreck: "#1ea7a0" # enc-wreck
    manual: "#e23b3b" # field-manual and fknms-zone
    access: "#ff6b4a"
    pin: "#f0c14b" # saved-map and pins
    leaflet: "#e8f2f8" # .leaflet-container, app/globals.css
  shadcn:
    # :root in app/globals.css. Not the page primary or the copper accent.
    primary: "oklch(0.205 0 0)"
    primary-foreground: "oklch(0.985 0 0)"
    secondary: "oklch(0.97 0 0)"
    secondary-foreground: "oklch(0.205 0 0)"
    muted: "oklch(0.97 0 0)"
    muted-foreground: "oklch(0.556 0 0)"
    accent: "oklch(0.97 0 0)"
    accent-foreground: "oklch(0.205 0 0)"
    destructive: "oklch(0.577 0.245 27.325)"
    border: "oklch(0.922 0 0)"
    input: "oklch(0.922 0 0)"
    ring: "oklch(0.708 0 0)"
    card: "oklch(1 0 0)"
    card-foreground: "oklch(0.145 0 0)"
    popover: "oklch(1 0 0)"
    popover-foreground: "oklch(0.145 0 0)"
typography:
  display:
    fontFamily: "var(--font-newsreader), Georgia, serif" # .home-line, app/globals.css. Newsreader, app/layout.tsx
    fontSize: 48px
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: 0 # letter-spacing: 0 in the rule, not 0em
    fontStyle: italic
  display-md:
    fontFamily: "var(--font-newsreader), Georgia, serif"
    fontSize: 72px # .home-line at min-width 768px
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: 0
    fontStyle: italic
  title:
    fontFamily: "var(--font-newsreader), Georgia, serif" # .page-title
    fontSize: 32px
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: 0
  title-md:
    fontFamily: "var(--font-newsreader), Georgia, serif"
    fontSize: 40px # .page-title at min-width 768px
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: 0
  wordmark:
    fontFamily: "var(--font-newsreader), Georgia, serif" # .wordmark
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: -0.01em
  kicker:
    fontFamily: "var(--font-geist-sans), system-ui, sans-serif" # .kicker
    fontSize: 11px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 0.2em
  geo:
    # .geo-lockup sets no family. It inherits Geist from html.
    fontFamily: "var(--font-geist-sans), system-ui, sans-serif"
    fontSize: 10px
    fontWeight: 500
    lineHeight: 1
    letterSpacing: 0.22em
  nav:
    fontFamily: "var(--font-geist-sans), system-ui, sans-serif" # .nav-link
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: 0
  body:
    fontFamily: "var(--font-geist-sans), system-ui, sans-serif" # --font-sans on html. app/globals.css
    fontWeight: 400
    lineHeight: 1.5 # Tailwind preflight on html. Not set in app/globals.css.
    # fontSize: gap. No rule sets it. PR #79 wrote 16px, the browser default. Not adopted.
  ui:
    fontFamily: "var(--font-geist-sans), system-ui, sans-serif" # Tailwind text-sm
    fontSize: 14px # 0.875rem
    fontWeight: 400
    lineHeight: 1.25rem
    letterSpacing: 0
  button:
    fontFamily: "var(--font-geist-sans), system-ui, sans-serif" # text-sm font-medium tracking-wide on the copper pills
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.25rem
    letterSpacing: 0.025em # tracking-wide. Almanac card button and the join submit omit it.
  data:
    fontFamily: "var(--font-geist-mono), ui-monospace, monospace" # score pip, components/score-pip.tsx
    fontSize: 14px # text-sm
    fontWeight: 600 # font-semibold
    lineHeight: 1
    letterSpacing: 0
  score:
    fontFamily: "var(--font-geist-mono), ui-monospace, monospace" # components/viz/score-ring.tsx. .score-fig is weight 500 and is unused.
    fontSize: 28px
    fontWeight: 500
    lineHeight: 1
    letterSpacing: 0
  mail-heading:
    fontFamily: "Georgia, 'Times New Roman', serif" # lib/mail-ui.ts heading()
    fontSize: 32px
    fontWeight: 400
    lineHeight: 1.18
    letterSpacing: 0
  mail-dek:
    fontFamily: "Georgia, 'Times New Roman', serif" # lib/mail-ui.ts dek()
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0
  mail-kicker:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, sans-serif" # lib/mail-ui.ts kicker()
    fontSize: 11px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: 0.2em
  mail-button:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, sans-serif" # lib/mail-ui.ts btn()
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: 0
rounded:
  # app/globals.css @theme. --radius is 0.625rem. The products at a 16px root are noted in Shapes.
  sm: "calc(var(--radius) * 0.6)"
  md: "calc(var(--radius) * 0.8)"
  lg: 0.625rem # --radius and --radius-lg
  xl: "calc(var(--radius) * 1.4)"
  2xl: "calc(var(--radius) * 1.8)"
  3xl: "calc(var(--radius) * 2.2)"
  4xl: "calc(var(--radius) * 2.6)"
spacing:
  # Gap: @theme defines no spacing tokens. These are Tailwind's default scale (0.25rem per step, 4px at a 16px root).
  "1": 4px
  "1.5": 6px
  "2": 8px
  "3": 12px
  "3.5": 14px
  "4": 16px
  "5": 20px
  "6": 24px
  "8": 32px
  "10": 40px
  "14": 56px # h-14, components/site-header.tsx
motion:
  # No motion tokens in @theme. Durations below are the utilities and keyframes that ship.
  hover:
    duration: 150ms # Tailwind --default-transition-duration. The class is `transition` with no duration of its own.
    delay: 0ms
    timingFunction: "cubic-bezier(0.4, 0, 0.2, 1)" # Tailwind --default-transition-timing-function
  sheet:
    duration: 200ms # duration-200, components/ui/sheet.tsx
    delay: 0ms
    timingFunction: "ease-in-out"
  scrim:
    duration: 150ms # duration-150 on the sheet overlay, components/ui/sheet.tsx
    delay: 0ms
    timingFunction: "cubic-bezier(0.4, 0, 0.2, 1)" # transition-opacity sets no easing. Tailwind's default applies. The keyword ease is a different curve.
  menu:
    duration: 100ms # duration-100, components/ui/select.tsx
    delay: 0ms
    timingFunction: "cubic-bezier(0.4, 0, 0.2, 1)" # no easing class on that node. Tailwind's default applies.
  nav-busy:
    duration: 1.05s # nav-busy-slide, app/globals.css
    delay: 0ms
    timingFunction: "ease-in-out"
  waterline-a:
    duration: 14s # waterline-drift, app/globals.css
    delay: 0ms
    timingFunction: "linear"
  waterline-b:
    duration: 22s # waterline-drift, reverse, app/globals.css
    delay: 0ms
    timingFunction: "linear"
components:
  button-copper:
    backgroundColor: "{colors.copper-deep}"
    hoverBackgroundColor: "{colors.copper-deep-hover}"
    textColor: "{colors.on-accent}" # text-white
    typography: "{typography.button}"
    rounded: rounded-full # no length token. components/site-footer.tsx
    padding: 8px 16px # py-2 px-4. Compact header, strip, and coast hub are px-3.5 py-1.5.
    shadow: "0 1px 0 rgba(11,31,51,0.12)"
  button-join:
    backgroundColor: "{colors.copper-deep}"
    hoverBackgroundColor: "{colors.copper-deep-hover}"
    textColor: "{colors.on-accent}"
    typography: "{typography.button}"
    rounded: "{rounded.lg}" # shadcn Button rounded-lg, then h-11 px-5 in components/morning-mail.tsx
    padding: "44px tall, 20px inline" # h-11 px-5. Not 0px 20px.
  button-mail:
    backgroundColor: "{colors.sea}"
    textColor: "{colors.on-accent}" # PAGE is ink, #ffffff, lib/mail-ui.ts
    typography: "{typography.mail-button}"
    rounded: 10px # border-radius: 10px in lib/mail-ui.ts btn(). Equals --radius at a 16px root.
    padding: 13px 20px
  panel:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.cream}"
    rounded: "{rounded.3xl}"
    padding: 20px # p-5. sm:p-6 is 24px on some panels.
  input:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.cream}"
    rounded: "{rounded.lg}"
    padding: 4px 10px # py-1 px-2.5 on the shadcn input. Join fields are h-10.
  score-ring:
    track: "rgba(11,31,51,0.12)" # components/viz/score-ring.tsx
    strokeWidth: 8
    figure: "{colors.primary}"
    radius: 42 # SVG viewBox units
---

# On This Water

Tokens above are the values that ship. Prose says which surface they paint. Paths such as `@app/globals.css` point at the file that holds the value.

## Overview

On This Water is the morning board for someone who keeps a skiff and wants the tide, the wind, and a go-or-wait read before the truck moves. The page is a light instrument: navy type on white, gauges in a cool panel, one red pill when the action is the Saturday letter. The Saturday letter is the same board set as a short newspaper, with a centered masthead. The share card and the drawings are a second object: a pastel pencil dawn, a wooden skiff, a small flag, on warm paper.

The line on the product is “This morning on your water.” (`@lib/brand.ts`). It is a condition read, not a bite forecast, read on a phone at the ramp at dawn. The drawings are the pamphlet. The page is the board.

## Colors

The working page is white, the type is navy, and the filled action is a deeper red. Sea blue is the focus ring and a second link color. Gold and coral mark small instrument states. The house pencil colors paint the share card and the drawings. They do not paint the page.

Custom properties in `@app/globals.css` (`:root`):

- **Primary / cream / foreground** `{colors.primary}` — body text and headings. The custom property is `--cream`. `--foreground` is the same hex. `body` sets `color: var(--cream)`.
- **Ink / background** `{colors.ink}` — the page, the sticky header, and filled chips that sit on navy. The custom property is `--ink`. `--background` is the same hex. `themeColor` in `@app/layout.tsx` does not use it; see the house paper below.
- **Accent / copper** `{colors.copper}` — kickers, rules, icons, map pins, and the underline on text links. The custom property is `--copper`. White type does not sit on this fill. Non-text copper on white is 4.27:1, above the 3:1 non-text floor.
- **Copper deep** `{colors.copper-deep}` — `--copper-deep`, `#d92020`. Fill for white-text CTAs: the Saturday-letter pills, the area-view pill, the join submit, and the book submits. Same hue as `--copper`. White `#ffffff` on `#d92020` measures **5.03:1**.
- **Copper deep hover** `{colors.copper-deep-hover}` — `--copper-deep-hover`, `#c31d1d`. Hover fill for those same CTAs. Darker than `--copper-deep`, not a 90% wash over white. White `#ffffff` on `#c31d1d` measures **5.98:1**. Focus keeps the rest fill, so white on focus is the same 5.03:1.
- **Coral** `{colors.coral}` — `--coral`. It tints the top-right wash on `body` at 7% opacity, colors the low-mid score, and colors map access pins.
- **Gold** `{colors.gold}` — `--gold`. On the calendar, an amazing day that is not the best dry day uses it as a 1px ring. The best dry day uses copper for that ring (`@components/month-grid.tsx`). Mail uses gold as a partial-brief border (`@lib/mail.ts`).
- **Sea** `{colors.sea}` — `--sea`. Focus rings in `@app/globals.css` are `2px solid var(--sea)` with a 3px offset. Species and spot links in `@components/briefing-panel.tsx` underline with sea. `water` in `@lib/viz.ts` is this same hex.
- **Teal** `{colors.teal}` — not a custom property. Wreck pins in `@components/coast-map.tsx` hard-code this hex. `@lib/viz.ts` exports `teal` with the same hex, and nothing imports that export.
- **Line** `{colors.line}` — `--line`, the hairline on panels, the header rule, and the footer rule. It is navy at 12% opacity.
- **Panel** `{colors.panel}` — `--panel`, the cool fill behind a gauge, a form, and the Almanac card.
- **Wordmark** `{colors.wordmark}` — `.wordmark` in `@app/globals.css`, and the same hex on the header span in `@components/site-header.tsx`. `CHARCOAL` in `@lib/house.ts` is this hex.

`@lib/viz.ts` repeats ink, cream, copper, coral, gold, and sea for SVG, because SVG does not read the custom properties.

The page wash on `body` (`@app/globals.css`) is white plus two faint radials: sea (`rgba(29, 126, 196, 0.1)`) at the top left, coral (`rgba(255, 107, 74, 0.07)`) at the top right.

### House pencil

`@lib/house.ts` holds the drawing palette. It paints `@components/house-frame.tsx`, the figure mats in `@components/house-art.tsx`, the waterline strokes in `@components/viz/waterline.tsx` (house teal and house peach), and `themeColor` / `background_color` in `@app/layout.tsx` and `@app/manifest.ts` (`PAPER`).

Inside `HouseCardFrame` the custom properties are rebound: `--ink` becomes paper `{colors.house.paper}`, `--cream` becomes charcoal `{colors.house.charcoal}`, `--copper` becomes hull `{colors.house.hull}`, `--sea` becomes house teal `{colors.house.teal}`, `--gold` becomes sun `{colors.house.sun}`, `--panel` becomes `{colors.house.panel}`, `--line` becomes `{colors.house.line}`. The frame behind that card is a linear gradient, 165 degrees, through sky pink, peach, sun, teal, green, and sand, with 12px of the gradient left as a mat.

### Score chips

`scoreHex` / `scoreInk` in `@lib/viz.ts`, also hard-coded on the calendar legend in `@app/(public)/calendar/page.tsx`:

| Score | Fill | Ink |
| --- | --- | --- |
| 8 and up | `{colors.score.gte-8}` | `{colors.score.ink-gte-6-5}` |
| 6.5 up to 8 | `{colors.score.gte-6-5}` | `{colors.score.ink-gte-6-5}` |
| 5 up to 6.5 | `{colors.score.gte-5}` | `{colors.score.ink-gte-5}` |
| 3.5 up to 5 | `{colors.score.gte-3-5}` | `{colors.score.ink-below}` |
| under 3.5 | `{colors.score.below}` | `{colors.score.ink-below}` |

### Map pins

`@components/coast-map.tsx`: structure and GNIS `{colors.map.structure}`, wrecks `{colors.map.wreck}`, field manual and sanctuary zones `{colors.map.manual}`, access `{colors.map.access}`, saved pins `{colors.map.pin}`.

### shadcn neutrals

`@components.json` sets `baseColor: "neutral"` and `base-nova`. `@app/globals.css` keeps the shadcn oklch variables. `Button`, `Input`, `Card`, and `Sheet` under `@components/ui/` read them. Tailwind `bg-primary` is `{colors.shadcn.primary}`, a near-black, and it is a different paint from `{colors.primary}`. Product pills do not use `bg-primary`. They set a copper background on the anchor or on the button class.

`:root` `--accent` is `{colors.shadcn.accent}`, a light gray. It is a different paint from `{colors.accent}`.

A `.dark` block in `@app/globals.css` redefines those shadcn variables, including `--sidebar-primary: oklch(0.488 0.243 264.376)`. No component adds the `dark` class. The block does not paint a page.

### Other hexes that ship on instruments

These are local to one drawing. They are not page chrome.

- Temp bar stops in `@components/viz/temp-bar.tsx`: `#3b82f6`, `#2dd4bf`, `#fbbf24`, `#e23b3b`.
- Wind compass ground `#eef6fc` and white hub in `@components/viz/wind-compass.tsx`.
- Leaflet ground `#e8f2f8` in `@app/globals.css`.
- Moon disk stops `#fff8e7`, `#e8d5a3`, `#c4b07a`, shadow `#0b1620` in `@components/viz/moon-disk.tsx`.
- Partial-brief mail chip `#fff6e8` with a `{colors.gold}` border in `@lib/mail.ts`.
- Gauge failures use Tailwind `rose-400` / `rose-50` / `rose-900` (`@components/briefing-panel.tsx`, `@app/(public)/page.tsx`). That rose is separate from copper and from `{colors.shadcn.destructive}`.

### Same hex, more than one name

- `{colors.primary}`, `{colors.cream}`, and `{colors.foreground}` are one navy. CSS calls it `--cream` and `--foreground`.
- `{colors.ink}` and `{colors.background}` are one white. CSS calls it `--ink` and `--background`.
- `{colors.accent}` and `{colors.copper}` are one red. CSS calls it `--copper`. White-text CTA fills use `{colors.copper-deep}`.
- `{colors.wordmark}` and `{colors.house.charcoal}` are one brown-gray.
- `{colors.teal}`, `{colors.map.wreck}` are one teal. `{colors.score.below}` and `{colors.map.manual}` match copper. `{colors.score.gte-3-5}` and `{colors.map.access}` match coral. `{colors.score.gte-5}` and `{colors.map.pin}` are one gold that is not `{colors.gold}`.

### Recorded collisions

Left as they ship. A UI change picks the token for that surface. It does not merge these.

- `--ink` is white and `--cream` is navy. Inside `HouseCardFrame` those two names are rebound to paper and charcoal.
- `{colors.gold}` is `#e3b01c`. Score and map gold is `#f0c14b`. House sun is `#F3E095`.
- `{colors.sea}` is `#1d7ec4`. Map structure blue is `#2f8fd6`. The temp bar starts at `#3b82f6`.
- `{colors.teal}` is `#1ea7a0`. House teal is `#85BCB1`. Score “high” is `#2dd4bf` and `#5eead4`.
- Page `--panel` is `#f4f8fc`. The card rebinds `--panel` to `#F8F3E8`.
- Page `--line` is navy at 12%. The card rebinds `--line` to charcoal at 16%.
- `themeColor` and the manifest background are house paper. The painted page is white.
- shadcn `--primary` and `--accent` are neutral oklch. The names in this file’s `primary` and `accent` are the navy and the red.

Muted type on the page is `--cream` at an opacity suffix: `/80`, `/75`, `/70`, `/65`, `/55`, `/50`, `/45`, `/40`. `CURSOR_LESSONS.md` §7 says `/40` through `/55` is too faint on this white page. Those classes are still in the components.

## Typography

Three faces on the site, loaded in `@app/layout.tsx` with `next/font`: Geist (`--font-geist-sans`), Geist Mono (`--font-geist-mono`), Newsreader (`--font-newsreader`, normal and italic). `@app/globals.css` maps them to `--font-sans`, `--font-mono`, and `--font-heading`. `html` uses the sans. Mail does not use these faces.

- **Display** `{typography.display}` — `.home-line`. Italic Newsreader. At the `768px` breakpoint, `{typography.display-md}`. Used for “This morning on your water.” in `@components/all-water-board.tsx`.
- **Title** `{typography.title}` — `.page-title`. Roman Newsreader. At `768px`, `{typography.title-md}`.
- **Section headings** — `font-heading` at `text-2xl` (24px) and `text-3xl` (30px), weight 400. Gauge figures add `leading-tight`. Almanac headings step from 24px to 30px at `md` (`@components/almanac-subscribe.tsx`).
- **Wordmark** `{typography.wordmark}` — `.wordmark`, color `{colors.wordmark}`. The tightest tracking on the site is `-0.01em`.
- **Kicker** `{typography.kicker}` — `.kicker`. Uppercase. Copper when it labels a section. This is the eyebrow the pages use.
- **Geo** `{typography.geo}` — `.geo-lockup`. Uppercase. “Seven coasts” in the header from the `xl` breakpoint, in sea.
- **Nav** `{typography.nav}` — `.nav-link`.
- **Body** `{typography.body}` — the root size from the browser plus Tailwind’s preflight line-height on `html`.
- **UI copy** `{typography.ui}` — Tailwind `text-sm`, the size of deks, form help, and footer lines. Some of those lines add `leading-relaxed`.
- **Button** `{typography.button}` — `text-sm font-medium` on the copper controls. `JoinLink`, the footer pill, the mid-page strip, and the coast-hub pill add `tracking-wide` (0.025em). The Almanac card button and the join submit do not.
- **Data** `{typography.data}` — `font-mono font-semibold`. Sizes on the board run `9px`, `10px`, `11px`, `12px`, `text-sm`, and `text-lg` (the dry-day disc). `.score-fig` in `@app/globals.css` sets weight 500 and `tabular-nums` and is not applied by a component.
- **Captions** — `10px` or `11px`, uppercase, tracking `0.14em` or `0.18em`, often copper or cream at 40% opacity. They are not the `.kicker` class.
- **Mail** — `{typography.mail-heading}`, `{typography.mail-dek}`, `{typography.mail-kicker}`, `{typography.mail-button}` from `@lib/mail-ui.ts`. Georgia for the heading and dek. System sans for kickers, buttons, and labels. The score disc in mail is system sans at 26px, weight 700.

Sheet and card titles in `@components/ui/sheet.tsx` and `@components/ui/card.tsx` add `font-medium` (500) on `font-heading`. Named page classes stay at 400.

## Layout

Public and app shells share one frame (`@app/(public)/layout.tsx`, `@app/(app)/layout.tsx`):

- Column `max-w-7xl` (`80rem`), centered, `px-4` (`{spacing.4}`), `py-6` (`{spacing.6}`), `md:px-6`. Left and right padding match.
- Header `@components/site-header.tsx`: sticky, `z-30`, height `{spacing.14}`, `px-3` then `sm:px-4` and `md:px-6`, safe-area padding on top. `viewportFit: "cover"` in `@app/layout.tsx`.
- Footer `@components/site-footer.tsx`: centered, `px-4 py-8`, safe-area padding on the bottom.
- Mobile filters stick under the header at `top-[calc(3.5rem+env(safe-area-inset-top))]` (`@components/filters.tsx`).

Reading measure:

- Letter, coast hub, water page, Almanac block: `max-w-3xl` (`48rem`).
- Summaries: `max-w-2xl` (`42rem`).
- Join: `max-w-xl` (`36rem`) in `@app/(public)/join/page.tsx`.
- Book gate: `max-w-md` (`28rem`) in `@components/book-portal.tsx`.
- Share-card pages: `max-w-[1200px]` (`@app/(cards)/card/page.tsx`). Morning card frame is 1200×675 (`CURSOR_LESSONS.md` §15).

Vertical rhythm on the home stack is `space-y-6`. The letter stack is `space-y-10`. A heading sits with `mt-3` under its kicker and less space before the line under it (`mt-2` / `mt-3`).

Breakpoints are Tailwind’s defaults. This theme does not override them.

| Name | Min width | What moves |
| --- | --- | --- |
| sm | 640px | Header padding; pills can leave full width; panel padding `p-5` to `sm:p-6` |
| md | 768px | Main padding; display and title step up; nav still hidden |
| lg | 1024px | Desktop nav replaces the dependence on the sheet |
| xl | 1280px | “Seven coasts” lockup |
| 2xl | 1536px | Compare link in the bar |

The sheet nav is `w-[min(100%,22rem)]` from the right (`@components/site-header.tsx`). The filter sheet is a bottom sheet, `max-h-[min(88dvh,40rem)]`.

`/card` uses `@app/(cards)/layout.tsx`: white page, no site header.

## Elevation & Depth

Panels are flat. Depth is a 1px line (`{colors.line}`) and a change of fill (`{colors.panel}` on white).

- Copper pills carry `shadow-[0_1px_0_rgba(11,31,51,0.12)]`, a 1px hairline under the type (`@components/join-link.tsx`, `@components/site-footer.tsx`, `@components/almanac-subscribe.tsx`).
- The mobile filter row carries `shadow-[0_8px_24px_rgba(11,31,51,0.06)]` (`@components/filters.tsx`).
- The best dry day on the calendar uses `shadow-[0_0_0_1px_var(--copper)]`. An amazing day uses the same shadow in `--gold`. Today adds `ring-2` in `--cream` (`@components/month-grid.tsx`). Those are strokes, not glows.
- shadcn pieces bring their own shadows: `shadow-sm` on tabs, `shadow-md` on the select menu, `shadow-lg` on the sheet (`@components/ui/`).

The sticky header is white at 80% opacity with `backdrop-blur-md`. The sheet scrim is `bg-black/10` with `backdrop-blur-xs` (`@components/ui/sheet.tsx`). Those are the only frosted surfaces.

## Shapes

`--radius` is `0.625rem` in `@app/globals.css`. The scale is that value times 0.6, 0.8, 1, 1.4, 1.8, 2.2, and 2.6, exposed as `--radius-sm` through `--radius-4xl`. The tokens quote those `calc()` expressions. At a 16px root they equal 0.375rem, 0.5rem, 0.625rem, 0.875rem, 1.125rem, 1.375rem, and 1.625rem. Tailwind `rounded-sm` through `rounded-4xl` follow them.

- **Panels, briefing, Almanac card, drawings** — `rounded-3xl` (`{rounded.3xl}`), 1px line, panel fill. Drawings also sit on house paper (`@components/house-art.tsx`).
- **Inner cards, join strip, error boxes** — `rounded-2xl` (`{rounded.2xl}`).
- **Inputs, shadcn buttons, the join submit** — `rounded-lg` (`{rounded.lg}`).
- **House card inner wrap** — `rounded-xl` (`{rounded.xl}`) in `@components/house-frame.tsx`.
- **Pills** — `rounded-full` on the copper letter buttons, filter chips, score discs, and the sea filter button. This theme does not define a full-radius token.
- **Logo** — `rounded-md` on `BrandMark` (`@components/house-art.tsx`).

Score discs and the dry-day disc are circles. The waterline is an open stroke, not a box.

## Motion & Micro-interaction

Motion that is authored, from `@app/globals.css` and the utilities on the components:

- **Hover** `{motion.hover}` — the `transition` class on pills and nav links. Tailwind’s default duration and easing. Copper-deep pills change to `--copper-deep-hover`. Nav links pick up a 6% navy wash. The hit target does not move, except the shadcn button’s `active:translate-y-px` in `@components/ui/button.tsx`.
- **Sheet** `{motion.sheet}` — `duration-200 ease-in-out` on `@components/ui/sheet.tsx`. Scrim `{motion.scrim}` is `duration-150` on `transition-opacity`, with no easing class, so the curve is Tailwind’s default and not the keyword `ease`.
- **Menu** `{motion.menu}` — select popup `duration-100` in `@components/ui/select.tsx`, with the enter/exit zoom classes from `tw-animate-css`. No easing class, so the same default applies.
- **Nav busy** `{motion.nav-busy}` — a 3px copper bar across the top while a same-site link loads (`@components/nav-busy.tsx`, keyframes `nav-busy-slide`). The track is copper at 15% opacity.
- **Waterline** `{motion.waterline-a}` and `{motion.waterline-b}` — two strokes drift 80px, the second in reverse (`@components/viz/waterline.tsx`).
- **Waiting** — `animate-pulse` on skeletons (`@components/all-water-board.tsx`, `@components/upcoming-loader.tsx`).

The skip link moves off-screen until focus (`@app/globals.css`). No stylesheet rule reads `prefers-reduced-motion`. The waterline and the nav bar loop.

## Voice & Content Strategy

Register: a person on the dock at first light. `@COPY_BIBLE.md` calls it “talk like a person on the dock.” Short sentences. Place names. Second person and contractions. One idea in a sentence. The public lines that match it:

- “This morning on your water.” (`@lib/brand.ts`, `@components/all-water-board.tsx`)
- “Get the Saturday letter free.” / “Want the Saturday letter?” (`@components/site-header.tsx`, `@components/site-footer.tsx`, `@components/join-strip.tsx`)
- “I send one email on Saturday mornings. Wind, sky, and the water on the coasts. Free.” (`@components/almanac-subscribe.tsx`)
- “Scores are a go-or-wait read, not a bite forecast.” (`@components/site-footer.tsx`)
- “Wind, sky, and the water. Not a bite. Not a chart you steer by.” (`@lib/letter-copy.ts`)
- “The gauges did not answer.” (`@app/(public)/page.tsx`)
- “The list did not answer.” (`@components/morning-mail.tsx`)
- “Best dry day left this month.” (`@components/yolo-banner.tsx`)
- Nav labels: This morning, Calendar, Compare, Map, Morning line, Species, How we score, Saturday letter, Season, Logbook (`@components/site-header.tsx`).

Claims about tide name the source: NOAA on the Gulf and Atlantic gauges, a modeled tide where the brief says so (`@lib/seo.ts`). Scores are 1–10. They are a go-or-wait read. A blank stays a blank. `@COPY_BIBLE.md` forbids invented numbers, a promised bite, emoji, and “we’re so excited.”

Doctrine already in the letter rules and the essays. A new line has to pass all of them.

- A condition read is not a bite. Scores are a go-or-wait read, not a bite forecast. The footer sentence is that (`@components/site-footer.tsx`). Mail and the morning line say “Scores are 1–10, not a bite.”
- Every number comes from the instrument. NOAA CO-OPS and NWS are the feeds already in the code (`@lib/noaa.ts`, `@lib/nws.ts`). Where a coast has no NOAA gauge, the page says the tide is a model. Do not type a number the feed did not return.
- No honey holes, and no named secret spots (`@app/(public)/for-the-letter/page.tsx`).
- Jacks never headline.
- Roosterfish only for Mexico, never the Gulf. The letter page says “Roosterfish never on Gulf water.” The offshore essay says “Roosterfish is Baja.”
- GT only for Seychelles. The letter page says “GT is Seychelles only.”
- Islamorada does not own Key Largo or Flamingo. The letter page says Islamorada does not own the whole Keys. The Florida essay keeps those three as different water.
- No Rollover Pass. The letter page and the Texas essay: it was filled in 2019.
- `/water/<id>` does not print a score (`@scripts/test-water-pages.ts`).

`@COPY_BIBLE.md` also tells writers to avoid the words Desk, Theater, YOLO, Instrument, and Users. The header, the footer, and the dry-day banner follow that. `README.md` and code identifiers still say desk, theater, instrument, and YOLO. UI copy follows the chrome and the bible. Internal names can stay.

Mail subjects and first lines live in `@COPY_BIBLE.md` (“This morning on Galveston”, “Saturday on your water”). `@SUBSTACK.md` and `@TWITTER.md` keep the same ban on emoji and on “here’s what you need to know.”

## Components

### Copper pill

`@components/join-link.tsx`, `@components/site-footer.tsx`, `@components/almanac-subscribe.tsx`, `@components/join-strip.tsx`, `@components/coast-hub-waters.tsx`.

`{components.button-copper.backgroundColor}` on `{components.button-copper.textColor}`, padding `{components.button-copper.padding}`, `rounded-full`, the 1px hairline shadow. Compact header size is `px-3.5 py-1.5` (14px horizontal, 6px vertical). Hover is `{components.button-copper.hoverBackgroundColor}`. Focus uses the sea outline. Disabled is not a separate pill style.

`JoinLink` with `on` paints navy `{colors.cream}` and white type. The header passes `on={false}`.

The header button and the footer button go to the Saturday list (`almanacSubscribeHref`). The 5am list stays a text link under them: copper, underlined, decoration at 40% (`@components/site-footer.tsx`). `@components/join-strip.tsx` is the mid-page copper bar: white fill, copper border, kicker, one line, the same pill. Its button does not go to `/join`.

### Join submit

`@components/morning-mail.tsx` uses `@components/ui/button.tsx` and overrides the fill.

`{components.button-join.backgroundColor}` on `{components.button-join.textColor}`, radius `{rounded.lg}`, horizontal padding 20px, height 44px (`h-11`). Label “Join the list”, and “Saving…” while the request is out. Disabled at 50% opacity from the shadcn base (`disabled:opacity-50`). The shadcn default variant (`bg-primary`) is what you get if the copper class is left off.

Outline and ghost variants exist on that same component. Ghost is the menu button. Outline is used in `@components/copy-line.tsx`, `@components/log-catch.tsx`, and `@components/book-portal.tsx`. Destructive is the book wipe, on `{colors.shadcn.destructive}`.

### Mail button

`btn()` in `@lib/mail-ui.ts`. `{components.button-mail.backgroundColor}` (sea, not copper), white type, padding `{components.button-mail.padding}`, radius `{rounded.lg}`.

### Text link

Copper type, underline, `decoration-[color:var(--copper)]/40`, offset 2px. Briefing “where” links use sea the same way (`@components/briefing-panel.tsx`).

### Panel

`{components.panel.backgroundColor}`, 1px `{colors.line}`, radius `{rounded.3xl}`, padding 20px (`p-5`) and 24px from `sm`. The Almanac card (`@components/almanac-subscribe.tsx`) is this panel: copper kicker, Newsreader heading, one sentence, copper pill. Join strip is the copper-bordered variant at `{rounded.2xl}`.

shadcn `Card` (`@components/ui/card.tsx`) is a different piece: white `{colors.shadcn.card}`, `rounded-xl`, a foreground ring at 10%. The board’s gauge cards do not use it.

### Header

`@components/site-header.tsx`. White at 80% with blur, bottom rule, height 56px. Logo (`BrandMark`) plus wordmark. Desktop links from `lg`, Compare only from `2xl`. Active link is full navy; idle is navy at 75%. The sheet lists every destination with a Newsreader label and a 12px dek. The current row is sea at 15% opacity. Kicker in the sheet is “The coast”.

### Footer

`@components/site-footer.tsx`. Centered. Logo, wordmark, “Want the Saturday letter?”, copper pill, then the 5am text link, the dock-posted line, and the go-or-wait legend. On letter routes the legend switches to the Saturday line from `@lib/letter-copy.ts`.

### Form

`@components/morning-mail.tsx` on `@components/ui/input.tsx`.

Fields are height 40px (`h-10`) on the join form, white `{colors.ink}`, navy type, `{colors.line}` border, radius `{rounded.lg}`. The base input is height 32px with a gray `{colors.shadcn.input}` border and a gray ring; the join classes replace the border and the fill. Labels are navy at 70%. Placeholders: “First last”, “ZIP or postal”, “you@boat.com”. Coast checkboxes use `accent` copper. Cadence checkboxes use `accent` sea. A selected water chip is a full pill with a copper border and copper at 15%. A selected cadence row is sea border and sea at 10%. Errors come back as “The list did not answer.” in copper.

### Filter control

`@components/filters.tsx`. Below `md`, one row: 10px copper caption, Newsreader place line, a 40px sea circle with the Lucide sliders icon. Desktop filters live in the sheet body of that same file.

### Instruments and icons

Gauges are custom SVG: tide curve, moon disk, wind compass, score ring, temp bar, waterline (`@components/viz/`). Strokes are thin. Fills are the score scale or the house pencil, not a tile of boxed icons.

Lucide (`@components.json` `iconLibrary`) is the chrome icon: `Menu` and `XIcon` on the sheet, `SlidersHorizontal` on filters, chevrons and check on select and accordion (`@components/ui/`). Size is 16px or 20px, `currentColor`.

### Imagery

Drawings in `@components/house-art.tsx`, matted on `{colors.house.paper}` with `{rounded.3xl}` and a line:

- `/art/field-letter-header.jpg` — skiff, small pirate flag, pastel sunrise flat.
- `/art/welcome-email.jpg` — footprints to a skiff.
- `/art/room-salt-water.jpg` — skiff, rod, mangroves.
- `/art/sheet-header.jpg` — print only (`.print-sheet`).
- `/art/logo-v2-64.png` and `/art/logo-v2-128.png` — the mark. Alt is empty when the wordmark is next to it.
- `/og.jpg` — default share image (`@lib/house.ts`). Alt: “A wooden skiff with a small pirate flag on a pastel dawn flat.”
- `/icons/icon-192.png` and `/icons/icon-512.png` — manifest icons (`@app/manifest.ts`).

`/public/next.svg`, `/public/vercel.svg`, `/public/file.svg`, `/public/globe.svg`, `/public/window.svg`, and `/public/brand/stripe-*` are in the tree. No component references them.

## Do's and Don'ts

- **Do** read this file before changing UI, and keep new work on these tokens.
- **Do** keep the working page white with navy type (`--cream` / `{colors.primary}`) and use `{colors.copper-deep}` for the Saturday-letter pill. Keep `{colors.copper}` for kickers, rules, and icons. The 5am list stays a text link under that pill.
- **Do** set titles in Newsreader, UI in Geist, numbers in Geist Mono. Mail stays Georgia and system sans.
- **Do** use `.kicker` for the small copper uppercase label. One kicker above a heading is the pattern that ships.
- **Do** draw gauges as thin SVG on a flat panel. Lucide stays on menus, filters, and form controls.
- **Do** write the way the chrome writes: a place, this morning, you, one sentence. Name NOAA or the model when the tide source matters. A score is 1–10 and a go-or-wait read.
- **Do** keep the house pencil, the dawn gradient, and the paper mat on the share card and the drawings.
- **Don't** add a purple-to-blue gradient, gradient text, cyan-on-dark neon, or a glow halo. The body wash that ships is a 10% sea radial and a 7% coral radial on white. The dawn gradient ships only on `HouseCardFrame`.
- **Don't** turn the home board into a centered hero with three feature cards and an icon tile in each. The letter masthead is the centered block (`@components/letter-issue.tsx`). The morning page is the board.
- **Don't** add glass panels, frosted cards, or blur on gauges. The frosted surfaces that ship are the sticky header (`backdrop-blur-md` on white at 80%) and the sheet scrim (`backdrop-blur-xs`).
- **Don't** use emoji as bullets, or stock lines (“we’re so excited”, “here’s what you need to know”, “elevate”, “seamless”, “your journey”). `@COPY_BIBLE.md` already bans the first two.
- **Don't** add Inter, Roboto, Plus Jakarta Sans, Space Grotesk, or Fraunces. Geist, Geist Mono, and Newsreader are the site faces.
- **Don't** paint the working page with house paper, and don't treat `--ink` as type or `--cream` as a beige fill. Paper is the card mat and the `themeColor` meta. The page canvas is `{colors.background}`.
- **Don't** use shadcn `bg-primary` or `bg-accent` as the brand action. Those variables are the neutral oklch pair. The action fill is `--copper-deep`.
- **Don't** introduce a new blue or a new gold for chrome. Sea, the map structure blue, the temp-bar blue, gold, score gold, and house sun already disagree; new UI uses the token for the surface it joins.
- **Don't** invent a tide, a score, a pump price, or a bite. A score on the page is a go-or-wait read, not a bite forecast.
- **Don't** headline jacks. Don't put roosterfish on Gulf water. Don't put a GT anywhere but Seychelles. Don't let Islamorada stand in for Key Largo or Flamingo. Don't write Rollover Pass. Don't write a honey hole or a secret spot.
- **Don't** print a score on `/water/<id>`.
