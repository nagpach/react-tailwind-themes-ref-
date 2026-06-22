import type * as React from "react"
import { Dialog } from "radix-ui"
import { Check, Monitor, Moon, Settings, Sun, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { useTheme, type Theme } from "@/components/theme-provider"
import { SKINS, type Skin, type SkinMeta } from "@/lib/skins"

const APPEARANCES: { id: Theme; label: string; icon: React.ElementType }[] = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
]

function AppearanceControl() {
  const { theme, setTheme } = useTheme()
  return (
    <div
      role="radiogroup"
      aria-label="Appearance"
      className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1"
    >
      {APPEARANCES.map((option) => {
        const selected = option.id === theme
        const Icon = option.icon
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setTheme(option.id)}
            className={cn(
              "flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium transition-colors",
              selected
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="size-4" />
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

function ThemePreview({ preview }: { preview: SkinMeta["preview"] }) {
  const [body, key, operator, equals] = preview
  return (
    <span
      className="flex h-10 w-full items-center gap-1.5 rounded-md px-2.5 ring-1 ring-black/5"
      style={{ background: body }}
    >
      <span
        className="size-3 rounded-full ring-1 ring-black/5"
        style={{ background: key }}
      />
      <span className="size-3 rounded-full" style={{ background: operator }} />
      <span
        className="ml-auto h-5 w-6 rounded-sm"
        style={{ background: equals }}
      />
    </span>
  )
}

export function Preferences({
  skin,
  onChange,
}: {
  skin: Skin
  onChange: (skin: Skin) => void
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label="Open preferences"
          className={cn(
            "fixed top-4 right-4 z-10 flex size-11 cursor-pointer items-center justify-center rounded-full",
            "border border-[var(--calc-border)] bg-[var(--calc-body)] text-[var(--calc-display-fg)]",
            "shadow-[0_4px_14px_rgb(0_0_0/0.12)] transition-transform",
            "hover:rotate-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--calc-ring)]"
          )}
        >
          <Settings className="size-5" />
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay
          className={cn(
            "fixed inset-0 z-50 bg-black/50 backdrop-blur-sm",
            "data-[state=open]:animate-in data-[state=open]:fade-in-0",
            "data-[state=closed]:animate-out data-[state=closed]:fade-out-0"
          )}
        />
        <Dialog.Content
          className={cn(
            "fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2",
            "rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-2xl",
            "data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95",
            "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"
          )}
        >
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-base font-semibold">
                Preferences
              </Dialog.Title>
              <Dialog.Description className="text-sm text-muted-foreground">
                Customize the calculator's appearance.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close"
                className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </Dialog.Close>
          </div>

          <p className="mb-2 text-xs font-medium text-muted-foreground">
            Appearance
          </p>
          <AppearanceControl />

          <p className="mt-5 mb-2 text-xs font-medium text-muted-foreground">
            Theme
          </p>
          <div
            role="radiogroup"
            aria-label="Calculator theme"
            className="grid grid-cols-2 gap-2.5"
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
                    "flex cursor-pointer flex-col gap-2 rounded-xl border p-2.5 text-left transition-colors",
                    selected
                      ? "border-primary ring-2 ring-primary/40"
                      : "border-border hover:border-muted-foreground/40"
                  )}
                >
                  <ThemePreview preview={option.preview} />
                  <span className="flex items-center justify-between text-sm font-medium">
                    {option.label}
                    {selected && <Check className="size-4 text-primary" />}
                  </span>
                </button>
              )
            })}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
