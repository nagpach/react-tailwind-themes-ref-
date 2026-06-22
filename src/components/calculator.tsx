import * as React from "react"

import { cn } from "@/lib/utils"
import {
  calculatorReducer,
  initialState,
  type CalculatorAction,
  type Operator,
} from "@/lib/calculator"

type KeyVariant = "number" | "function" | "operator" | "equals"

type KeyConfig = {
  /** Visible glyph. */
  label: React.ReactNode
  /** Accessible name for screen readers / aria-label. */
  name: string
  variant: KeyVariant
  action: CalculatorAction
  /** Operator this key represents, used to highlight the active operation. */
  operator?: Operator
  /** Span two columns (the wide zero key). */
  wide?: boolean
}

const KEYS: KeyConfig[] = [
  { label: "AC", name: "All clear", variant: "function", action: { type: "clear" } },
  { label: "±", name: "Toggle sign", variant: "function", action: { type: "negate" } },
  { label: "%", name: "Percent", variant: "function", action: { type: "percent" } },
  {
    label: "÷",
    name: "Divide",
    variant: "operator",
    operator: "divide",
    action: { type: "operator", value: "divide" },
  },

  { label: "7", name: "Seven", variant: "number", action: { type: "digit", value: "7" } },
  { label: "8", name: "Eight", variant: "number", action: { type: "digit", value: "8" } },
  { label: "9", name: "Nine", variant: "number", action: { type: "digit", value: "9" } },
  {
    label: "×",
    name: "Multiply",
    variant: "operator",
    operator: "multiply",
    action: { type: "operator", value: "multiply" },
  },

  { label: "4", name: "Four", variant: "number", action: { type: "digit", value: "4" } },
  { label: "5", name: "Five", variant: "number", action: { type: "digit", value: "5" } },
  { label: "6", name: "Six", variant: "number", action: { type: "digit", value: "6" } },
  {
    label: "−",
    name: "Subtract",
    variant: "operator",
    operator: "subtract",
    action: { type: "operator", value: "subtract" },
  },

  { label: "1", name: "One", variant: "number", action: { type: "digit", value: "1" } },
  { label: "2", name: "Two", variant: "number", action: { type: "digit", value: "2" } },
  { label: "3", name: "Three", variant: "number", action: { type: "digit", value: "3" } },
  {
    label: "+",
    name: "Add",
    variant: "operator",
    operator: "add",
    action: { type: "operator", value: "add" },
  },

  {
    label: "0",
    name: "Zero",
    variant: "number",
    action: { type: "digit", value: "0" },
    wide: true,
  },
  { label: ".", name: "Decimal point", variant: "number", action: { type: "decimal" } },
  { label: "=", name: "Equals", variant: "equals", action: { type: "equals" } },
]

const VARIANT_CLASSES: Record<KeyVariant, string> = {
  number:
    "bg-[var(--calc-num-bg)] text-[var(--calc-num-fg)] hover:bg-[var(--calc-num-hover)]",
  function:
    "bg-[var(--calc-fn-bg)] text-[var(--calc-fn-fg)] hover:bg-[var(--calc-fn-hover)]",
  operator:
    "bg-[var(--calc-op-bg)] text-[var(--calc-op-fg)] hover:bg-[var(--calc-op-hover)]",
  equals:
    "bg-[var(--calc-eq-bg)] text-[var(--calc-eq-fg)] hover:bg-[var(--calc-eq-hover)]",
}

function CalcButton({
  config,
  active,
  onPress,
}: {
  config: KeyConfig
  active: boolean
  onPress: () => void
}) {
  // Pick one full color set rather than layering an override on top — two
  // competing `bg-[var(...)]` classes don't merge reliably via tailwind-merge.
  const isArmed = active && config.variant === "operator"
  const colorClass = isArmed
    ? "bg-[var(--calc-op-active-bg)] text-[var(--calc-op-active-fg)] hover:bg-[var(--calc-op-active-bg)]"
    : VARIANT_CLASSES[config.variant]

  return (
    <button
      type="button"
      data-variant={config.variant}
      aria-label={config.name}
      aria-pressed={config.operator ? active : undefined}
      onClick={onPress}
      className={cn(
        "calc-key flex h-16 items-center justify-center",
        "text-2xl font-semibold tracking-tight",
        "cursor-pointer select-none outline-none",
        colorClass,
        config.wide && "col-span-2"
      )}
    >
      {config.label}
    </button>
  )
}

export function Calculator() {
  const [state, dispatch] = React.useReducer(calculatorReducer, initialState)

  // Keyboard support — mirrors the on-screen keys.
  React.useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) {
        return
      }

      const key = event.key

      if (key >= "0" && key <= "9") {
        dispatch({ type: "digit", value: key })
      } else if (key === ".") {
        dispatch({ type: "decimal" })
      } else if (key === "+") {
        dispatch({ type: "operator", value: "add" })
      } else if (key === "-") {
        dispatch({ type: "operator", value: "subtract" })
      } else if (key === "*") {
        dispatch({ type: "operator", value: "multiply" })
      } else if (key === "/") {
        event.preventDefault()
        dispatch({ type: "operator", value: "divide" })
      } else if (key === "%") {
        dispatch({ type: "percent" })
      } else if (key === "Enter" || key === "=") {
        event.preventDefault()
        dispatch({ type: "equals" })
      } else if (key === "Backspace") {
        dispatch({ type: "backspace" })
      } else if (key === "Escape") {
        dispatch({ type: "clear" })
      } else {
        return
      }
    }

    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [])

  return (
    <div className="calc-shell w-full max-w-[22rem] p-4">
      {/* Display */}
      <div className="calc-display mb-4 flex h-32 items-end justify-end overflow-hidden px-5 py-4">
        <span
          className="text-5xl font-extrabold tracking-tight text-[var(--calc-display-fg)] tabular-nums"
          style={{
            fontFamily: "var(--calc-display-font)",
            fontStyle: "var(--calc-display-style)",
            textShadow: "var(--calc-display-text-shadow)",
          }}
          aria-live="polite"
          aria-atomic="true"
        >
          {state.display}
        </span>
      </div>

      {/* Keypad */}
      <div className="grid grid-cols-4 gap-3">
        {KEYS.map((config) => (
          <CalcButton
            key={config.name}
            config={config}
            active={
              config.operator !== undefined &&
              state.operator === config.operator &&
              state.overwrite
            }
            onPress={() => dispatch(config.action)}
          />
        ))}
      </div>
    </div>
  )
}
