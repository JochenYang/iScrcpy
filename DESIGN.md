---
version: alpha
name: iScrcpy
description: Dark-by-default Electron desktop UI around scrcpy — Catppuccin-style surfaces, one indigo brand colour, pill controls on rounded cards, motion as feedback only.
omitted:
  - section: Elevation & Depth
    reason: Depth comes from 1 px borders and one dialog shadow; there is no elevation scale.
colors:
  light:
    background: "#ffffff"
    surface: "#ffffff"
    surface-muted: "oklch(0.97 0 0)"
    foreground: "oklch(0.145 0 0)"
    foreground-muted: "oklch(0.556 0 0)"
    primary: "#6366f1"
    primary-hover: "#4f46e5"
    on-primary: "#ffffff"
    border: "oklch(0.922 0 0)"
    success: "#16a34a"
    warning: "#d97706"
    destructive: "oklch(0.577 0.245 27.325)"
    danger-solid: "oklch(0.577 0.245 27.325)"
    sidebar: "oklch(0.985 0 0)"
  dark:
    background: "#181825"
    surface: "#1e1e2e"
    surface-muted: "#2a2a3e"
    foreground: "#ffffff"
    foreground-muted: "#a6adc8"
    primary: "#6366f1"
    primary-hover: "#4f46e5"
    on-primary: "#ffffff"
    border: "#313244"
    success: "#4ade80"
    warning: "#fbbf24"
    destructive: "#f87171"
    danger-solid: "oklch(0.55 0.2 26)"
    sidebar: "#1e1e2e"
typography:
  page-title:
    fontFamily: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
  dialog-title:
    fontFamily: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
  section-title:
    fontFamily: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
  body:
    fontFamily: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  label:
    fontFamily: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
  helper:
    fontFamily: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
  label-small:
    fontFamily: -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
rounded:
  sm: 6px
  md: 8px
  lg: 10px
  popover: 14px
  card: 18px
  control: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  control-gap: 8px
  page: 32px
motion:
  state-change:
    duration: 120ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  card-toggle:
    duration: 200ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  overlay:
    duration: 300ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  drawer:
    duration: 360ms
    timingFunction: cubic-bezier(0.32, 0.72, 0, 1)
  surface-morph:
    duration: 500ms
    timingFunction: cubic-bezier(0.34, 1.3, 0.64, 1)
  reduced-motion:
    duration: 150ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
components:
  button-primary:
    backgroundColor: "{colors.light.primary}"
    textColor: "{colors.light.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    height: 40px
    padding: 20px
  button-primary-hover:
    backgroundColor: "{colors.light.primary-hover}"
  button-primary-small:
    height: 32px
    padding: 12px
    typography: "{typography.label-small}"
  button-secondary:
    backgroundColor: "{colors.light.surface}"
    textColor: "{colors.light.foreground}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    height: 40px
  button-secondary-hover:
    backgroundColor: "{colors.light.surface-muted}"
  button-outline:
    backgroundColor: transparent
    textColor: "{colors.light.foreground}"
    rounded: "{rounded.control}"
    height: 40px
  button-outline-hover:
    backgroundColor: "{colors.light.surface-muted}"
  button-ghost:
    backgroundColor: transparent
    textColor: "{colors.light.foreground-muted}"
    rounded: "{rounded.control}"
    height: 32px
    width: 32px
  button-ghost-hover:
    backgroundColor: "{colors.light.surface-muted}"
    textColor: "{colors.light.foreground}"
  button-destructive:
    backgroundColor: "{colors.light.danger-solid}"
    textColor: "#ffffff"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    height: 40px
  button-destructive-hover:
    backgroundColor: "{colors.light.destructive}"
  card:
    backgroundColor: "{colors.light.surface}"
    rounded: "{rounded.card}"
    padding: 24px
  card-compact:
    backgroundColor: "{colors.light.surface}"
    rounded: "{rounded.card}"
    padding: 16px
  dialog-panel:
    backgroundColor: "{colors.light.background}"
    rounded: "{rounded.card}"
    padding: 20px
  menu-panel:
    backgroundColor: "{colors.light.background}"
    rounded: "{rounded.card}"
    padding: 8px
  input:
    backgroundColor: transparent
    textColor: "{colors.light.foreground}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    height: 44px
  switch:
    backgroundColor: "{colors.light.surface-muted}"
    rounded: "{rounded.control}"
    height: 28px
    width: 48px
  badge:
    backgroundColor: "{colors.light.surface-muted}"
    textColor: "{colors.light.foreground-muted}"
    typography: "{typography.label-small}"
    rounded: "{rounded.control}"
    padding: 10px
  badge-brand:
    backgroundColor: "#e8e8fd"
    textColor: "{colors.light.primary}"
  badge-success:
    backgroundColor: "#dcf1e4"
    textColor: "{colors.light.success}"
  badge-warning:
    backgroundColor: "#f9ebda"
    textColor: "{colors.light.warning}"
  badge-destructive:
    backgroundColor: "#fadede"
    textColor: "{colors.light.destructive}"
  tooltip:
    backgroundColor: "{colors.light.background}"
    textColor: "{colors.light.foreground}"
    typography: "{typography.label-small}"
    rounded: "{rounded.control}"
    padding: 12px
  toast:
    backgroundColor: "{colors.light.surface}"
    textColor: "{colors.light.foreground}"
    rounded: 0px
    width: 352px
  sidebar-item-active:
    backgroundColor: "#e8e8fd"
    textColor: "{colors.light.primary}"
    rounded: "{rounded.control}"
  sidebar-item-active-collapsed:
    rounded: "{rounded.popover}"
  sidebar-item-hover:
    backgroundColor: "{colors.light.surface-muted}"
