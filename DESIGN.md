---
version: alpha
name: On This Water
description: Navy type on a white phone page, one copper action, read at the ramp before dawn.
colors:
  primary: "#0b1f33" # --foreground and --cream, app/globals.css. Also lib/viz.ts cream. The page paints text in this navy.
  on-primary: "#ffffff" # --ink and --background, app/globals.css. Also lib/viz.ts ink. Fill-on-navy chips use this.
  accent: "#e23b3b" # --copper, app/globals.css. Also lib/viz.ts copper. The one filled action.
  on-accent: "#ffffff" # text-white on the copper pill. Not a custom property. components/site-footer.tsx
  sea: "#1d7ec4" # --sea, app/globals.css. Also lib/viz.ts sea and water. Focus ring, links, active chips.
  coral: "#ff6b4a" # --coral, app/globals.css. Also lib/viz.ts coral. Faint page wash and a mid score.
  gold: "#e3b01c" # --gold, app/globals.css. Also lib/viz.ts gold. Amazing calendar days.
  wordmark: "#4a4742" # .wordmark and text-[#4A4742], app/globals.css and components/site-header.tsx. Same hex as lib/house.ts CHARCOAL.
  light:
    surface: "#ffffff" # --background, and the last stop of the body wash, app/globals.css
    on-surface: "#0b1f33" # --foreground. Body color is var(--cream), which is this navy, not a paper.
    panel: "#f4f8fc" # --panel, app/globals.css. Mail uses the same hex as PANEL in lib/mail-ui.ts.
    border: "rgba(11, 31, 51, 0.12)" # --line, app/globals.css. lib/mail-ui.ts LINE is the same string.
    # muted: gap. No muted hex. Secondary type is var(--cream) at /40, /45, /50, /55, /60, /65, /70, /75, /80, or /85.
  # dark: gap. app/globals.css .dark is unused shadcn scaffold. No TSX sets class "dark".
  # CSS --primary is oklch(0.205 0 0) in :root. It is not this file's primary. The copper pill does not use it.
  map:
    water: "#e8f2f8" # .leaflet-container, app/globals.css
    popup: "#ffffff"
    popup-text: "#0b1f33"
    popup-border: "rgba(11, 31, 51, 0.12)"
  house:
    # Share card and waterline only. lib/house.ts. Not the phone page canvas.
    sky-pink: "#EECBCD"
    peach: "#EED2C5"
    sun: "#F3E095"
    teal: "#85BCB1"
    sand: "#E7D3A2"
    hull: "#99825E"
    green: "#9A9D56"
    charcoal: "#4A4742"
    paper: "#F4EBD8" # also viewport themeColor PAPER, app/layout.tsx
    card-panel: "#F8F3E8" # components/house-frame.tsx --panel override
    card-line: "rgba(74, 71, 66, 0.16)" # components/house-frame.tsx
  score:
    # lib/viz.ts scoreHex / scoreInk. SVG and pips only.
    ">=8": "#2dd4bf"
    ">=6.5": "#5eead4"
    ">=5": "#f0c14b"
    ">=3.5": "#ff6b4a" # same hex as --coral
    rest: "#e23b3b" # same hex as --copper
    ink-high: "#042f2e" # score >= 6.5
    ink-mid: "#3a2a00" # score >= 5
    ink-low: "#140404"
typography:
  display:
    fontFamily: "var(--font-newsreader), Georgia, serif" # .home-line, app/globals.css. Newsreader via next/font in app/layout.tsx
    fontSize: 48px # 72px from 768px, same rule
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: 0
    fontStyle: italic
  page:
    fontFamily: "var(--font-newsreader), Georgia, serif" # .page-title, app/globals.css
    fontSize: 32px # 40px from 768px
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: 0
  wordmark:
    fontFamily: "var(--font-newsreader), Georgia, serif" # .wordmark, app/globals.css
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: -0.01em
  label:
    fontFamily: "var(--font-geist-sans), system-ui, sans-serif" # .kicker, app/globals.css
    fontSize: 11px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 0.2em
  nav:
    fontFamily: "var(--font-geist-sans), system-ui, sans-serif" # .nav-link, app/globals.css
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: 0
  score:
    fontFamily: "var(--font-geist-mono), ui-monospace, monospace" # .score-fig, app/globals.css. Ring figure is 28 / 500 in components/viz/score-ring.tsx
    fontWeight: 500
    lineHeight: 1
    # fontSize: gap. .score-fig sets no size. The ring hard-codes 28. The pip uses text-sm.
  # body fontSize, lineHeight, letterSpacing: gap. html is font-sans and sets no size. app/globals.css
  body:
    fontFamily: "var(--font-geist-sans)" # --font-sans, app/globals.css @theme. Face is Geist from app/layout.tsx
    fontWeight: 400
