import { MODES } from "./engine"

export interface ModeState {
  guesses: string[]
  solved: boolean
  revealed: boolean
  hints: number
}

export interface DayState {
  day: string
  modes: Record<string, ModeState>
  perfectAwarded?: boolean
}

export interface ModeStat {
  streak: number
  max: number
  played: number
  lastDay: string | null
}

export interface PerfectStat {
  streak: number
  max: number
  lastDay: string | null
}

export type Stats = Record<string, ModeStat> & { perfect?: PerfectStat }

/* ---------- guarded storage ---------- */
function makeStore() {
  let ok = false
  const mem: Record<string, string> = {}
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem("__t", "1")
      localStorage.removeItem("__t")
      ok = true
    }
  } catch {
    ok = false
  }
  return {
    get(k: string): string | null {
      try {
        return ok ? localStorage.getItem(k) : mem[k] ?? null
      } catch {
        return mem[k] ?? null
      }
    },
    set(k: string, v: string) {
      try {
        if (ok) localStorage.setItem(k, v)
        else mem[k] = v
      } catch {
        mem[k] = v
      }
    },
  }
}

export const store = makeStore()

export function freshDay(day: string): DayState {
  const o: DayState = { day, modes: {} }
  MODES.forEach((m) => {
    o.modes[m.id] = { guesses: [], solved: false, revealed: false, hints: 0 }
  })
  return o
}

export function loadDay(day: string): DayState {
  try {
    const raw = store.get("fdle:day")
    const o: DayState | null = raw ? JSON.parse(raw) : null
    if (!o || o.day !== day) return freshDay(day)
    MODES.forEach((m) => {
      if (!o.modes[m.id]) o.modes[m.id] = { guesses: [], solved: false, revealed: false, hints: 0 }
    })
    return o
  } catch {
    return freshDay(day)
  }
}

export function saveDay(state: DayState) {
  store.set("fdle:day", JSON.stringify(state))
}

export function loadStats(): Stats {
  try {
    return (JSON.parse(store.get("fdle:stats") || "null") as Stats) || ({} as Stats)
  } catch {
    return {} as Stats
  }
}

export function saveStats(stats: Stats) {
  store.set("fdle:stats", JSON.stringify(stats))
}
