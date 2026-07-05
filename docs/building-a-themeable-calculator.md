# Building a Multi-Theme Calculator in React: A Design-System Deep Dive

*Notes from a senior React developer on stack choices, a clean calculator
architecture, and — the real meat — turning "add a theme" from a refactor into
a 40-line CSS block.*

---

When people hear "build a calculator," they think it's a weekend toy: a grid of
buttons, a `useState`, done. And the arithmetic *is* the easy part. The
interesting engineering shows up the moment someone says **"now make it look
like this other design"** — and then says it five more times, and then asks for
light *and* dark versions of each.

That second requirement is where most projects rot. The first theme gets
hardcoded into JSX (`className="bg-yellow-400"`), the second theme adds a pile
of ternaries, and by the third you're maintaining a `switch (theme)` in every
component. This article is about not doing that. We'll build a calculator whose
**logic, presentation, and design are three cleanly separated layers**, and
whose theming is powered by a small **design token system** rather than
component-level conditionals.

By the end we have **six themes** — Classic (neo-brutalist), Pastel, Terminal
(phosphor CRT), Sand, Amber, and Soft (neumorphic) — each with light *and* dark
variants, selectable from a Preferences dialog. Adding a seventh would be a CSS
block and one array entry. No component changes.

Here's the Pastel and Terminal themes, for a taste of the range a single
component tree can produce:

> Classic: cream neo-brutalist with hard offset shadows and a slashed italic
> zero. Terminal: a black CRT with phosphor-green glow and a monospace readout.
> Same DOM, same React, ~40 lines of CSS variables apart.

---

## 1. Choosing the tech stack

Every dependency is a liability you carry forever, so I treat stack selection as
a series of "what does this buy me, and what's the exit cost?" questions. Here's
what I landed on and why.

### React 19 + TypeScript

Not controversial, but worth stating the *why*: a calculator is a small,
finite **state machine**, and React's `useReducer` models state machines well.
TypeScript pays for itself the instant you have a discriminated union of actions
(`{ type: "digit"; value: string } | { type: "operator"; value: Operator }`) —
the compiler forces every branch of the reducer to be handled and makes invalid
states unrepresentable.

### Vite

Build tooling should be invisible. Vite gives near-instant HMR, a sane default
config, and first-class plugins for React and Tailwind. For a project this size
the entire `vite.config.ts` is ~12 lines, most of which is the `@` path alias.

```ts
// vite.config.ts
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
})
```

### Tailwind CSS v4 — and why it's the linchpin

This is the most consequential choice for a *theming* project, so let me be
explicit about it. Tailwind v4 moved its configuration into CSS itself
(`@theme`, `@layer`, native CSS variables) and leans hard on the modern CSS
platform — custom properties, `color-mix()`, nesting, `@custom-variant`.

The reason that matters: **a design token system is just a disciplined set of
CSS custom properties**, and Tailwind v4 is built around CSS custom properties.
The two fit together like a hand in a glove. I can define `--calc-op-bg` once,
reference it as `bg-[var(--calc-op-bg)]` in a component, and override it per
theme in plain CSS — no JS, no context, no re-render. The cascade does the work.

If you're doing heavy runtime theming, v4 is a genuine reason to choose Tailwind
over a CSS-in-JS library: themes become **data the browser resolves**, not
JavaScript the bundle ships.

### shadcn + Radix UI (the unified `radix-ui` package)

I don't want to hand-roll an accessible modal — focus trapping, scroll locking,
`aria-*` wiring, escape handling, and portal management are easy to get
subtly wrong. Radix primitives handle all of that. shadcn gives me
copy-in-the-repo components (a `Button` with `class-variance-authority`
variants) that I *own* and can restyle, rather than a black-box component
library I fight against.

For the Preferences dialog I used `Dialog` from the unified `radix-ui` package —
it portals to `document.body` by default, which turns out to have an important
consequence we'll come back to.

### The styling utilities: `clsx` + `tailwind-merge` + `cva`

```ts
// src/lib/utils.ts
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
```