rounded:
  token: 0.625rem # --radius, app/globals.css
  sm: "calc(var(--radius) * 0.6)" # --radius-sm
  md: "calc(var(--radius) * 0.8)" # --radius-md. Nav links use the rounded-md utility.
  lg: 0.625rem # --radius-lg is var(--radius)
  xl: "calc(var(--radius) * 1.4)" # --radius-xl
  2xl: "calc(var(--radius) * 1.8)" # --radius-2xl. Inner cards and the regs stamp use rounded-2xl.
  3xl: "calc(var(--radius) * 2.2)" # --radius-3xl. Briefing card and essays use rounded-3xl.
  4xl: "calc(var(--radius) * 2.6)" # --radius-4xl
  # full: gap as a length. Copper actions use the rounded-full utility. No pill length is declared.
spacing:
  # Gap: @theme defines no spacing tokens. These are Tailwind's default scale (0.25rem per step) for utilities the chrome uses.
  2: 0.5rem # gap-2 header, py-2 footer button
  3: 0.75rem # px-3 header, skip-link inset
  4: 1rem # px-4 page gutter and footer button, app/(public)/layout.tsx and components/site-footer.tsx
  5: 1.25rem # p-5 briefing card, components/briefing-panel.tsx
  6: 1.5rem # py-6 main, md:px-6, md:p-7 is 1.75rem
  10: 2.5rem # space-y-10 between briefing blocks, components/briefing-panel.tsx
  header: 3.5rem # h-14, components/site-header.tsx
  page: 80rem # max-w-7xl shell, app/(public)/layout.tsx. Letter columns use max-w-3xl (48rem).
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "text-sm font-medium tracking-wide" # components/site-footer.tsx. Not the shadcn Button default.
    rounded: rounded-full
    padding: "px-4 py-2" # footer. Compact header, join strip, and coast hub are px-3.5 py-1.5. components/join-link.tsx
    shadow: "0 1px 0 rgba(11,31,51,0.12)"
    hover: "bg-[color:var(--copper)]/90"
  score-ring:
    track: "rgba(11,31,51,0.12)" # components/viz/score-ring.tsx
    strokeWidth: 8
    figure: "{colors.primary}"
    radius: 42 # SVG viewBox units, not the page radius token
  briefing-panel:
    backgroundColor: "{colors.light.panel}"
    textColor: "{colors.light.on-surface}"
    border: "{colors.light.border}"
    rounded: "{rounded.3xl}"
    padding: "p-5 md:p-7" # components/briefing-panel.tsx
  header:
    height: "{spacing.header}"
    backgroundColor: "var(--ink)/80" # components/site-header.tsx, plus backdrop-blur-md
    border: "{colors.light.border}"
  footer:
    border: "{colors.light.border}"
    padding: "px-4 py-8" # components/site-footer.tsx, plus safe-area bottom
omitted:
  - section: motion
    reason: "No motion tokens. app/globals.css has waterline-drift (14s and 22s, linear) and nav-busy-slide (1.05s, ease-in-out). Copper controls use the transition utility with no duration. prefers-reduced-motion is not handled. Do not invent a cubic-bezier scale."
---

# On This Water — design

Tokens above are the values already shipping. A gap stays a gap until the CSS changes in the same commit. `TYPE_SCALE.md` still describes a cream page and hexes that are not in `app/globals.css`. Do not paint from that table.

## Overview

This is a water-conditions board. Someone stands at the ramp, phone in one hand, before the sun is up, and needs the tide, the wind, and a go-or-wait read. It is a condition read, not a bite forecast, and not a shop or a landing page that has to persuade. The physical reference is a dock gauge and a tide book: navy figures on a white page, one red action, a ring for the number. The house drawings (a skiff on a pastel flat) sit above that page. They are not the page.

The shell is `app/(public)/layout.tsx`: sticky header, `max-w-7xl` main, footer. The morning itself is `components/briefing-panel.tsx`.

## Colors

