# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

Package manager is **pnpm** (see `pnpm-lock.yaml` / `pnpm-workspace.yaml`).

```bash
pnpm dev         # Vite dev server
pnpm build       # tsc -b (typecheck project refs) then vite build
pnpm typecheck   # tsc --noEmit (faster check without emitting)
pnpm lint        # eslint .
pnpm format      # prettier --write on all ts/tsx
```

There is **no test runner** configured — do not assume `pnpm test` exists. Verify changes with `pnpm typecheck` and by running the app.

Add shadcn/ui components with `npx shadcn@latest add <name>` (lands in `src/components/ui`). Config in `components.json`; style is `radix-nova`, base color `neutral`, icon library `lucide`.

The `@/*` import alias maps to `src/*` (defined in both `vite.config.ts` and `tsconfig.app.json` — keep them in sync).

## Architecture

This is a single-page themeable calculator (Vite + React 19 + TypeScript + Tailwind v4). The design intent — separating logic, presentation, and design so that "add a theme" is a CSS-only change — is documented at length in `docs/building-a-themeable-calculator.md`. Read it before touching the theming system.

Three cleanly separated layers:

1. **Logic** — `src/lib/calculator.ts`. A pure `calculatorReducer` (no React) driving a `CalculatorState` machine (`display`, `accumulator`, `operator`, `overwrite`). All arithmetic, formatting (`formatNumber`), and edge cases (Error state, MAX_DIGITS, percent semantics, operator chaining) live here. Test-friendly because it's pure.
2. **Presentation** — `src/components/calculator.tsx`. Declarative `KEYS` array describes the keypad; `CalcButton` renders each. Components only reference CSS custom properties (`var(--calc-*)`) — never hardcoded colors. Also owns physical-keyboard support.
3. **Design (theming)** — `src/styles/` (see below). All visual variation is CSS custom properties. Components stay identical across themes.

### CSS file layout

`src/index.css` is a thin entry point that only `@import`s modules (Tailwind v4 inlines these at build time). Cascade order matters and is fixed by the import order:

- `src/styles/theme.css` — `@custom-variant dark` + the `@theme inline` token→utility mappings.
- `src/styles/base.css` — shadcn design-system tokens (`:root` / `.dark`) + the `@layer base` globals.
- `src/styles/calculator/skins/*.css` — **one file per skin**, each owning that skin's light + dark `--calc-*` tokens. `classic.css` also defines the `:root` defaults every other skin inherits, so it is imported first.
- `src/styles/calculator/structure.css` — the `@layer components` geometry contract.

### Two independent theming axes

These are orthogonal and must not be conflated:

- **Appearance (light/dark/system)** — managed by `ThemeProvider` (`src/components/theme-provider.tsx`), which toggles a `.light`/`.dark` class on `<html>` and persists to `localStorage["theme"]`. Also wires system-preference media query, cross-tab `storage` sync, and a `d`-key shortcut to toggle. Standard shadcn design tokens (`--background`, `--primary`, …) key off this.
- **Skin (calculator theme)** — `classic`, `neo-brutalist`, `pastel`, `terminal`, `sand`, `amber`, `soft`. Managed in `App.tsx`, persisted to `localStorage["calc-skin"]`, applied as a `data-calc-theme` attribute on the page wrapper. Registry of skins + preview swatches lives in `src/lib/skins.ts`.

`classic` is special: it sets **no** `data-calc-theme` (attribute is `undefined`), so it inherits the `:root` / `.dark` calculator tokens and follows the light/dark appearance. Because its tokens live on `:root`, `classic.css` also carries the base `--calc-*` defaults (fonts, text-shadows) that every other skin inherits — keep those neutral. Every **other** skin overrides all `--calc-*` tokens locally via `[data-calc-theme="..."]`, making it independent of the appearance setting — except each also has a `.dark [data-calc-theme="..."]` block for its dark variant.

### The token contract

The skin files define a fixed set of `--calc-*` custom properties covering two categories:

- **Color** — per key type: `num`, `fn` (function), `op` (operator), `eq` (equals), plus `display`, `body`, `border`, `page`, `ring`, and operator-active state.
- **Structure/geometry** — `--calc-*-radius`, `--calc-*-border-width`, `--calc-*-shadow` (with `-hover`/`-active` variants), key translate-Y offsets, fonts, text-shadows. Operator/equals keys can opt into their own shadows (e.g. terminal glow) via `--calc-key-shadow-op`/`-eq`, falling back to the shared key shadow.

The `@layer components` block in `structure.css` (`.calc-page`, `.calc-shell`, `.calc-display`, `.calc-key`) is generic structural CSS that reads only these tokens — so all skins flow through identical geometry code.

**To add a skin:** (1) add an entry to `SKINS` in `src/lib/skins.ts` (id in the `Skin` union + preview palette); (2) create `src/styles/calculator/skins/<id>.css` with a `[data-calc-theme="<id>"]` block (and optionally a `.dark [data-calc-theme="<id>"]` block) defining the token set; (3) `@import` it in `src/index.css`. No component changes needed.

### Gotcha

In `CalcButton`, pick **one** complete color-class set rather than layering an override — two competing `bg-[var(...)]` classes don't merge reliably through `tailwind-merge`. See the `isArmed` logic.