---

## Overview

iScrcpy is a desktop tool for mirroring and recording Android devices through scrcpy. The interface should feel like a calm native utility: one indigo brand colour on soft neutral surfaces, pill-shaped controls, large rounded cards, and motion that only answers the user. It is **dark by default** (`#181825`, never pure black) with a complete light theme; both themes are first-class and every token above exists in both groups.

The contributor-facing rules that expand on this file live in `docs/design-system.md`; the runtime source of truth for every value here is `src/styles/index.css` (Tailwind 4 `@theme`) and `src/lib/ease.ts`. When they disagree, the CSS wins and this file is wrong.

## Colors

```yaml
# The 15 % status tints over the light surface (what Tailwind's `bg-primary/15`
# resolves to there). Component tokens cannot mix colours, so the badges below
# reference these.
tints:
  primary-15: "#e8e8fd"
  success-15: "#dcf1e4"
  warning-15: "#f9ebda"
  destructive-15: "#fadede"
```

- **Primary (`#6366f1`)** is the only brand colour: primary buttons, the active sidebar pill (as a 15 % tint with primary text), focus rings and the WiFi/type badge. It does not change between themes.
- **Surfaces** step from `background` to `surface` (cards, menus, dialogs) to `surface-muted` (hover fills, secondary buttons, switches off). Dark surfaces reuse the Catppuccin mantle palette so indigo, borders and backgrounds stay in one family.
- **Status colours** are text-and-tint pairs: success, warning and destructive are used as coloured text on a 15 % tint of themselves, never as large fills — the one exception is `danger-solid`, the filled destructive button whose white text must stay at or above 4.5:1 contrast.
- **Borders** are always 1 px `border`; there is no divider or shadow scale.

## Typography

The system UI stack only (Segoe UI on Windows, the platform font elsewhere); no web fonts are loaded. One family, five sizes:

- **Page title** (`24px / 600`) — one per page, top left of the `p-8` page column.
- **Section and dialog titles** (`16px / 500`) — card headings and `h2` of every dialog.
- **Body** (`14px / 400`) — settings rows, descriptions, file rows; **Label** (`14px / 500`) — buttons, menu items, field labels.
- **Helper** (`12px / 400`, `foreground-muted`) — descriptions under a setting, footers; **Small label** (`12px / 500`) — badges, tooltips, the save-button morph text.

Text is never smaller than 12 px and never bolder than 600. Device names truncate with an ellipsis; status badges keep their words (they morph letter by letter rather than abbreviating).

## Layout & Spacing

- **Shell:** 40 px title bar (drag region) on top; left sidebar 12 rem expanded / 4 rem collapsed; the main column scrolls inside `SidebarInset`.
- **Page:** `p-8` (32 px) padding, `gap-8` (32 px) between sections, header row with the page title left and actions right.
- **Card:** one `rounded-2xl border bg-card p-6` card per section, `gap-6` inside; settings rows are `label` elements with title + helper on the left and the control on the right (`gap-6`). No cards inside cards.
- **Controls** are 32 px (small, icon, title bar) or 40 px (default) tall and sit 8 px apart (`gap-2`); the device card uses `p-4` and `gap-4`.
- **Dialogs** are `max-w-sm` (or `max-w-md` for close-confirm and update), 20 px padding; the file manager is `max-w-3xl` × `min(720px, 90vh)`.
- Spacing is the 4 px scale (`xs 4`, `sm 8`, `md 16`, `lg 24`, `xl 32`); nothing uses an odd value.

## Shapes

Everything that can be a pill is a pill: buttons, text fields, switches, badges, tooltips and the expanded sidebar item are fully rounded (`9999px`). Containers are rounded rectangles — cards, dialogs, menus and the file manager at 18 px, the collapsed sidebar rail item at 14 px. Radii come from one base (`--radius` 10 px) so nested shapes stay concentric; no square corners except the toast island.

## Motion & Micro-interaction