`cn()` is the workhorse: `clsx` for conditional class composition,
`tailwind-merge` to dedupe conflicting utilities so the last one wins. **This
utility also bit us once** — more on that in the gotchas section, because it's a
genuinely useful lesson about arbitrary-value classes.

### Supporting cast

- **lucide-react** — icons for the Preferences UI (gear, sun/moon/monitor, check, close).
- **@fontsource-variable/inter** — self-hosted variable font; no FOUT, no third-party request.
- **tw-animate-css** — the `data-[state=open]:animate-in` enter/exit animations for the dialog.
- **ESLint 10 + Prettier + prettier-plugin-tailwindcss** — the last one auto-sorts Tailwind classes so diffs stay clean and class order is deterministic.

### What I deliberately did *not* add

No state-management library (the reducer is local), no CSS-in-JS (Tailwind +
tokens cover it), no component library beyond Radix primitives, no animation
library (CSS transitions are enough). The best dependency is the one you didn't
add.

---

## 2. Architecture: three layers, strictly separated

The whole design hinges on one principle: **separate what the calculator
*does*, how it's *structured*, and how it *looks*.**

```
┌─────────────────────────────────────────────────────────────┐
│  Logic layer        src/lib/calculator.ts                    │
│    Pure reducer. No React, no DOM, no styling. Just math.    │
├─────────────────────────────────────────────────────────────┤
│  Presentation layer src/components/calculator.tsx            │
│    React component. Renders keys, handles input & a11y.      │
│    Reads design tokens; knows nothing about specific colors. │
├─────────────────────────────────────────────────────────────┤
│  Design layer       src/index.css  +  src/lib/skins.ts       │
│    CSS custom properties (the token contract) + theme blocks.│
│    All six themes live here. Components never change.        │
└─────────────────────────────────────────────────────────────┘
```

Each layer can be tested and changed in isolation. You can unit-test the reducer
with zero DOM. You can add a theme without opening a `.tsx` file. You can
restyle a button without touching arithmetic. That separation is the entire
point.

---

## 3. The logic layer: a pure reducer

The calculator engine is a pure function: `(state, action) => state`. No React.
This is the part you'd want 100% test coverage on, and because it's pure, that's
trivial.

```ts
// src/lib/calculator.ts
export type Operator = "add" | "subtract" | "multiply" | "divide"

export type CalculatorState = {
  display: string             // what the user sees
  accumulator: number | null  // the stored left-hand operand
  operator: Operator | null   // the pending operation
  overwrite: boolean          // next digit starts fresh (after = or operator)
}

export type CalculatorAction =
  | { type: "digit"; value: string }
  | { type: "decimal" }
  | { type: "operator"; value: Operator }
  | { type: "equals" }
  | { type: "clear" }
  | { type: "negate" }
  | { type: "percent" }
  | { type: "backspace" }
```

The discriminated union is the design document. The reducer must handle each
case, and a few subtleties separate a toy from a real calculator:

**Operator chaining.** Pressing `2 + 3 ×` should compute `5` *before* applying
`×`, so the running total is always visible — just like a physical calculator.

```ts
case "operator": {
  const current = parseDisplay(state.display)
  // Fold the pending op first when chaining (e.g. 2 + 3 then ×).
  if (state.operator !== null && !state.overwrite) {
    const result = applyPending(state, current)
    return { display: formatNumber(result), accumulator: result,
             operator: action.value, overwrite: true }
  }
  return { ...state, accumulator: current, operator: action.value, overwrite: true }
}
```

**Float-noise and formatting.** `0.1 + 0.2` must not show `0.30000000000000004`.
We round to a sensible precision and group thousands:

```ts
export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return "Error"          // divide-by-zero
  const rounded = Number(value.toPrecision(MAX_DIGITS)) // kill binary-float noise
  const [intPart, decimalPart] = String(rounded).split(".")
  const sign = intPart.startsWith("-") ? "-" : ""
  const digits = sign ? intPart.slice(1) : intPart
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
  return decimalPart ? `${sign}${grouped}.${decimalPart}` : `${sign}${grouped}`
}
```

