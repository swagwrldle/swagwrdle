"use client"

import { motion } from "framer-motion"
import type { Brand } from "@/lib/catalog"

const EASE = [0.2, 0.7, 0.2, 1] as const

export function Result({
  target,
  solved,
  revealed,
  guessCount,
  streak,
  best,
  shareBody,
  onShare,
  reduce,
}: {
  target: Brand
  solved: boolean
  revealed: boolean
  guessCount: number
  streak: number
  best: number
  shareBody: string
  onShare: () => void
  reduce: boolean
}) {
  if (!solved && !revealed) return null
  const won = solved
  const guessLabel = guessCount === 1 ? "guess" : "guesses"

  return (
    <motion.div
      className={`card ${won ? "win" : "lose"}`}
      initial={reduce ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reduce ? 0 : 0.5, ease: EASE }}
    >
      <div className="eyebrow">{won ? "Solved" : "Surrendered"}</div>
      <motion.div
        className="ans serif"
        initial={reduce ? false : { clipPath: "inset(0 100% 0 0)" }}
        animate={{ clipPath: "inset(0 0 0 0)" }}
        transition={{ duration: reduce ? 0 : 0.7, delay: reduce ? 0 : 0.15, ease: EASE }}
      >
        {target.brand_name}
      </motion.div>
      <div className="meta">
        {`Tier ${target.tier} \u00B7 ${target.founder_origin.country} \u00B7 est. ${target.year_founded} \u00B7 ${
          won ? `${guessCount} ${guessLabel}` : "revealed"
        }`}
      </div>
      {won && shareBody ? <div className="sharegrid">{shareBody}</div> : null}
      <div className="cta">
        <button onClick={onShare}>{won ? "Share result" : "Share"}</button>
      </div>
      <div className="streak">
        {(won ? `Streak ${streak} \u00B7 Best ${best}` : "Streak reset") + " \u00B7 Next house at midnight"}
      </div>
    </motion.div>
  )
}