Motion is feedback, never decoration: nothing loops except loading indicators and the startup splash. Durations are the `--dur-*` tokens (`state-change 120ms` for hover/press/colour, `card-toggle 200ms` for cards, inputs and switches, `overlay 300ms` for overlays); `drawer` is the sidebar-width curve; `surface-morph` is the spring that grows a panel out of its trigger (implemented as a motion spring `duration 0.5 / bounce 0.22`, approximated here by an overshooting bezier).

- **Continuity:** pages and tab panels enter from the side of the chosen tab (8 px, 180 ms); the file manager and dialogs grow out of the button that opened them and fold back into it **with their content visible for the whole travel** — a blank box that fills in later is a defect; controls join and leave rows by scaling in place while their neighbours glide (`layout`), removed list items shrink out.
- **Only transform:** transitions move and scale with `transform`; never animate `width`, `height`, `top` or `margin` on an element whose reflow moves others. Reduced motion (`prefers-reduced-motion`) removes travel and scaling everywhere and keeps a 150 ms fade; loading spinners stay.
- **Press:** controls scale to 0.97 on tap (`SPRING_PRESS`); text changes inside a fixed-width control morph letter by letter (`TextMorph`), they do not cross-fade.
- **Sound** is opt-in (default off) and feedback only — toasts, save, delete, download; never per press.

## Voice & Content Strategy

The product speaks the user's language first: every string ships in all seven locales (`zh-CN`, `en-US`, `ja-JP`, `ko-KR`, `es-ES`, `fr-FR`, `tr-TR`) with `zh-CN` as the fallback; English-only placeholders are not accepted. Copy is short and literal — status badges are single words ("已连接", "投屏中"), buttons are verbs ("开始投屏", "保存"), helpers explain one consequence in one line. Errors state what failed and what to do next, without leaking paths, device serials or stack traces; toasts confirm outcomes, never narrate process.

## Components

Every visible control is a beUI component from `src/components/motion/`; native `button` / `input` / `select` styling is not allowed. Hover hints use the beUI `Tooltip`, never a native `title`.

- **Buttons** → `src/components/motion/button/base.tsx` — `button-primary`, `button-secondary`, `button-outline`, `button-ghost`, `button-destructive`; sizes: `sm` 32 px / `text-xs`, `md` 40 px / `text-sm`, `icon` 32 × 32. Hover changes colour only (never scale); the primary button's destructive look when mirroring is `border-destructive/40 text-destructive`.
- **Inputs** → `src/components/motion/input.tsx` (`input`, 44 px pill, 1 px border, focus ring `ring-ring/40`), `select.tsx` (unfolds from its trigger with a gliding highlight), `switch.tsx` (`switch`, 48 × 28 with a 20 px thumb), `checkbox.tsx`.
- **Cards** → `card` (settings section, 24 px padding) and `card-compact` (device card, 16 px padding, `border-destructive/40` while mirroring).
- **Badges** → `badge` plus the status tints `badge-brand`, `badge-success`, `badge-warning`, `badge-destructive` (15 % tint, coloured text, 12 px / 500).
- **Overlays** → `dialog-panel` (`morphing-modal.tsx`, grows from its trigger via `sourceRef`), `menu-panel` (`dropdown-menu.tsx`), the file manager (same grow/fold motion), `tooltip`, `toast` (top-centre island, 22 rem, 1 px ring).
- **Navigation** → `animated-sidebar.tsx`: `sidebar-item-active` glides between items as a shared-layout pill; collapsed it becomes `sidebar-item-active-collapsed` (14 px radius, icon only).
- **Micro-interactions** → `text-morph.tsx`, `mute-toggle.tsx`, `status-icon.tsx`, `refresh-button.tsx`, `download-button.tsx`, `delete-button.tsx`, `copy-button.tsx` — the approved set; confetti, bursts and likes are out of character.

## Do's and Don'ts

- **Do** take colours, radii and durations from the tokens above (`bg-card`, `text-muted-foreground`, `rounded-2xl`) and keep both theme groups in sync when a token changes.
- **Do** keep panels opaque while they travel and let their content ride along; keep the trigger's hit area in place during a transition so a double click lands.
- **Do** return keyboard focus to the control that opened an overlay, and give every control one `focus-visible` ring (`ring-2 ring-ring/50`).
- **Don't** write hex/rgb values, inline styles (except CSS-variable objects), component CSS or BEM classes in `src/pages` or `src/components`; don't mix in a second component library or hand-rolled controls.
- **Don't** use pure black for dark surfaces, gradients, glass or glow effects; don't animate on hover (no lift, no scale), don't add decorative loops, and don't play a sound on every press.
- **Don't** use native `title=` tooltips, cross-fade text that should morph, or let a transition start from a blank/empty state.
- **Don't** edit vendored beUI files without re-applying the patch table in `docs/development.md` after the next `shadcn add --overwrite`.