The `overwrite` flag is the unsung hero — it's how the machine knows whether the
next digit should *append* to the display or *replace* it (which is true right
after pressing an operator or equals). Getting that one boolean right is most of
what makes a calculator feel correct.

---

## 4. The presentation layer: data-driven keys

The component renders a **data array**, not 19 hand-written buttons. This keeps
layout declarative and makes the keypad trivially editable.

```tsx
// src/components/calculator.tsx (excerpt)
const KEYS: KeyConfig[] = [
  { label: "AC", name: "All clear", variant: "function", action: { type: "clear" } },
  { label: "±",  name: "Toggle sign", variant: "function", action: { type: "negate" } },
  { label: "%",  name: "Percent", variant: "function", action: { type: "percent" } },
  { label: "÷",  name: "Divide", variant: "operator", operator: "divide",
    action: { type: "operator", value: "divide" } },
  // …digits, then…
  { label: "0", name: "Zero", variant: "number",
    action: { type: "digit", value: "0" }, wide: true },
  // …
]
```

Each key declares its **variant** (`number | function | operator | equals`),
not its colors. The variant maps to design tokens, which is what lets one button
component look completely different across six themes.

Three things in this layer are worth calling out because they're where
"works" becomes "polished":

**Keyboard support.** A calculator that ignores the keyboard is broken. A single
`keydown` listener mirrors every on-screen key (`0-9`, `+ - * /`, `Enter`/`=`,
`Backspace`, `Escape`, `%`).

**Accessibility.** The display is an `aria-live="polite"` region so screen
readers announce results; each key has an `aria-label` (the symbol `÷` reads as
"Divide"); the armed operator carries `aria-pressed`.

**The armed-operator highlight — and a real `tailwind-merge` gotcha.** When you
press `×`, that operator should highlight to show it's "armed." My first instinct
was to *layer* an override class on top of the base variant class:

```tsx
// ❌ This does NOT work reliably
cn(VARIANT_CLASSES.operator,              // bg-[var(--calc-op-bg)]
   armed && "bg-[var(--calc-op-active-bg)]") // hoping this wins
```

`tailwind-merge` can't always tell that two *arbitrary-value* classes
(`bg-[var(--a)]` and `bg-[var(--b)]`) target the same property, so it sometimes
keeps both and lets CSS source-order decide — non-deterministically. The fix is
to **select one complete class set, never layer**:

```tsx
// ✅ Pick one full set; no merge ambiguity
const isArmed = active && config.variant === "operator"
const colorClass = isArmed
  ? "bg-[var(--calc-op-active-bg)] text-[var(--calc-op-active-fg)] …"
  : VARIANT_CLASSES[config.variant]
```

The lesson generalizes: **don't rely on `tailwind-merge` to resolve conflicts
between arbitrary `[var(...)]` classes** — make the conflict impossible instead.

---

## 5. What *is* a design system?

Now the heart of the article. The term "design system" gets thrown around to
mean everything from "our Figma file" to "our component library." Let me give a
working engineering definition:

> A **design system** is a shared, named vocabulary of design decisions —
> encoded so that both designers and code reference the same source of truth —
> together with the components and rules that consume that vocabulary.

The keyword is **named decisions**. Instead of the number `#f4d94e` appearing in
14 places, you have a *name* — `--calc-op-bg` ("operator background") — and the
value lives in exactly one place. Names give you:

1. **Single source of truth.** Change the value once; everything updates.
2. **Semantic meaning.** `--calc-op-bg` says *what the color is for*, not what it
   is. A teammate (or a theme author) knows where it applies without reading
   every component.
3. **Themeability.** If components reference *names*, you can swap the *values*
   behind those names and the UI re-skins itself. **This is what makes theming a
   data problem instead of a code problem.**

### Tokens: primitive vs. semantic

Mature design systems distinguish two layers of tokens:

- **Primitive (or "global") tokens** — raw values: `--green-500: #22c55e`,
  `--space-4: 1rem`. They name *values*.
- **Semantic (or "alias") tokens** — role-based: `--color-accent: var(--green-500)`,
  `--calc-eq-bg: …`. They name *intent*, and point at primitives.