The page is navy on white, plus one copper action. Two names are reversed and must be copied as written. In `app/globals.css`, `--cream` is the navy `#0b1f33` and `--ink` is the white `#ffffff`. Body text is `color: var(--cream)`. A warm paper called cream is the house card (`#F4EBD8` in `lib/house.ts`), not this page.

`lib/viz.ts` repeats the same six hexes for SVG, because SVG does not see the custom properties. Keep those hexes equal to the variables.

- **Primary** `{colors.primary}` — body text, headlines, the score figure, filled chips (`bg-[color:var(--cream)]` with `{colors.on-primary}` type). Source: `--foreground` / `--cream`.
- **Accent** `{colors.accent}` — the letter button, kickers, cited links' underline. Not for paragraphs. `components/site-footer.tsx`, `.kicker` usages.
- **Sea** `{colors.sea}` — focus ring, text links, the active filter chip, a logged calendar day. `app/globals.css` focus rule and `components/site-header.tsx`.
- **Surface** `{colors.light.surface}` — page canvas. The body also lays two faint washes under that white: `rgba(29, 126, 196, 0.1)` (sea) and `rgba(255, 107, 74, 0.07)` (coral), then `#ffffff`. `app/globals.css` `body`.
- **Panel and border** — cards use `{colors.light.panel}` inside `{colors.light.border}`. Same pair on the regs stamp.
- **Gold** `{colors.gold}` — an amazing calendar day that is not the YOLO day. `components/month-grid.tsx`.
- **Wordmark** `{colors.wordmark}` — "On This Water" only. Not body text.
- **Map** — Leaflet water `#e8f2f8`, popup white with navy type. `app/globals.css`.
- **House** — the share card and the waterline strokes. `lib/house.ts`, `components/house-frame.tsx`, `components/viz/waterline.tsx`. The browser `themeColor` is house paper `#F4EBD8` (`app/layout.tsx`). The page behind it stays white.
- **Score** — `scoreHex` / `scoreInk` in `lib/viz.ts`. The ring, the pip, and the mail swatch. Not backgrounds for cards.

**Gaps**

- No dark theme. `.dark` in `app/globals.css` is shadcn scaffold, including `--sidebar-primary: oklch(0.488 0.243 264.376)`. Nothing sets `class="dark"`.
- CSS `--primary` is `oklch(0.205 0 0)`. The shadcn `Button` default variant uses it. The letter button does not. Do not treat `--primary` as `{colors.primary}`.
- No single muted color. Opacity on the navy runs from `/40` to `/85`.
- `lib/viz.ts` exports `teal` `#1ea7a0` and nothing imports it. The teal that ships is house `TEAL` `#85BCB1`.
- Warnings are the class `text-amber-800` (`components/briefing-panel.tsx`). Quiet gauges use `border-rose-400/40 bg-rose-50 text-rose-900`. The logbook uses `text-rose-300` (`components/book-portal.tsx`). Those are Tailwind defaults, not custom properties.
- `TYPE_SCALE.md` lists cream `#FBF8F3`, ink `#16324A`, and diesel `#2F8FD6`. None of those hexes are in `app/globals.css`.

```yaml
colors:
  primary: "#0b1f33"
  on-primary: "#ffffff"
  accent: "#e23b3b"
  on-accent: "#ffffff"
  sea: "#1d7ec4"
  coral: "#ff6b4a"
  gold: "#e3b01c"
  wordmark: "#4a4742"
  light:
    surface: "#ffffff"
    on-surface: "#0b1f33"
    panel: "#f4f8fc"
    border: "rgba(11, 31, 51, 0.12)"
```

## Typography

Three faces, loaded in `app/layout.tsx` with `next/font/google`: Newsreader (`--font-newsreader`, normal and italic), Geist (`--font-geist-sans`), Geist Mono (`--font-geist-mono`). `app/globals.css` maps them to `--font-heading`, `--font-sans`, and `--font-mono`. Do not add a fourth face. Sizes below are the CSS that ships. `TYPE_SCALE.md` says the sizes lock.

Newsreader is the sentence a person reads out loud: the home line, the page title, the water name, the wordmark. Geist is the control and the kicker. Geist Mono is the figure.

