# Calctail

A themeable calculator built with **React 19 + TypeScript + Vite + Tailwind v4**. The
same markup renders seven distinct skins, each with a light and dark variant — all
driven by CSS custom properties, with zero component changes between themes.

The engineering behind it (separating logic, presentation, and design into three
layers) is written up in [docs/building-a-themeable-calculator.md](docs/building-a-themeable-calculator.md).

## Themes

Two independent axes combine: the **skin** (chosen in Preferences) and the **appearance**
(Light / Dark / System). Every skin below is shown in both.

| Skin | Light | Dark |
| --- | --- | --- |
| **Classic** | <img src="docs/screenshots/classic-light.png" width="260" alt="Classic light"> | <img src="docs/screenshots/classic-dark.png" width="260" alt="Classic dark"> |
| **Neo Brutalist** | <img src="docs/screenshots/neo-brutalist-light.png" width="260" alt="Neo Brutalist light"> | <img src="docs/screenshots/neo-brutalist-dark.png" width="260" alt="Neo Brutalist dark"> |
| **Pastel** | <img src="docs/screenshots/pastel-light.png" width="260" alt="Pastel light"> | <img src="docs/screenshots/pastel-dark.png" width="260" alt="Pastel dark"> |
| **Terminal** | <img src="docs/screenshots/terminal-light.png" width="260" alt="Terminal light"> | <img src="docs/screenshots/terminal-dark.png" width="260" alt="Terminal dark"> |
| **Sand** | <img src="docs/screenshots/sand-light.png" width="260" alt="Sand light"> | <img src="docs/screenshots/sand-dark.png" width="260" alt="Sand dark"> |
| **Amber** | <img src="docs/screenshots/amber-light.png" width="260" alt="Amber light"> | <img src="docs/screenshots/amber-dark.png" width="260" alt="Amber dark"> |
| **Soft** | <img src="docs/screenshots/soft-light.png" width="260" alt="Soft light"> | <img src="docs/screenshots/soft-dark.png" width="260" alt="Soft dark"> |

> Classic follows the app's light/dark setting; each of the other skins defines its own dark variant independently.

## Features

- Seven skins × light/dark, switchable at runtime from the Preferences dialog.
- Full keyboard support (digits, operators, `Enter`/`=`, `Backspace`, `Esc`, `%`).
- Chained operations, percent, sign toggle, thousands grouping, and float-noise rounding.
- Skin and appearance persist to `localStorage` and sync across tabs.

## Getting started

```bash
pnpm install
pnpm dev        # start the dev server
pnpm build      # typecheck + production build
pnpm lint       # eslint
```

## Adding a theme

1. Register the skin in `src/lib/skins.ts` (add its id to the `Skin` union and a preview palette).
2. Create `src/styles/calculator/skins/<id>.css` defining the `--calc-*` tokens (and a `.dark` variant).
3. `@import` that file in `src/index.css`.

No component code changes — the calculator reads only tokens. See the theming section of
[CLAUDE.md](CLAUDE.md) for the full token contract.