Components should consume **semantic** tokens only. That indirection is what lets
the Pastel theme say "accent = magenta" and the Amber theme say "accent = gold"
while the button code never changes — it just asks for `--calc-op-bg`.

This is exactly the structure shadcn establishes in this repo's base layer:

```css
/* src/index.css — shadcn's semantic tokens (abridged) */
@theme inline {
  --color-primary: var(--primary);
  --color-background: var(--background);
  /* …semantic names pointing at raw values… */
}
:root { --primary: oklch(0.205 0 0); --background: oklch(1 0 0); /* … */ }
.dark { --primary: oklch(0.922 0 0); --background: oklch(0.145 0 0); /* … */ }
```

shadcn already gives you a small design system for the *app chrome*
(`background`, `foreground`, `primary`, `muted`, `border`…) that flips between
light and dark via the `.dark` class. We used those tokens for the Preferences
dialog. But the *calculator* needed its own, richer vocabulary — so we built one.

---

## 6. The design system in this application

The calculator's design system is a contract of **`--calc-*` custom
properties**. Every visual property a theme might want to change is a token.
Crucially, this contract covers not just **color** but **geometry, typography,
and effects** — because our themes differ structurally, not just chromatically
(hard offset shadows vs. pill shapes vs. neumorphic dual-shadows).

### The token contract

```css
:root {
  /* ---- Color ---- */
  --calc-page: …;            /* page backdrop (can be a gradient!) */
  --calc-body: …;            /* calculator shell */
  --calc-border: …;          /* shared border color */
  --calc-shadow: …;          /* shared shadow color */
  --calc-ring: …;            /* focus ring */
  --calc-display-bg: …;  --calc-display-fg: …;
  --calc-num-bg: …;  --calc-num-fg: …;  --calc-num-hover: …;
  --calc-fn-bg: …;   --calc-fn-fg: …;   --calc-fn-hover: …;
  --calc-op-bg: …;   --calc-op-fg: …;   --calc-op-hover: …;
  --calc-op-active-bg: …;  --calc-op-active-fg: …;   /* armed state */
  --calc-eq-bg: …;   --calc-eq-fg: …;   --calc-eq-hover: …;

  /* ---- Geometry ---- */
  --calc-body-radius: …;     --calc-body-border-width: …;     --calc-body-shadow: …;
  --calc-display-radius: …;  --calc-display-border-width: …;  --calc-display-shadow: …;
  --calc-display-style: …;   /* normal | italic */
  --calc-key-radius: …;      --calc-key-border-width: …;
  --calc-key-shadow: …;  --calc-key-shadow-hover: …;  --calc-key-shadow-active: …;
  --calc-key-hover-y: …;     --calc-key-active-y: …;          /* press translate */

  /* ---- Typography / effects ---- */
  --calc-display-font: var(--font-heading);
  --calc-display-text-shadow: none;        /* the Terminal glow lives here */
  --calc-key-font: inherit;
  --calc-key-text-shadow: none;
}
```

Components consume these in two ways. Colors come through Tailwind arbitrary
values; structure comes through a handful of CSS classes in `@layer components`
so that pseudo-states (`:hover`, `:active`, `:focus-visible`) can be expressed:

```css
@layer components {
  .calc-page  { background: var(--calc-page); }   /* `background`, so gradients work */
  .calc-shell {
    background-color: var(--calc-body);
    border: var(--calc-body-border-width) solid var(--calc-border);
    border-radius: var(--calc-body-radius);
    box-shadow: var(--calc-body-shadow);
  }
  .calc-key {
    border: var(--calc-key-border-width) solid var(--calc-border);
    border-radius: var(--calc-key-radius);
    box-shadow: var(--calc-key-shadow);
    font-family: var(--calc-key-font, inherit);
    text-shadow: var(--calc-key-text-shadow, none);
    transition: transform 80ms ease, box-shadow 140ms ease,
                background-color 140ms ease, color 140ms ease;

    &:hover  { transform: translateY(var(--calc-key-hover-y));  box-shadow: var(--calc-key-shadow-hover); }
    &:active { transform: translateY(var(--calc-key-active-y)); box-shadow: var(--calc-key-shadow-active); }
    &:focus-visible { outline: 3px solid var(--calc-ring); outline-offset: 2px; }
  }
}
```