- **Home line** `{typography.display}` — class `.home-line`. Italic Newsreader, 48px, 72px from 768px, weight 400, tracking 0, line-height 1.05.
- **Page title** `{typography.page}` — class `.page-title`. Roman Newsreader, 32px, 40px from 768px, line-height 1.1. The briefing H1 uses this.
- **Wordmark** `{typography.wordmark}` — class `.wordmark`. 18px, tracking -0.01em, never all caps. Color `{colors.wordmark}`.
- **Kicker** `{typography.label}` — class `.kicker`. 11px Geist, weight 600, tracking 0.2em, uppercase, line-height 1. On the page it is copper.
- **Nav** `{typography.nav}` — class `.nav-link`. 14px Geist, weight 400, tracking 0.
- **Geo lockup** — class `.geo-lockup`. 10px, weight 500, tracking 0.22em, uppercase. No family of its own, so it inherits Geist. Header paints it in sea. `app/globals.css`, `components/site-header.tsx`.
- **Score** — class `.score-fig` sets Geist Mono, weight 500, tabular nums, line-height 1, and no size. The ring draws the number at `fontSize="28"` (`components/viz/score-ring.tsx`). The pip is `text-sm font-semibold` (`components/score-pip.tsx`).

**Gaps**

- No body size, line-height, or tracking token. `html` is `font-sans` only.
- Mail does not use the web fonts. `lib/mail-ui.ts` sets Georgia for headings and `ui-sans-serif, system-ui, -apple-system, sans-serif` for kickers. The mail H1 is 32px / line-height 1.18. The mail button is 15px.
- Print stand-ins in `TYPE_SCALE.md` (Libre Baskerville, Inter) are not loaded on the site.

```yaml
typography:
  display:
    fontFamily: "var(--font-newsreader), Georgia, serif"
    fontSize: 48px
    fontWeight: 400
    lineHeight: 1.05
    letterSpacing: 0
  page:
    fontFamily: "var(--font-newsreader), Georgia, serif"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: 0
  label:
    fontFamily: "var(--font-geist-sans), system-ui, sans-serif"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 1
    letterSpacing: 0.2em
```

## Layout

The public shell is one column, centered, the same inset on the left and the right. `app/(public)/layout.tsx`: `mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-6`. Header and footer sit outside that padding. The header is its own `max-w-7xl` bar (`components/site-header.tsx`).

There is no spacing token in `@theme`. Utilities are Tailwind's default scale. The ones the chrome repeats:

- Header: `h-14`, `px-3` then `sm:px-4` `md:px-6`, `gap-2`. Sticky `top-0`, `z-30`, `pt-[env(safe-area-inset-top)]`.
- Main: `px-4 py-6`, `md:px-6`.
- Briefing stack: `space-y-10`. Card padding `p-5 md:p-7`.
- Footer: `px-4 py-8`, plus `pb-[max(1.75rem,env(safe-area-inset-bottom))]`.
- Letter, join, and water copy sit in `max-w-3xl` or `max-w-xl` inside the shell.

Breakpoints are Tailwind's, not a custom `screens` map. Type steps at 768px. The desktop nav appears at `lg`. The geo lockup at `xl`. Compare in the bar at `2xl`.

More space sits between sections (`space-y-10`) than inside a card. The page title has `mt-3` under the kicker and the summary has `mt-4` under the title.

```yaml
spacing:
  2: 0.5rem
  4: 1rem
  6: 1.5rem
  10: 2.5rem
  header: 3.5rem
  page: 80rem
```

## Elevation & Depth

The page is flat. Depth is a border, a panel fill, or a 1px line. Not a glow.

- Copper actions: `shadow-[0_1px_0_rgba(11,31,51,0.12)]`. Offset 1px, no blur. `components/site-footer.tsx`, `components/join-link.tsx`.
- Filter row: `shadow-[0_8px_24px_rgba(11,31,51,0.06)]`. The only soft shadow on product chrome. Neutral navy at 6%. `components/filters.tsx`.
- Calendar: YOLO is `shadow-[0_0_0_1px_var(--copper)]`. Amazing is the same with `--gold`. No blur. Today adds `ring-2 ring-[color:var(--cream)] ring-offset-1`. `components/month-grid.tsx`.
- Header: `bg-[color:var(--ink)]/80` and `backdrop-blur-md`. The bar is translucent white.
- Menu sheet: shadcn `shadow-lg` on `components/ui/sheet.tsx`. Product pages do not add their own.

Cards that have a border do not also get the filter shadow. The briefing card is border plus panel only.

## Shapes

