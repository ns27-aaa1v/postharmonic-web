---
name: postharmonic
description: A quiet, dense interface whose every colour, radius, shadow and font comes from one skin file.
colors:
  page: "oklch(0.985 0.002 262)"
  canvas: "oklch(0.965 0.003 262)"
  surface: "oklch(1 0 0)"
  inset: "oklch(0.975 0.003 262)"
  hover: "oklch(0.955 0.004 262)"
  hover-2: "oklch(0.925 0.005 262)"
  field: "oklch(0.955 0.004 262)"
  ink: "oklch(0.21 0.012 262)"
  ink-2: "oklch(0.4 0.012 262)"
  ink-3: "oklch(0.5 0.01 262)"
  line: "oklch(0.925 0.004 262)"
  line-strong: "oklch(0.885 0.005 262)"
  brand: "oklch(0.52 0.2 262)"
  brand-ink: "oklch(0.46 0.19 262)"
  brand-tint: "oklch(0.95 0.03 262)"
  on-brand: "oklch(0.99 0 0)"
  green: "oklch(0.52 0.15 150)"
  orange: "oklch(0.55 0.16 52)"
  red: "oklch(0.55 0.2 25)"
typography:
  title:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    letterSpacing: "-0.025em"
  heading:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 500
  body:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.54
  label:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 500
  caption:
    fontFamily: "Inter Variable, ui-sans-serif, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 400
  mono:
    fontFamily: "JetBrains Mono Variable, ui-monospace, SF Mono, monospace"
    fontSize: "12px"
    fontWeight: 400
rounded:
  chip: "6px"
  control: "8px"
  card: "10px"
  overlay: "12px"
  pill: "9999px"
spacing:
  unit: "4px"
  page-x: "20px"
  page-x-md: "32px"
  topbar: "44px"
  sidebar: "232px"
  control: "32px"
components:
  button-default:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
    rounded: "{rounded.control}"
    height: "32px"
    padding: "0 10px"
  button-outline:
    backgroundColor: "{colors.page}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "32px"
  button-ghost:
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "32px"
  button-link:
    textColor: "{colors.brand-ink}"
  badge-default:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.on-brand}"
    rounded: "{rounded.pill}"
    height: "20px"
    padding: "0 8px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
  sidebar:
    backgroundColor: "{colors.canvas}"
    width: "232px"
  topbar:
    backgroundColor: "{colors.page}"
    height: "44px"
---

# Design System: postharmonic

Values in the frontmatter are the Quiet skin, light theme. They are the defaults, not the only values: every token below changes with the skin. Write components against token names, never against these values.

## Overview

**Creative North Star: "One file re-inks everything."**

Quiet is cool neutral ground, an ink ramp, hairline rings and one cobalt signal, set in Inter at 13px. It is dense and Linear-like on purpose, and it is the default. Enamel is a second skin that exists to prove the token mapping (midnight blue, porcelain, a yellow primary, tight corners, keylines instead of soft shadows). Expect the product's own skin to replace it.

Key characteristics:

- Three values carry a Quiet screen: ground, ink and one signal.
- Depth comes from 1px rings, not from large shadows.
- Numbers are tabular and right-aligned. A bar's length is the quantity it shows.
- A pressed control moves down 1px. A disabled control loses its hue (grayscale) as well as its strength.
- Fonts are self-hosted. The app works offline.

## Colors

Token names are Beautiful UI's. shadcn names (`background`, `primary`, `muted`, `border`, `ring` ...) are aliases of them in `src/index.css`, so a shadcn component and a Beautiful UI component follow the same skin. The one rename: Beautiful UI's `accent`, `accent-ink`, `accent-tint` are `brand`, `brand-ink`, `brand-tint` here, because shadcn uses `accent` for a hover surface.

| Token | Use |
|---|---|
| `page` | App background, outline button fill. |
| `canvas` | Sidebar. One step off the page. |
| `surface` | Cards, popovers, dialogs, the selected segment of a switch. |
| `inset` | Recessed wells: search trigger, copy-command chip, code. |
| `hover`, `hover-2` | Hover and selected surface; `hover-2` is the track of a bar and the stronger step. |
| `field` | Input and secondary-button fill. |
| `stripe`, `stripe-bg` | Zebra rows and stripe fills. |
| `scrim` | Behind a dialog. Never blur the backdrop. |
| `ink`, `ink-2`, `ink-3` | Text: primary, secondary, tertiary. Each clears 4.5:1 on all seven surfaces in the skin that defines it. |
| `line`, `line-strong` | Hairlines and rings. `line-strong` for controls and input borders. |
| `brand` | The signal as a fill: primary button, default badge, chart series 1. |
| `brand-ink` | The signal as text, link, caret and focus ring. |
| `brand-tint` | A soft signal wash behind selected or highlighted content. |
| `on-brand` | Text on a `brand` fill. |
| `brand-edge` | Border of a `brand` fill. Transparent in Quiet. A skin whose brand is close to the page colour sets it to a line so the fill stays visible. |
| `green`, `orange`, `red` + `-tint` | Status: pass, warn, fail. Tints are washes behind a status. |
| `tooltip-bg`, `-fg`, `-muted`, `-border` | Tooltips only. They invert against the page. |

