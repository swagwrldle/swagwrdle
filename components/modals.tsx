"use client"

import { motion } from "framer-motion"
import type { ReactNode } from "react"
import { MODES } from "@/lib/engine"
import type { Stats } from "@/lib/storage"

const EASE = [0.2, 0.7, 0.2, 1] as const

function Scrim({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  return (
    <motion.div
      className="scrim"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
    >
      <motion.div
        className="modal"
        role="dialog"
        aria-modal="true"
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.98 }}
        transition={{ duration: 0.3, ease: EASE }}
      >
        {children}
      </motion.div>
    </motion.div>
  )
}

export function HelpModal({ onClose }: { onClose: () => void }) {
  return (
    <Scrim onClose={onClose}>
      <button className="x" aria-label="Close" onClick={onClose}>
        {"\u2715"}
      </button>
      <h3>How to play</h3>
      <p>
        Guess the fashion house of the day. Six modes, each a fresh puzzle. In <b>Classic</b>, every guess scores six
        attributes:
      </p>
      <p className="legend">
        <span>
          <b style={{ background: "#2F6B4B" }} />
          Green — exact match
        </span>
        <br />
        <span>
          <b style={{ background: "#B07D27" }} />
          Amber — close: same region/continent, within 5 years, shared designer lineage, overlapping aesthetic, or an
          adjacent tier
        </span>
        <br />
        <span>
          <b style={{ background: "#7E2E2C" }} />
          Oxblood — no overlap
        </span>
      </p>
      <p>
        {"\u2191 / \u2193"} on <b>Founded</b> and <b>Tier</b> point toward the answer (higher year = newer; higher tier
        = more niche). Other modes reveal more with every miss.
      </p>
      <p>
        <b>Hints:</b> two per puzzle (tier + continent, then founding decade). <b>Surrender</b> reveals the answer but
        breaks the streak. <b>Perfect run:</b> solve all six modes with no hints and no surrenders — seven days straight
        is a perfect week.
      </p>
      <p style={{ fontSize: 12, color: "var(--ink-soft)" }}>
        Tiers: 1 global luxury {"\u00B7"} 2 core archive {"\u00B7"} 3 cult Japanese {"\u00B7"} 4 emerging / underground.
      </p>
    </Scrim>
  )
}

export function StatsModal({
  onClose,
  stats,
  todaySolved,
}: {
  onClose: () => void
  stats: Stats
  todaySolved: number
}) {
  const modeStats = MODES.map((m) => stats[m.id]).filter(Boolean)
  const solvedTotal = modeStats.reduce((a, s) => a + (s?.played || 0), 0)
  const topStreak = Math.max(0, ...modeStats.map((s) => s?.streak || 0))
  const perfect = stats.perfect || { streak: 0, max: 0, lastDay: null }

  return (
    <Scrim onClose={onClose}>
      <button className="x" aria-label="Close" onClick={onClose}>
        {"\u2715"}
      </button>
      <h3>Statistics</h3>
      <div className="stats">
        <div>
          <div className="n">{solvedTotal}</div>
          <div className="l">Solved</div>
        </div>
        <div>
          <div className="n">{topStreak}</div>
          <div className="l">Top streak</div>
        </div>
        <div>
          <div className="n">{"\uD83C\uDFC6" + (perfect.streak || 0)}</div>
          <div className="l">Perfect run</div>
        </div>
        <div>
          <div className="n">
            {todaySolved}/{MODES.length}
          </div>
          <div className="l">Today</div>
        </div>
      </div>
      <div className="glog">
        {MODES.map((m) => {
          const s = stats[m.id] || { streak: 0, max: 0, played: 0 }
          return (
            <div className="gitem" key={m.id}>
              <span style={{ flex: 1 }}>{m.label}</span>
              <span className="mono">
                {"\u25B2"}
                {s.streak || 0} {"\u00B7 \u2726"}
                {s.max || 0} {"\u00B7"} {s.played || 0}
              </span>
            </div>
          )
        })}
      </div>
    </Scrim>
  )
}

export function SurrenderModal({
  onClose,
  onConfirm,
  modeLabel,
}: {
  onClose: () => void
  onConfirm: () => void
  modeLabel: string
}) {
  return (
    <Scrim onClose={onClose}>
      <h3>Reveal the house?</h3>
      <p>
        This ends today&apos;s <b>{modeLabel}</b> round and breaks its streak. You&apos;ll see the answer, but it
        won&apos;t count as solved.
      </p>
      <div className="row">
        <button className="ghost" onClick={onClose}>
          Keep trying
        </button>
        <button className="primary danger" onClick={onConfirm}>
          Reveal answer
        </button>
      </div>
    </Scrim>
  )
}