Radius tokens live in `app/globals.css` `@theme`, all derived from `--radius: 0.625rem`. Product chrome does not use the small end of that scale for the main card.

- **Pills** — copper actions and the method chips are `rounded-full`. No pixel value is stored for that pill.
- **Briefing card, essays, coast sections** — `rounded-3xl`, which is `--radius-3xl`: `calc(var(--radius) * 2.2)`.
- **Inner cards, windows, regs stamp** — `rounded-2xl` (`calc(var(--radius) * 1.8)`). `components/regs-stamp.tsx`, `components/briefing-panel.tsx`.
- **Nav links and the score pip** — `rounded-md`.
- **Sheet rows** — `rounded-xl`.
- **House card inner** — `rounded-xl` on paper, inside a 12px pastel frame. `components/house-frame.tsx`. The frame's outer corners are square. The drawing figures use `rounded-3xl` (`components/house-art.tsx`).

No side stripe on a card. The calendar's state is the border color.

```yaml
rounded:
  token: 0.625rem
  sm: "calc(var(--radius) * 0.6)"
  md: "calc(var(--radius) * 0.8)"
  lg: 0.625rem
  2xl: "calc(var(--radius) * 1.8)"
  3xl: "calc(var(--radius) * 2.2)"
```

## Voice & Content Strategy

The page reports the gauge. It does not sell a bite, a spot, or a secret.

These are the rules already in the copy and the feeds. A new line has to pass all of them.

- Every number comes from the instrument. Tides, levels, and water temperature are NOAA CO-OPS. U.S. wind and weather are NWS. The readers are the ones already in the repo (`lib/noaa.ts`, `lib/nws.ts`, and the modeled path the coast registry names). Where a coast has no NOAA gauge, the page says the tide is a model. Do not type a number the feed did not return.
- A condition read is not a bite. The footer says "Scores are a go-or-wait read, not a bite forecast." (`components/site-footer.tsx`). Mail and the morning line say "Scores are 1–10, not a bite."
- Scores are that go-or-wait read, not a bite forecast. `/water/<id>` does not print a score (`scripts/test-water-pages.ts`).
- No honey holes, no GPS pins someone whispered, no named secret spots. `app/(public)/for-the-letter/page.tsx`.
- Jacks never headline. Same page.
- Roosterfish only for Mexico, never the Gulf. The letter page says "Roosterfish never on Gulf water." The offshore essay says "Roosterfish is Baja."
- GT only for Seychelles. The letter page says "GT is Seychelles only."
- Islamorada does not own Key Largo or Flamingo. The letter page says Islamorada does not own the whole Keys. The Florida essay keeps Key Largo, Islamorada, and Flamingo as different water. `app/(public)/join/page.tsx` lists them as separate desks.
- No Rollover Pass. The letter page and the Texas essay: it was filled in 2019.
- Closures are the cited book, then "verify before you keep a fish." Do not invent a season to sound specific.

Controls that ship: "Get the Saturday letter free", "Get the letter free", "Join the list", "Or the 5am list". A button is a verb and an object. The kicker above a title is the place and the water, or a section name, in `.kicker`. That eyebrow is part of this system.

## Components

Shared pieces, as they render today. States that are not listed are not built.

