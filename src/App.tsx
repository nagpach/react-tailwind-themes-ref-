import * as React from "react"

import { Calculator } from "@/components/calculator"
import { cn } from "@/lib/utils"

type Skin = "classic" | "pastel" | "terminal" | "sand" | "amber" | "soft"

const SKIN_KEY = "calc-skin"
const SKINS: { id: Skin; label: string }[] = [
  { id: "classic", label: "Classic" },
  { id: "pastel", label: "Pastel" },
  { id: "terminal", label: "Terminal" },
  { id: "sand", label: "Sand" },
  { id: "amber", label: "Amber" },
  { id: "soft", label: "Soft" },
]

function isSkin(value: string | null): value is Skin {
  return SKINS.some((skin) => skin.id === value)
}

function ThemeSwitcher({
  skin,
  onChange,
}: {
  skin: Skin
  onChange: (skin: Skin) => void
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Calculator theme"
      className="flex max-w-[22rem] flex-wrap justify-center gap-1 rounded-2xl bg-[var(--calc-body)]/60 p-1 backdrop-blur"
    >
      {SKINS.map((option) => {
        const selected = option.id === skin
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.id)}
            className={cn(
              "cursor-pointer rounded-xl px-3.5 py-1.5 text-sm font-medium transition-colors",
              selected
                ? "bg-[var(--calc-eq-bg)] text-[var(--calc-eq-fg)] shadow-sm"
                : "text-[var(--calc-display-fg)]/65 hover:text-[var(--calc-display-fg)]"
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

export function App() {
  const [skin, setSkin] = React.useState<Skin>(() => {
    const stored = localStorage.getItem(SKIN_KEY)
    return isSkin(stored) ? stored : "classic"
  })

  React.useEffect(() => {
    localStorage.setItem(SKIN_KEY, skin)
  }, [skin])

  return (
    // "classic" follows the app light/dark theme; every other skin overrides all
    // tokens via data-calc-theme, independent of the light/dark setting.
    <div
      data-calc-theme={skin === "classic" ? undefined : skin}
      className="calc-page flex min-h-svh flex-col items-center justify-center gap-6 p-6 transition-colors"
    >
      <Calculator />
      <ThemeSwitcher skin={skin} onChange={setSkin} />
    </div>
  )
}

export default App