### Named Rules

**The Fill-Is-Not-Text Rule.** `brand` is a fill. `brand-ink` is the same signal as text. Never write `text-primary` or `text-brand`: in Enamel light, brand is yellow and the text disappears.

**The Tokens-Only Rule.** A component names tokens and nothing else. A literal colour (`#`, `oklch()`, `bg-white`), a literal radius, or a shadow value in a component is a hole in the mapping and will not follow the skin. When the shadcn CLI adds a variable with a literal colour to `src/index.css`, point it at a canonical name.

**The One Signal Rule.** One signal colour per screen. Status colours mark state only and are never decoration.

## Typography

Fonts come from the skin: `--skin-font-sans` and `--skin-font-mono` (Quiet: Inter Variable, JetBrains Mono Variable; Enamel: Overpass Variable, Overpass Mono Variable). Use `font-sans` and `font-mono`. Never name a family in a component.

| Role | Size and weight | Use |
|---|---|---|
| Title | 17px, 600, tight tracking | Section title. |
| Heading | 15px, 500 | Empty and error state titles, section headings in a screen. |
| Body | 13px (`text-sm`, remapped), 400 | Everything else. Tailwind's `text-sm` is 13px in this app, so shadcn controls match. |
| Label | 12px to 13px, 500 | Page title in the top bar (13px), segment labels, small table text (12px). |
| Caption | 11px | Secondary line under a name. |
| Mono | 12px | Commands, commit hashes, code. |

The type ramp is arbitrary pixel sizes (`text-[15px]`), which is how the build writes it. Body copy caps at 60ch to 68ch. Numbers in tables and bars use `tabular-nums`. There is no display size in the product screens.

## Layout

The shell is a 232px sidebar (`bg-canvas`, a 1px right ring) beside a column with a 44px top bar (a 1px bottom ring) and a scrolling `main`. Below `md` the sidebar is hidden, a menu button opens the nav as a dropdown, and a search icon opens the command menu.

Spacing is Tailwind's scale on a 4px unit (`--spacing` is a skin value, so a skin can change density). Page content sits at `px-5 py-6`, `md:px-8`. Controls are 32px high by default (`sm` 28px, `xs` 24px, `lg` 36px). Table headers are 40px high. Rows of key-value content use a two-column grid, `11rem` then the rest, from `md` up.

Every screen is a route with `staticData: { title }`. The shell shows the title in the top bar and the document title. Add the screen to `src/components/shell/nav.ts` and it appears in the sidebar, the mobile menu and the command menu.

## Elevation & Depth

Flat with rings. Each level is a 1px ring plus, in Quiet, a faint shadow. Enamel draws the same levels with keylines and double rules, so never assume a level has a blur.

| Token | Use |
|---|---|
| `shadow-hairline` | Panels on a ground, wells, token strips. |
| `shadow-btn` | Buttons that are not a brand fill; a selected segment. |
| `shadow-card` | Cards. |
| `shadow-raised` | Menus and popovers. |
| `shadow-overlay` | Dialogs and the command menu. |
| `shadow-inset-field` | Pressed or recessed fields. |

shadcn's `shadow-xs`, `-sm`, `-md`, `-lg` and `-xl` are mapped to these, so a vendored component follows the skin. Divider lines in the shell use `shadow-[inset_..._var(--line)]`, which follows the skin but is a literal shadow shape; prefer `border-line` or `shadow-hairline` in new code.

## Shapes

Radius is by role, not by size. Use these four plus pill:

| Utility | Quiet | Enamel | Use |
|---|---|---|---|
| `rounded-chip` | 6px | 2px | Menu items, nav items, segment buttons. |
| `rounded-control` | 8px | 3px | Buttons, inputs, selects. |
| `rounded-card` | 10px | 4px | Cards, strips, panels. |
| `rounded-overlay` | 12px | 6px | Dialogs, popovers, the command menu. |
| `rounded-pill` | 9999px | 2px | Badges, switches, bar tracks. |

shadcn's size names are mapped by role: `rounded-lg` is control, `rounded-md` and `-sm` are chip, `rounded-xl` is overlay, `rounded-4xl` is pill. `rounded-full` is for status dots only (the 6px to 8px dot beside a status label), which stay round in every skin. Anything else that should be a pill uses `rounded-pill`, because in Enamel pills are square.

## Components

Icons in authored UI come only from `lucide-react`, at `size-3.5` in nav and dense rows, `size-4` in buttons. No glyph characters, no other icon set. `src/components/ui` holds vendored shadcn primitives on Base UI: badge, button, checkbox, command, dialog, dropdown-menu, input-group, input, kbd, select, separator, skeleton, sonner, switch, table, tabs, textarea, tooltip. Import from there; do not write a second button.

