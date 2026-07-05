export type Skin = "classic" | "neo-brutalist" | "pastel" | "terminal" | "sand" | "amber" | "soft"

export type SkinMeta = {
  id: Skin
  label: string
  /** Small preview palette: [body, key, operator, equals]. */
  preview: [string, string, string, string]
}

export const SKINS: SkinMeta[] = [
  { id: "classic", label: "Classic", preview: ["#fffdf3", "#ffffff", "#f4d94e", "#1c1a17"] },
  { id: "neo-brutalist", label: "Neo Brutalist", preview: ["#fffdf3", "#ffffff", "#f4d94e", "#1c1a17"] },
  { id: "pastel", label: "Pastel", preview: ["#fbe7f1", "#f6dcea", "#ea6cad", "#7c6ce0"] },
  { id: "terminal", label: "Terminal", preview: ["#0a150d", "#102017", "#5ee08a", "#86f5a8"] },
  { id: "sand", label: "Sand", preview: ["#ffffff", "#efeeea", "#df9149", "#df9149"] },
  { id: "amber", label: "Amber", preview: ["#1a1a1e", "#2a2a30", "#f5c44f", "#f5c44f"] },
  { id: "soft", label: "Soft", preview: ["#e6e9f0", "#e6e9f0", "#7c7ce0", "#7c7ce0"] },
]

export function isSkin(value: string | null): value is Skin {
  return SKINS.some((skin) => skin.id === value)
}
