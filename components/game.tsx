"use client"

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { CATALOG, type Brand } from "@/lib/catalog"
import { compare, filterBrands, hash, MODES, type SearchHit, targetFor, todayKey } from "@/lib/engine"
import {
  type DayState,
  freshDay,
  loadDay,
  loadStats,
  type ModeStat,
  type PerfectStat,
  saveDay,
  saveStats,
  type Stats,
} from "@/lib/storage"
import { Board } from "./board"
import { Controls } from "./controls"
import { HelpModal, StatsModal, SurrenderModal } from "./modals"
import { Prompt } from "./prompt"
import { Result } from "./result"

const EASE = [0.2, 0.7, 0.2, 1] as const

type ModalKind = null | "help" | "stats" | "surrender"

export function Game() {
  const prefersReduced = useReducedMotion()
  const reduce = !!prefersReduced

  const [mounted, setMounted] = useState(false)
  const [day, setDay] = useState("")
  const [dayState, setDayState] = useState<DayState | null>(null)
  const [stats, setStats] = useState<Stats>({})
  const [current, setCurrent] = useState("classic")

  const [query, setQuery] = useState("")
  const [hits, setHits] = useState<SearchHit[]>([])
  const [ddIdx, setDdIdx] = useState(-1)
  const [ddOpen, setDdOpen] = useState(false)

  const [modal, setModal] = useState<ModalKind>(null)
  const [toast, setToast] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // boot
  useEffect(() => {
    const d = todayKey()
    setDay(d)
    setDayState(loadDay(d))
    setStats(loadStats())
    setMounted(true)
  }, [])

  // midnight rollover
  useEffect(() => {
    if (!mounted) return
    const id = setInterval(() => {
      const d = todayKey()
      if (d !== day) {
        setDay(d)
        const fresh = freshDay(d)
        setDayState(fresh)
        saveDay(fresh)
      }
    }, 60000)
    return () => clearInterval(id)
  }, [mounted, day])

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(""), 2200)
  }, [])

  const issueNo = useMemo(() => (day ? "No. " + ((hash(day) % 900) + 100) : ""), [day])
  const issueLine = useMemo(() => {
    if (!day) return ""
    const d = new Date()
    return (
      "LOT " +
      day +
      " \u00B7 " +
      d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }).toUpperCase()
    )
  }, [day])

  const target = useMemo<Brand | null>(() => (day ? targetFor(current, day) : null), [current, day])
  const ms = dayState?.modes[current]
  const done = !!(ms?.solved || ms?.revealed)

  const closeDropdown = useCallback(() => {
    setDdOpen(false)
    setHits([])
    setDdIdx(-1)
  }, [])

  const checkPerfectDay = useCallback((next: DayState, nextStats: Stats) => {
    if (!MODES.every((m) => next.modes[m.id].solved)) return
    if (next.perfectAwarded) return
    next.perfectAwarded = true
    const clean = MODES.every((m) => (next.modes[m.id].hints || 0) === 0 && !next.modes[m.id].revealed)
    const p: PerfectStat = nextStats.perfect || { streak: 0, max: 0, lastDay: null }
    if (clean) {
      p.streak = p.lastDay === next.day ? p.streak : p.streak + 1
      p.lastDay = next.day
      p.max = Math.max(p.max || 0, p.streak)
      nextStats.perfect = p
      setTimeout(
        () => showToast(p.streak >= 7 ? "\uD83C\uDFC6 Perfect week — " + p.streak + " days!" : "\uD83C\uDFC6 Perfect day \u00B7 " + p.streak + " in a row"),
        700,
      )
    } else {
      p.streak = 0
      p.lastDay = next.day
      nextStats.perfect = p
      setTimeout(() => showToast("All six modes complete today"), 700)
    }
  }, [showToast])

  const submitGuess = useCallback(
    (brand: Brand) => {
      if (!dayState || !target) return
      const m = dayState.modes[current]
      if (m.solved || m.revealed) return

      const next: DayState = structuredClone(dayState)
      const nextStats: Stats = structuredClone(stats)
      const mode = next.modes[current]
      mode.guesses.push(brand.id)

      if (brand.id === target.id) {
        mode.solved = true
        const st: ModeStat = nextStats[current] || { streak: 0, max: 0, played: 0, lastDay: null }
        st.streak = st.lastDay === next.day ? st.streak : st.streak + 1
        st.lastDay = next.day
        st.max = Math.max(st.max || 0, st.streak)
        st.played = (st.played || 0) + 1
        nextStats[current] = st
        checkPerfectDay(next, nextStats)
      }

      setDayState(next)
      setStats(nextStats)
      saveDay(next)
      saveStats(nextStats)
      setQuery("")
      closeDropdown()
      if (mode.solved) showToast("Correct — " + target.brand_name)
    },
    [dayState, stats, current, target, checkPerfectDay, closeDropdown, showToast],
  )

  const revealHint = useCallback(() => {
    if (!dayState) return
    const m = dayState.modes[current]
    if (m.solved || m.revealed || (m.hints || 0) >= 2) return
    const next: DayState = structuredClone(dayState)
    next.modes[current].hints = (next.modes[current].hints || 0) + 1
    setDayState(next)
    saveDay(next)
  }, [dayState, current])

  const doSurrender = useCallback(() => {
    if (!dayState) return
    const m = dayState.modes[current]
    if (m.solved || m.revealed) return
    const next: DayState = structuredClone(dayState)
    const nextStats: Stats = structuredClone(stats)
    next.modes[current].revealed = true
    const st: ModeStat = nextStats[current] || { streak: 0, max: 0, played: 0, lastDay: null }
    st.streak = 0
    st.lastDay = next.day
    nextStats[current] = st
    if (next.perfectAwarded !== true) {
      const p: PerfectStat = nextStats.perfect || { streak: 0, max: 0, lastDay: null }
      if (p.lastDay !== next.day) {
        p.streak = 0
        p.lastDay = next.day
        nextStats.perfect = p
      }
    }
    setDayState(next)
    setStats(nextStats)
    saveDay(next)
    saveStats(nextStats)
    setModal(null)
  }, [dayState, stats, current])

  const shareGrid = useCallback(() => {
    if (!dayState || !target) return ""
    const m = dayState.modes[current]
    const head = "Fashion\u00B7dle " + current.toUpperCase() + " \u00B7 " + day
    if (m.revealed && !m.solved) {
      return head + "\nSurrendered after " + m.guesses.length + " " + (m.guesses.length === 1 ? "guess" : "guesses") + " \uD83C\uDFF3\uFE0F"
    }
    if (current === "classic") {
      const rows = m.guesses
        .map((gid) => {
          const g = CATALOG.find((b) => b.id === gid)!
          return compare(g, target)
            .cells.map((c) => (c.state === "green" ? "\uD83D\uDFE9" : c.state === "yellow" ? "\uD83D\uDFE8" : "\uD83D\uDFE5"))
            .join("")
        })
        .join("\n")
      return head + "\n" + m.guesses.length + " guesses\n" + rows
    }
    return head + "\nSolved in " + m.guesses.length + " " + (m.guesses.length === 1 ? "guess" : "guesses")
  }, [dayState, target, current, day])

  const onShare = useCallback(async () => {
    const text = shareGrid()
    try {
      if (navigator.share) {
        await navigator.share({ text })
      } else {
        await navigator.clipboard.writeText(text)
        showToast("Copied to clipboard")
      }
    } catch {
      try {
        await navigator.clipboard.writeText(text)
        showToast("Copied to clipboard")
      } catch {
        showToast("Copy unavailable")
      }
    }
  }, [shareGrid, showToast])

  // search input handlers
  const onInput = (val: string) => {
    setQuery(val)
    const f = filterBrands(val)
    setHits(f)
    setDdIdx(-1)
    setDdOpen(f.length > 0)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!ddOpen || hits.length === 0) {
      if (e.key === "Enter") {
        const f = filterBrands(query)
        if (f.length) submitGuess(f[0].brand)
      }
      return
    }
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setDdIdx((i) => Math.min(hits.length - 1, i + 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setDdIdx((i) => Math.max(0, i - 1))
    } else if (e.key === "Enter") {
      e.preventDefault()
      const pick = ddIdx >= 0 ? hits[ddIdx] : hits[0]
      if (pick) submitGuess(pick.brand)
    } else if (e.key === "Escape") {
      closeDropdown()
    }
  }

  if (!mounted || !dayState || !target || !ms) {
    return <div className="wrap" aria-hidden style={{ minHeight: "60vh" }} />
  }

  const guessCount = ms.guesses.length
  const st = stats[current] || { streak: 0, max: 0, played: 0, lastDay: null }
  const shareBody = ms.solved ? shareGrid().split("\n").slice(2).join("\n") : ""
  const todaySolved = MODES.filter((m) => dayState.modes[m.id].solved).length

  return (
    <div className="wrap">
      <motion.header
        initial={reduce ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduce ? 0 : 0.6, ease: EASE }}
      >
        <div className="kicker">
          <span>The Daily Fashion Archive</span>
          <span>{issueNo}</span>
        </div>
        <h1 className="wordmark">
          Fashion<span className="dot">{"\u00B7"}</span>dle
        </h1>
        <div className="issue">
          <span className="rule" />
          <span className="txt mono">{issueLine}</span>
          <span className="rule" />
        </div>
        <div className="toolbar">
          <button title="Statistics" aria-label="Statistics" onClick={() => setModal("stats")}>
            {"\u25A4"}
          </button>
          <button title="How to play" aria-label="How to play" onClick={() => setModal("help")}>
            ?
          </button>
        </div>
      </motion.header>

      <motion.nav
        role="tablist"
        initial={reduce ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduce ? 0 : 0.5, delay: reduce ? 0 : 0.12, ease: EASE }}
      >
        {MODES.map((m) => {
          const mst = dayState.modes[m.id]
          const cls = mst.solved ? "solved" : mst.revealed ? "revealed" : ""
          return (
            <button
              key={m.id}
              role="tab"
              aria-selected={m.id === current}
              onClick={() => {
                if (current === m.id) return
                setCurrent(m.id)
                setQuery("")
                closeDropdown()
                inputRef.current?.focus({ preventScroll: true })
              }}
            >
              {m.label}
              <span className={`dot ${cls}`} />
            </button>
          )
        })}
      </motion.nav>

      <motion.main
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduce ? 0 : 0.5, delay: reduce ? 0 : 0.2, ease: EASE }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.section
            key={"prompt-" + current}
            className="prompt"
            initial={reduce ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={{ duration: reduce ? 0 : 0.3, ease: EASE }}
          >
            <Prompt mode={current} target={target} wrong={guessCount} reduce={reduce} />
          </motion.section>
        </AnimatePresence>

        <div className="search">
          <input
            ref={inputRef}
            type="text"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={query}
            disabled={done}
            placeholder={
              done
                ? ms.solved
                  ? "Solved — come back tomorrow"
                  : "Revealed — come back tomorrow"
                : "Name the house — try a label or alias (CDG, SBU, Margiela)"
            }
            aria-label="Guess the house"
            onChange={(e) => onInput(e.target.value)}
            onKeyDown={onKeyDown}
            onBlur={() => setTimeout(closeDropdown, 120)}
          />
          <AnimatePresence>
            {ddOpen && hits.length > 0 ? (
              <motion.div
                className="dropdown"
                initial={reduce ? { opacity: 1 } : { opacity: 0, scaleY: 0.9, y: -4 }}
                animate={{ opacity: 1, scaleY: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduce ? 0 : 0.22, ease: EASE }}
              >
                {hits.map((h, i) => (
                  <button
                    key={h.brand.id}
                    className={i === ddIdx ? "active" : ""}
                    onMouseDown={(e) => {
                      e.preventDefault()
                      submitGuess(h.brand)
                    }}
                  >
                    <span>
                      {h.brand.brand_name}
                      {h.matched !== h.brand.brand_name ? <span className="ali"> {h.matched}</span> : null}
                    </span>
                    <span className="tierbadge">T{h.brand.tier}</span>
                  </button>
                ))}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        <div className="controls">
          <Controls
            target={target}
            hints={ms.hints || 0}
            done={done}
            onHint={revealHint}
            onSurrender={() => setModal("surrender")}
            reduce={reduce}
          />
        </div>

        <div>
          <Board mode={current} target={target} guesses={ms.guesses} catalog={CATALOG} reduce={reduce} />
        </div>

        <div className="result">
          <Result
            target={target}
            solved={ms.solved}
            revealed={ms.revealed}
            guessCount={guessCount}
            streak={st.streak || 0}
            best={st.max || 0}
            shareBody={shareBody}
            onShare={onShare}
            reduce={reduce}
          />
        </div>
      </motion.main>

      <div className={`toast ${toast ? "show" : ""}`} role="status">
        {toast}
      </div>

      <AnimatePresence>
        {modal === "help" ? <HelpModal key="help" onClose={() => setModal(null)} /> : null}
        {modal === "stats" ? (
          <StatsModal key="stats" onClose={() => setModal(null)} stats={stats} todaySolved={todaySolved} />
        ) : null}
        {modal === "surrender" ? (
          <SurrenderModal
            key="surrender"
            onClose={() => setModal(null)}
            onConfirm={doSurrender}
            modeLabel={MODES.find((m) => m.id === current)?.label || ""}
          />
        ) : null}
      </AnimatePresence>
    </div>
  )
}