### Buttons

Variants: `default` (brand fill, with `brand-edge` border), `outline`, `secondary`, `ghost`, `destructive` (red wash), `link` (`brand-ink` text). Sizes: `default` 32px, `sm`, `xs`, `lg`, and `icon`, `icon-xs`, `icon-sm`, `icon-lg`. One `default` button per view. Icon-only buttons need an `aria-label`. Press moves 1px down. Focus shows a 3px ring from `ring`, which is `brand-ink`.

### Badge

20px high, pill shape. Variants as for buttons. Use `outline` for a neutral tag such as a run kind. Use status colours only for status.

### States

Every screen ships loading, empty and error.

- **Loading:** `Skeleton` blocks in the shape of the screen's own content. Make the real component render placeholder rows when its data is absent, and set `aria-busy` on it. There is no shared loading component.
- **Empty:** `EmptyState` from `src/components/states.tsx`. A 15px title, then copy that says what the screen will show and one action, often a `CopyCommand`.
- **Error:** `ErrorState` from the same file. A red dot, a title that says what failed, copy that says what to do, and `onRetry` for the Try again button. It has `role="alert"`.
- `CopyCommand` shows a shell command in mono with a copy button.

### Data table

`Table` from `ui/table`. Numeric columns are right-aligned with `tabular-nums`; secondary columns use `text-ink-2`, identifiers `text-ink-3`; hashes use `font-mono` at 12px; missing values show an em dash. A bar showing a quantity is drawn to scale on a `hover-2` track, with status colours only when the bar is a pass or fail count.

### Shell

`AppShell` wraps every route. The sidebar has a mark, a search trigger with a `Kbd` shortcut, and the nav list with one highlight that glides between items on hover and focus (200ms, `ease-out-strong`). `CommandMenu` opens with the shortcut from `COMMAND_SHORTCUT`. `AppearanceSwitch` sits at the right of the top bar and sets skin and theme.

### Toasts and dialogs

`sonner` toasts take the app's theme and colour each status icon. `Dialog` uses `scrim` and `shadow-overlay`, with no backdrop blur.

## Motion

The only authored motion is the re-ink: changing skin or theme wipes the new look in behind a 45 degree edge from the top right corner (520ms, `cubic-bezier(0.23, 1, 0.32, 1)`), driven by `setAppearance` in `src/lib/appearance.ts`. It is skipped when the browser lacks view transitions or the user prefers reduced motion. Always change skin or theme through `setAppearance`, never by setting the class directly.

Hover and press feedback uses 100ms colour transitions and a 1px press. Use `ease-out-strong` or `ease-link` from the skin for any new easing.

The rule: at most one signature effect per screen, tied to a moment that matters. Do not add more.

## New skin

A skin is one CSS file of values. Components never change.

1. Copy `src/skins/quiet.css` to `src/skins/<name>.css`.
2. Change the light selector from `:root` to `[data-skin="<name>"]` and the dark one from `.dark` to `[data-skin="<name>"].dark`.
3. Set every value: fonts, the four radii and pill, easings, `--spacing`, surfaces, inks, lines, brand set, status set, tooltip set, shadows. Keep each ink at 4.5:1 or better on every surface. Make `brand-ink` readable as text on `page` even when `brand` is not.
4. Add `@import "./skins/<name>.css";` to `src/index.css`.
5. Add the name to `SKINS` in `src/lib/appearance.ts`.
6. Open each screen, flip to the skin in both themes with the appearance switch, and look for anything that does not change: it is reading a value that is not a token.

When a Beautiful UI component is vendored later, rename its `accent` classes to `brand` and swap its iconoir imports for `lucide-react`. Vendored primitives in `src/components/ui` stay in upstream form and are excluded from Biome. Five carry a patch marked `Local patch` (dialog, sonner, kbd, button, badge). Re-adding one with overwrite drops its patch; re-apply it.

## Do's and Don'ts

### Do:
- **Do** use token utilities: `bg-surface`, `text-ink-2`, `border-line`, `rounded-control`, `shadow-card`, `font-mono`.
- **Do** use `text-brand-ink` for signal-coloured text and `bg-brand` for signal fills.
- **Do** build every screen's three states before its happy path is finished.
- **Do** right-align numbers and set them in `tabular-nums`.
- **Do** put a Skeleton in the shape of the content while it loads.
- **Do** import icons from `lucide-react`.

### Don't:
- **Don't** use `text-primary`, `text-brand`, a literal colour, `rounded-full` on anything but a status dot, or a hand-written shadow in a component.
- **Don't** name a font family or a pixel radius in a component.
- **Don't** blur a backdrop or add decorative shadows. Depth is a ring.
- **Don't** add a second signature effect to a screen.
- **Don't** edit a vendored primitive for a one-off look. Wrap it, or change the token.
- **Don't** copy Quiet's values into a component to match it. Change the skin file instead.
