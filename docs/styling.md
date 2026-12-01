# Styling

Visual source of truth: the [Associação Hunter — App](https://claude.ai/artifact/Kvr1UQJ2FSK5Vez5ENMXKC) prototype (board "Sistema visual" for tokens).

## Tokens and Tailwind

- **Tailwind utilities by default.** Design tokens live in `frontend/app/theme.css` (`@theme`).
- **Custom palette and breakpoints only.** Tailwind's default colors and breakpoints are disabled; use project tokens (`bg-ink`, `text-accent`, `border-line`, etc.). Other default scales (spacing, text, shadow) remain available, though project tokens take precedence.
- **Single breakpoint:** `desktop:` (≥ 1024 px). Style mobile first.
- **Conditional classes:** use `clsx`. Prettier sorts classes inside `clsx(...)` via `tailwindFunctions`.

## Typography, inputs, and focus

- **Mobile inputs use `text-base` (16 px):** prevents iOS Safari from auto-zooming on focus.
- **Gray focus ring:** 2 px `ink-subtle` (global `:focus-visible`), or `on-ink-muted` on dark `ink` surfaces. Red (`accent`) is reserved exclusively for errors (intentional override of the prototype's red focus).
- **Line height:** body text inherits `1.5`, whereas the prototype renders `normal`. Set an explicit `leading-*` where heights must match the prototype (e.g., filter chips at 25/26 px to align with their skeletons).

## CSS Modules and custom utilities

- **CSS Modules for animations only:** use for multi-step `@keyframes`, staggered delays, and `prefers-reduced-motion` (e.g., `frontend/components/LoadingIndicator.module.css`). Keep layout, colors, and typography in Tailwind, and read colors via `var(--color-*)` rather than hex values.
- **Unlayered specificity:** CSS Module rules beat Tailwind utilities on the same element, so keep sizes and radii in Tailwind.
- **Breakpoint-dependent animation delays:** pass via Tailwind arbitrary properties (`[--delay:0.3s] desktop:[--delay:0s]`) and read `var(--delay)` in the module (e.g., `frontend/components/results/ResultsSkeleton.tsx`).
- **Dot patterns (`@utility` in `theme.css`):** `halftone` (portrait placeholder), `skeleton` (loading blocks), and `dotted-scrollbar` (sheet middle column). `dotted-scrollbar` styles `::-webkit-scrollbar` and applies `scrollbar-color` only when WebKit scrollbar pseudo-elements are unsupported (Chrome 121+ ignores `::-webkit-scrollbar` if `scrollbar-color` is set).

## Component patterns

- **Buttons:** use `buttonClassName({ variant, size })` from `frontend/components/Button.tsx`. Color utilities (`border-*`, `text-*`) belong on each variant rather than the base class so utilities on the same property never race. Use `ButtonLink` for links styled as buttons (never `<button>` inside `<a>`).
- **Shared primitives:** reuse `SectionHeading`, `Tag`, and `IconTile` from `frontend/components/` before creating new styles.
- **`<meter>` bars (`frontend/components/sheet/NenStatus.tsx`):** combine `appearance-none` with `[&::-webkit-meter-bar]`, `[&::-webkit-meter-optimum-value]`, `[&::-moz-meter-bar]`, and `bg-none` (clears Chrome's default gradient).
- **`Disclosure` (`frontend/components/Disclosure.tsx`):** `<details>` animated with `details-content:` and `transition-discrete`. Animating to `auto` relies on `interpolate-size: allow-keywords` set on `:root` in `globals.css` (Safari supports `::details-content` without `interpolate-size`, so it opens cleanly without animation). Callers style `<summary>` and its arrow (`group-open:rotate-180`).
- **Stretched link (full-card click target):** give the card `relative isolate`, the primary link `after:absolute after:inset-0`, interactive controls inside it `relative z-10`, and background decoration `-z-10`. Keep elements between the card and the link unpositioned so the pseudo-element spans the entire card.
