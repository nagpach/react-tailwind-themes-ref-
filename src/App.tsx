import * as React from "react"

import { Calculator } from "@/components/calculator"
import { Preferences } from "@/components/preferences"
import { isSkin, type Skin } from "@/lib/skins"

const SKIN_KEY = "calc-skin"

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
      className="calc-page flex min-h-svh flex-col items-center justify-center p-6 transition-colors"
    >
      <Preferences skin={skin} onChange={setSkin} />
      <Calculator />
    </div>
  )
}

export default App