### Two independent theming axes

This is the part I'm most happy with. The app has **two orthogonal axes** of
appearance, and they compose without combinatorial explosion:

| Axis | Mechanism | Controls |
|------|-----------|----------|
| **Skin** | `data-calc-theme="pastel"` on a wrapper | which palette/geometry |
| **Appearance** | `.dark` on `<html>` | light vs. dark within a skin |

A *skin* is a `[data-calc-theme="…"]` block that overrides the whole contract. A
skin's *dark variant* is a more-specific `.dark [data-calc-theme="…"]` block that
overrides only what changes:

```css
/* Pastel — light (the default for this skin) */
[data-calc-theme="pastel"] {
  --calc-page: #f1d9e6;  --calc-body: #fbe7f1;
  --calc-op-bg: #ea6cad; --calc-eq-bg: #7c6ce0;
  --calc-key-radius: 9999px;              /* pill keys */
  --calc-key-shadow: 0 9px 16px -6px rgb(180 90 140 / 0.5);
  /* …full contract… */
}

/* Pastel — dark: override only colors & shadows; geometry is inherited */
.dark [data-calc-theme="pastel"] {
  --calc-page: #1a1016;  --calc-body: #241823;
  --calc-display-fg: #f3cce0;
  --calc-key-shadow: 0 9px 16px -6px rgb(0 0 0 / 0.55);
  /* radius, fonts, press distances all inherit from the block above */
}
```

**Why the specificity works:** `.dark` lives on `<html>`, an ancestor of the
theme wrapper, so `.dark [data-calc-theme="pastel"]` (specificity 0,2,0) matches
the same wrapper element as `[data-calc-theme="pastel"]` (0,1,0) — and wins when
dark mode is active. The dark block only re-declares the tokens that differ;
everything else cascades down from the base block. That's why a dark variant is
~15 lines, not a full theme.

