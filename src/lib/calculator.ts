export type Operator = "add" | "subtract" | "multiply" | "divide"

export type CalculatorState = {
  /** The string currently shown on the display. */
  display: string
  /** The stored left-hand operand, kept as a number once an operator is chosen. */
  accumulator: number | null
  /** The operator awaiting its right-hand operand. */
  operator: Operator | null
  /** True right after an operator/equals press, so the next digit starts fresh. */
  overwrite: boolean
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

export const initialState: CalculatorState = {
  display: "0",
  accumulator: null,
  operator: null,
  overwrite: false,
}

const MAX_DIGITS = 12

const OPERATIONS: Record<Operator, (a: number, b: number) => number> = {
  add: (a, b) => a + b,
  subtract: (a, b) => a - b,
  multiply: (a, b) => a * b,
  divide: (a, b) => a / b,
}

/** Format a number for the display: group thousands, trim float noise, handle errors. */
export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) {
    return "Error"
  }

  // Round away binary-float artifacts (0.1 + 0.2) while keeping precision.
  const rounded = Number(value.toPrecision(MAX_DIGITS))
  const [intPart, decimalPart] = String(rounded).split(".")

  const sign = intPart.startsWith("-") ? "-" : ""
  const digits = sign ? intPart.slice(1) : intPart
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",")

  return decimalPart ? `${sign}${grouped}.${decimalPart}` : `${sign}${grouped}`
}

/** Parse the display string (with grouping separators) back into a number. */
function parseDisplay(display: string): number {
  return Number(display.replace(/,/g, ""))
}

function applyPending(state: CalculatorState, rhs: number): number {
  if (state.operator === null || state.accumulator === null) {
    return rhs
  }
  return OPERATIONS[state.operator](state.accumulator, rhs)
}

export function calculatorReducer(
  state: CalculatorState,
  action: CalculatorAction
): CalculatorState {
  switch (action.type) {
    case "digit": {
      if (state.display === "Error" || state.overwrite) {
        return {
          ...state,
          display: action.value,
          overwrite: false,
        }
      }

      const rawLength = state.display.replace(/[^0-9]/g, "").length
      if (rawLength >= MAX_DIGITS) {
        return state
      }

      const next =
        state.display === "0" ? action.value : state.display + action.value
      return { ...state, display: next }
    }

    case "decimal": {
      if (state.display === "Error" || state.overwrite) {
        return { ...state, display: "0.", overwrite: false }
      }
      if (state.display.includes(".")) {
        return state
      }
      return { ...state, display: state.display + "." }
    }

    case "operator": {
      if (state.display === "Error") {
        return state
      }

      const current = parseDisplay(state.display)

      // Chaining operators (e.g. 2 + 3 ×) folds the pending operation first.
      if (state.operator !== null && !state.overwrite) {
        const result = applyPending(state, current)
        return {
          display: formatNumber(result),
          accumulator: result,
          operator: action.value,
          overwrite: true,
        }
      }

      return {
        ...state,
        accumulator: current,
        operator: action.value,
        overwrite: true,
      }
    }

    case "equals": {
      if (state.operator === null || state.accumulator === null) {
        return state
      }
      if (state.display === "Error") {
        return state
      }

      const current = parseDisplay(state.display)
      const result = applyPending(state, current)
      return {
        display: formatNumber(result),
        accumulator: null,
        operator: null,
        overwrite: true,
      }
    }

    case "negate": {
      if (state.display === "Error" || state.display === "0") {
        return state
      }
      const negated = state.display.startsWith("-")
        ? state.display.slice(1)
        : "-" + state.display
      return { ...state, display: negated }
    }

    case "percent": {
      if (state.display === "Error") {
        return state
      }
      const current = parseDisplay(state.display)
      // Percent is relative to the accumulator when mid-operation, else of itself.
      const base =
        state.operator !== null && state.accumulator !== null
          ? state.accumulator
          : 1
      const result = (current / 100) * (base === 1 ? 1 : base)
      return { ...state, display: formatNumber(result), overwrite: true }
    }

    case "backspace": {
      if (state.display === "Error" || state.overwrite) {
        return { ...state, display: "0", overwrite: false }
      }
      if (state.display.length <= 1 || /^-\d$/.test(state.display)) {
        return { ...state, display: "0" }
      }
      return { ...state, display: state.display.slice(0, -1) }
    }

    case "clear":
      return initialState

    default:
      return state
  }
}
