# Design system

How the UI is built and which rules keep it consistent. Current facts only; the
decision trail is in `docs/plans/beui-incremental-migration.md`. The palette, type scale,
radii, spacing, motion and component tokens are mirrored in `DESIGN.md` (repo root) in
the [design.md](https://github.com/google-labs-code/design.md) format for coding agents;
change both together, and treat `src/styles/index.css` / `src/lib/ease.ts` as the runtime truth.

## Principles

1. **beUI only.** Controls come from the beUI registry (`src/components/motion/`). Native `<button>` / `<input>` / `<select>` are not used for visible controls.
2. **Tokens, not literals.** Colours, radii, motion durations are CSS variables in `src/styles/index.css`; TSX uses semantic Tailwind classes (`bg-card`, `text-muted-foreground`, `border-border`). No hex, no BEM, no inline style (except CSS-variable objects).
3. **One surface per page.** Page `p-8`, one `rounded-2xl border bg-card p-6` card per section; no cards inside cards.
4. **Motion is feedback.** Hover / press / state change animate; nothing loops for decoration. `prefers-reduced-motion` is honoured globally except for loading indicators (WCAG-exempt) and the theme reveal (user-initiated one-shot).
5. **Sounds are opt-in.** Default off; title-bar toggle; feedback sounds only.

## Tokens (`src/styles/index.css`)

| Token | Light (`:root`) | Dark (`.dark`, default) | Used by |
|---|---|---|---|
| `--background` | `#ffffff` | `#181825` | page / sidebar base |
| `--card` / `--popover` | `#ffffff` | `#1e1e2e` | cards, dialogs, menus |
| `--muted` / `--accent` / `--secondary` | `oklch(0.97 0 0)` | `#2a2a3e` | hover fills, secondary buttons, switches off |
| `--border` / `--input` | `oklch(0.922 0 0)` | `#313244` | 1 px borders |
| `--foreground` | `oklch(0.145 0 0)` | `#ffffff` | primary text |
| `--muted-foreground` | `oklch(0.556 0 0)` | `#a6adc8` | secondary text, icons |
| `--primary` / `--ring` | `#6366f1` | `#6366f1` | brand indigo |
| `--success` / `--warning` / `--destructive` | `#16a34a` / `#d97706` / `oklch(0.577 0.245 27)` | `#4ade80` / `#fbbf24` / `#f87171` | status text and tints |
| `--danger-solid` | `oklch(0.577 0.245 27)` | `oklch(0.55 0.2 26)` | filled destructive buttons (white text ≥ 4.5:1) |
| `--dur-fast / base / slow` | `120 / 200 / 300 ms` | same | hover, card, overlay |
| `--ease-out / in-out / drawer` | beUI curves | same | beUI components, custom motion |

Radii: controls `rounded-full`, cards `rounded-2xl`, popovers `rounded-xl`.
Type scale: page title `text-2xl font-semibold`, section `text-base font-medium`,
body `text-sm`, helper `text-xs text-muted-foreground`.

## Component inventory

| Concern | Component | Used in |
|---|---|---|
| Buttons | `Button` (`variant primary|secondary|ghost|outline`, `size sm|md|lg|icon`), `StatefulButton`, `RefreshButton`, `DownloadButton`, `DeleteButton`, `CopyButton` | every page, device card, update dialog, file manager |
| Inputs | `Input`, `Select` (compound: `Select/Trigger/Value/Content/Item`), `Switch`, `Checkbox` | settings pages |
| Feedback | `Loader` (CSS spin), `StatusIcon`, `Tooltip` (`<Tooltip content side>`), `AnimatedToastStack` via `ToastHost` | everywhere |
| Overlays | `MorphingModal` (`viewId` / `onClose`, `placement="center"`, `sourceRef` = the trigger it grows out of), `DropdownMenu` | close confirm (from the title-bar close button), update (from the check button), file-manager confirm / new folder, clear-logs confirm, language menu |
| Navigation | `AnimatedSidebar*` (`collapsible="icon"`, collapsed state in `App`), `ThemeToggle` | title bar + sidebar |
| Micro-interactions | `MuteToggle`, `TextMorph` | device card audio, save buttons |
| Project-owned | `ToastHost`, `UiSoundsGate` + `src/lib/ui-sounds`, `ThemeProvider` (`src/lib/theme.tsx`) | `main.tsx` / `App.tsx` |

## Patterns

- **Page skeleton**: `<div className="flex flex-col gap-8 p-8">` → header (`flex items-center justify-between`, `h1 text-2xl font-semibold`, actions right) → sections.
- **Settings row**: `<label className="flex items-center justify-between gap-6">` with title + `text-xs text-muted-foreground` description on the left, `Switch` on the right; `Select` panels are absolutely positioned, so only one is open per page (`openSelect` state).
- **Device card**: `rounded-2xl border bg-card p-4`, status badge colours — mirroring `bg-destructive/15 text-destructive`, connected `bg-success/15 text-success`, connecting/unauthorized `bg-warning/15 text-warning`, offline `bg-muted text-muted-foreground`; icon buttons `Button outline icon` + `Tooltip`. Controls join or leave the action row with a 150 ms scale/fade while the others glide to make room (`AnimatePresence popLayout` + `layout`); the status label morphs with `TextMorph`; a removed card shrinks out and the cards below glide up.
- **File manager**: opens from the card's folder button — the panel and everything in it grow out of the button together on the shared-surface spring (`SPRING_MORPH`; nothing fades in late, so the box is never blank) and fold back into it on the same spring; while the panel is opening the list area holds still (a listing that lands mid-morph fades in, the first-load spinner only appears once the panel is at rest and still waiting); directory listings slide 16 px by depth (a deeper folder arrives from the right, ancestors from the left) and the old listing stays until the new one has loaded. Reduced motion (or a missing trigger) fades the panel in place instead.
- **Segmented tabs (Display)**: the pill glides; the panel fades in from the side of the newly selected tab (8 px, 180 ms).
- **Dialog** (beUI idiom): header `mb-4 flex items-center justify-between` with `h2 text-base font-medium` and a 28 px round close button; body `text-sm text-muted-foreground`; footer `mt-5 flex gap-2` with `flex-1 h-10` pill buttons (single button: `ml-auto min-w-32 flex-none`); destructive action `bg-danger-solid text-white`. Callers pass `sourceRef` (the trigger button) so the dialog, content included, grows out of it on the shared-surface spring (`SPRING_MORPH`) and folds back into it; reduced motion fades only.
- **Toasts**: top-center island, one per message, 2 s auto-dismiss, swipe/close, `aria-live`.
- **Sidebar**: expanded 12 rem / collapsed 4 rem; active item is a gliding `bg-primary/15 text-primary` pill (shared layout), hover is a gliding `bg-muted/70` pill, collapsed rail uses `rounded-xl` squares; `Ctrl/Cmd+B` toggles.
- **Page switch**: pages stay mounted (`hidden` toggles). The shown page fades in from the sidebar side (`x -8 → 0`, 180 ms, `EASE_OUT`); the hidden page leaves at once. Reduced motion keeps a 150 ms fade.
- **Title bar**: 40 px drag region (`[-webkit-app-region:drag]`, controls `no-drag`): logo button (hover cross-fades to the sidebar toggle icon), app name; right: sounds toggle, theme toggle, language menu, window buttons — all 32 px, all with `Tooltip`.
- **No native `title=`** anywhere for hover hints.

## Overlay animation constraint

`MorphingModal` and `DropdownMenu` wrap their content in `AnimatePresence initial={false}`. Under that context a motion `repeat: Infinity` animation mounts at its final keyframe and never loops, while CSS keyframes keep running. Rule: spinners and other persistent motion inside overlays are CSS (`animate-spin`); finite transitions, `whileTap` and `useAnimationFrame`-driven parts are unaffected.

## Theme behaviour

- Dark is the product default; the choice persists under `localStorage.theme` and is applied before first paint by `index.html`.
- The toggle is beUI's circle reveal from the button (`variant="circle" start="top-right"`; patched to use the real click point).
- Dark surfaces reuse the original Catppuccin-style palette so the indigo brand, surfaces and borders stay in one family. The installer for beUI theme overwrites `--success`/`--warning` with oklch values — restore after each install.

## Sound policy

- Feedback only: toast by type (notify / success / error / warning), refresh complete, mute toggle, download complete, copy, delete, save. No per-press clicks.
- Root `UiSoundsGate` → `SoundProvider enabled` fed by `localStorage("ui-sounds")` (default off). Components receive `sound={useSoundSettings().enabled}`.
- beUI's toast stack has no `warning` status; `ToastHost` carries the original type on the bus so warnings still chime correctly.

## Accessibility baseline

- Navigation items are `<button aria-current="page">`; dialogs get `role="dialog" aria-modal` and a focus trap from `MorphingModal`; tooltips replace every native `title`.
- `inert` is applied by beUI while a view is exiting (React 19 writes boolean `inert` correctly).
- `prefers-reduced-motion` disables decorative transitions; `.animate-spin` and the user-initiated theme reveal are the only exemptions.