A subtle but important detail: two of our skins are *naturally dark* (Terminal's
CRT, Amber's slate). For those, I made the **base block the light variant** and
moved the signature dark design into `.dark [data-calc-theme="…"]`. Because
"light" is the absence of `.dark`, the base block *must* be the light face for
the theme to look right in light mode. Consistency here ("base = light, `.dark` =
dark") keeps the system predictable.

### Structural tokens earn their keep

Because geometry is tokenized, structurally wild themes share one component tree:

- **Classic** — `--calc-key-radius: 1.125rem`, hard offset shadow
  `0 5px 0 0 var(--calc-shadow)`, `active-y: 5px` (the key visibly "drops").
- **Pastel** — `--calc-key-radius: 9999px` (pills), soft diffuse pink shadow.
- **Soft (neumorphic)** — *dual* shadows in a single token:
  `6px 6px 12px #c5c9d4, -6px -6px 12px #ffffff`, and the *pressed* state swaps
  to `inset` shadows. No translate; it presses *in*.

```css
[data-calc-theme="soft"] {
  --calc-key-shadow:        6px 6px 12px #c5c9d4, -6px -6px 12px #ffffff;
  --calc-key-shadow-active: inset 4px 4px 9px #c5c9d4, inset -4px -4px 9px #ffffff;
  --calc-key-hover-y: 0px;  --calc-key-active-y: 0px;
}
```

The token type is "any valid `box-shadow`," so multi-shadow and inset values
drop straight in. The component has no idea neumorphism exists.

### Variant-scoped tokens with a fallback default

The Terminal theme needs the **equals key to glow much harder** than the others.
Rather than add per-variant tokens to *every* theme, I used a CSS-variable
fallback so only Terminal opts in:

```css
.calc-key[data-variant="equals"] {
  box-shadow: var(--calc-key-shadow-eq, var(--calc-key-shadow));
  &:hover { box-shadow: var(--calc-key-shadow-eq-hover, var(--calc-key-shadow-hover)); }
}
```

```css
/* Only the dark Terminal sets these; every other theme falls back silently */
.dark [data-calc-theme="terminal"] {
  --calc-key-shadow-eq:       0 0 24px rgb(125 255 163 / 0.65), 0 0 52px rgb(125 255 163 / 0.4);
  --calc-key-shadow-eq-hover: 0 0 32px rgb(125 255 163 / 0.8),  0 0 70px rgb(125 255 163 / 0.5);
}
```

`var(--x, fallback)` is an underused superpower: it lets you add **optional**
theme hooks without forcing every theme to define them. (CSS nesting bumps the
selector specificity so the variant rule beats the base `.calc-key:hover` — a
small detail that matters when the glow must persist on hover.)

### The portal caveat (a cascade lesson)

The Preferences dialog is a Radix `Dialog`, which **portals to
`document.body`** — *outside* the `[data-calc-theme]` wrapper. That means the
dialog **does not inherit the active skin's `--calc-*` values**. This is a
feature, not a bug: the calculator's vivid theme tokens have no business
restyling system chrome. So the dialog is styled with the neutral **shadcn app
tokens** (`bg-card`, `text-foreground`, `border`) which *do* respond to `.dark`.
The takeaway: **know where in the tree your CSS variables are defined**, because
portals teleport DOM out of the cascade you think it's in.

### Putting the axes together

The wiring is tiny. `App` owns the skin (persisted to `localStorage`), and the
existing `ThemeProvider` owns the appearance:

```tsx
// src/App.tsx (essence)
<div data-calc-theme={skin === "classic" ? undefined : skin}
     className="calc-page flex min-h-svh flex-col items-center justify-center p-6">
  <Preferences skin={skin} onChange={setSkin} />
  <Calculator />
</div>
```

The Preferences dialog exposes both axes: a Light/Dark/System segmented control
(driving `ThemeProvider`) and a grid of theme cards, each with a live
**preview swatch** built from a small metadata table:

```ts
// src/lib/skins.ts
export const SKINS: SkinMeta[] = [
  { id: "classic",  label: "Classic",  preview: ["#fffdf3", "#ffffff", "#f4d94e", "#1c1a17"] },
  { id: "pastel",   label: "Pastel",   preview: ["#fbe7f1", "#f6dcea", "#ea6cad", "#7c6ce0"] },
  { id: "terminal", label: "Terminal", preview: ["#0a150d", "#102017", "#5ee08a", "#86f5a8"] },
  // …sand, amber, soft
]
```

---

## 7. Adding a new theme (the payoff)

Here's the whole checklist to ship a brand-new theme. Note what's *not* on it:
no component edits, no TypeScript logic, no conditionals.

1. **Add a `[data-calc-theme="ocean"]` block** in `index.css` defining the full
   `--calc-*` contract (copy the closest existing theme and tweak).
2. **Optionally add `.dark [data-calc-theme="ocean"]`** overriding only the
   colors/shadows that change for dark mode.
3. **Add one entry to `SKINS`** in `skins.ts` (id, label, preview palette).

That's it. The Preferences grid renders the new card automatically, persistence
works automatically, and both appearance modes work automatically. Going from
"theming is a refactor" to "theming is a 40-line CSS block + one array entry" is
the entire return on the design-system investment.

---

## 8. Lessons learned

- **Tokenize geometry, not just color.** The moment a theme changes border-radius
  or shadow *style*, color-only tokens force you back into the components. Make
  radius, border width, shadow, and press-distance tokens from day one.
- **Don't fight `tailwind-merge` on arbitrary values.** Select one complete class
  set; never layer two `[var(...)]` classes and hope it merges.
- **`var(--x, fallback)` is your extensibility valve.** Optional, per-variant
  theme hooks without burdening every theme.
- **Mind the portal.** Portaled UI leaves your token scope. Decide deliberately
  whether it should adopt the theme or use neutral chrome tokens.
- **`background` vs `background-color`.** We used `background` for `.calc-page` so
  a theme can supply a *gradient* (Terminal's radial glow) through the same token
  a solid color uses.
- **Watch transition timing when you test.** `background-color` transitions over
  ~140ms; an automated screenshot taken mid-transition once made me chase a
  "bug" that was just the fade not finished. Settle the animation before
  asserting.

---

## 9. Future extensions: getting more design-centric

The token foundation opens a long runway. Roughly in order of value-to-effort:

### Tokens & the system itself
- **Motion tokens.** Promote durations/easings to tokens
  (`--calc-press-duration`, `--calc-ease`) so themes can feel snappy or springy.
  A "Soft" theme might ease gently; a "Terminal" theme might snap instantly.
- **A typographic & spacing scale.** Token the key font-size, gap, and padding so
  a theme can be airy or dense.
- **OKLCH-based palette generation.** Generate an entire theme from one *seed*
  color using `oklch()` + `color-mix()` (lightness/chroma ramps), à la Material
  You. Themes become "pick an accent," not "hand-tune 30 hex codes."
- **W3C Design Tokens format + Style Dictionary.** Move tokens into a JSON source
  of truth and *generate* the CSS. That unlocks a **Figma ↔ code** round-trip:
  designers edit tokens in Figma, a pipeline emits `index.css`. This is the step
  that turns "a themeable app" into "a real design system."

### Product features that ride on tokens
- **A live theme editor.** A panel of color pickers / sliders bound directly to
  `--calc-*` on the wrapper (`element.style.setProperty`). Because everything is a
  variable, edits are instant with zero re-render. Add **export/import as JSON**
  and you have user-created themes.
- **Shareable themes via URL.** Serialize the token overrides into a query param
  or hash; opening the link applies a custom skin. A lightweight "theme
  marketplace" with no backend.
- **Density modes.** A `data-density="compact|comfortable"` axis (a third
  orthogonal axis) that swaps the spacing/size tokens.
- **Per-appearance previews.** Make the Preferences swatches reflect the *current*
  Light/Dark setting (and animate between them) instead of showing a static
  signature palette.
- **Live mini-calculator previews.** Render each theme card as an actual tiny
  `<Calculator>` in a scoped wrapper, so users see the real thing before
  selecting.

### Motion & polish
- **View Transitions API.** Cross-fade the whole UI when switching skin or
  appearance, instead of an instant swap — a few lines with
  `document.startViewTransition`.
- **Digit-change animations.** Animate the display when the value changes
  (roll/blur), themeable via motion tokens.
- **Tactile feedback.** The Web Vibration API for a subtle press buzz on mobile;
  optional per-theme "sound packs" (a mechanical-keyboard Terminal, a soft
  Pastel) gated behind a preference.

### Accessibility as a design dimension
- **`prefers-reduced-motion`.** Gate the press transforms and View Transitions so
  motion-sensitive users opt out — respect it as a first-class token override.
- **A high-contrast theme + automated contrast checks.** Ship a WCAG-AAA skin,
  and add a CI step that computes contrast ratios for every `*-bg`/`*-fg` token
  pair so a new theme can't merge with unreadable combinations.
- **`prefers-contrast` and forced-colors.** Honor OS-level contrast and Windows
  High Contrast Mode by mapping tokens to system colors.
- **System accent integration.** Seed the accent from the OS where exposed.

### Engineering hardening
- **Prevent the theme-flash (FOUC).** An inline `<head>` script that reads the
  stored skin/appearance and sets `data-calc-theme` / `.dark` *before* first
  paint — essential if this ever goes SSR/SSG.
- **A Storybook theme gallery.** Render the calculator across the full
  skin × appearance matrix so every theme is visually regression-tested on every
  PR.
- **A token-contract test.** A unit test asserting every skin defines every
  required `--calc-*` token (catching the "forgot a token, it silently fell back"
  class of bug).

---

## Closing thought

The arithmetic took an afternoon. The thing worth writing about is that **adding
the sixth theme cost the same as adding the second** — because the design lives
in a token contract, not in the components. That flatness is the whole promise of
a design system: the *first* theme is more expensive than you'd like, and every
theme after that is nearly free.

If you take one idea from this: **tokenize structure, not just color, and treat
your themes as data the cascade resolves.** Do that, and "make it look like this
other design" stops being a refactor and starts being a pull request anyone on
the team can write.