- **Primary button** — copper pill, white type, `rounded-full`, shadow `0 1px 0 rgba(11,31,51,0.12)`, hover `var(--copper)` at 90%. Footer padding `px-4 py-2` (`components/site-footer.tsx`). Header, join strip, and coast hub use the compact padding `px-3.5 py-1.5` (`components/join-link.tsx`, `components/join-strip.tsx`, `components/coast-hub-waters.tsx`). Focus is the global ring: `2px solid var(--sea)`, offset 3px (`app/globals.css`). No disabled style and no loading style on this link. The shadcn `Button` default (`bg-primary`, `components/ui/button.tsx`) is not this control.
- **Menu button** — shadcn `Button` `variant="ghost"` `size="icon"`, `components/site-header.tsx`. Icon is the Lucide menu. It opens the sheet. It is not the letter button.
- **Header** — `components/site-header.tsx`. Sticky, 56px, translucent white, bottom border `--line`. Wordmark plus `BrandMark` (`components/house-art.tsx`, `/art/logo-v2-64.png` or `logo-v2-128.png`). One copper button: "Get the letter free". "Or the 5am list" is a text link in the sheet, under the button. Desktop links use `.nav-link`. Active link is full navy; idle is navy at 75%.
- **Footer** — `components/site-footer.tsx`. Centered. Wordmark, then "Want the Saturday letter?", the copper button, then "Join the list" as a copper text link. The last line is the go-or-wait sentence. Top border `--line`. No subscribe card in the footer.
- **Briefing panel** — `components/briefing-panel.tsx`. `rounded-3xl` panel, `--line` border, `--panel` fill. Kicker, `.page-title`, summary at navy /70, then `ScoreRing`. Sections divide with `border-t` in `--line`. Inner lists are `rounded-2xl` panels.
- **Score ring** — `components/viz/score-ring.tsx`. Default 120px, the briefing passes 148. Track `rgba(11,31,51,0.12)`, stroke 8, round cap, color from `scoreHex`. Figure is navy Geist Mono at 28 / 500. "OF 10" is `rgba(11,31,51,0.75)` at font size 8. Label under the svg is 10px, tracking 0.18em, navy at 75%.
- **Score pip** — `components/score-pip.tsx`. `rounded-md`, `text-sm`, background `scoreHex`, type `scoreInk`.
- **Regs stamp** — `components/regs-stamp.tsx`. `rounded-2xl` panel, kicker "Regs cited" in copper, the book linked, the span, the note. A coast with no stamp renders nothing.
- **Waterline** — `components/viz/waterline.tsx`. Two strokes, house teal `#85BCB1` and house peach `#EED2C5`. They drift. See the omitted motion note.
- **House frame** — `components/house-frame.tsx`. Pastel gradient frame, 12px padding, paper inner at `#F4EBD8`. Used for the share card, not the phone page's sections.
- **Hero drawings** — `components/house-art.tsx`. `/art/field-letter-header.jpg`, `/art/room-salt-water.jpg`, `/art/welcome-email.jpg`, `/art/sheet-header.jpg`. Figure ground is `#F4EBD8`, `rounded-3xl`, border `--line`.

```yaml
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "text-sm font-medium tracking-wide"
    rounded: rounded-full
    padding: "px-4 py-2"
    shadow: "0 1px 0 rgba(11,31,51,0.12)"
  briefing-panel:
    backgroundColor: "{colors.light.panel}"
    border: "{colors.light.border}"
    rounded: "{rounded.3xl}"
    padding: "p-5 md:p-7"
  score-ring:
    track: "rgba(11,31,51,0.12)"
    strokeWidth: 8
    figure: "{colors.primary}"
```

## Do's and Don'ts

- **Do** read this file before any UI change, and change a token here only when the cited CSS changes in the same commit.
- **Do** keep body type at `#0b1f33` on `#ffffff`. The variable for that navy is `--cream`.
- **Do** use Newsreader for the sentence, Geist for the control, Geist Mono for the figure.
- **Do** keep the filled action on `#e23b3b` with white type and `rounded-full`, unless you are editing the mail button in `lib/mail-ui.ts` (that one is `#1d7ec4`, padding `13px 20px`, radius `10px`).
- **Do** take every number from the feed that already supplies it, and say when a tide is a model.
- **Do** call a score a go-or-wait read. The footer sentence stays "Scores are a go-or-wait read, not a bite forecast."
- **Don't** add a purple gradient, or turn on the unused `.dark` block to get `--sidebar-primary`.
- **Don't** add a glow. A shadow in copper, sea, coral, or gold, or a colored blur, is a glow. The calendar ring is `0 0 0 1px` with no blur. The filter shadow stays `rgba(11,31,51,0.06)`.
- **Don't** put a stock photo in the hero. The drawings that ship are the files under `public/art/`. Do not point an `Image` at a stock URL.
- **Don't** paint the page from `TYPE_SCALE.md`'s cream `#FBF8F3` or diesel `#2F8FD6`. Those hexes are not on the site.
- **Don't** set a paragraph in copper, and don't add a face beyond Newsreader, Geist, and Geist Mono.
- **Don't** headline jacks. Don't put roosterfish on Gulf water. Don't put a GT anywhere but Seychelles. Don't let Islamorada stand in for Key Largo or Flamingo. Don't write Rollover Pass. Don't write a honey hole or a secret spot.
- **Don't** print a score on `/water/<id>`.
- **Don't** invent a muted hex, a pill radius, a body size, or a motion curve to fill a gap this file marks.
