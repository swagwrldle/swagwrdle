"use client"

import { motion } from "framer-motion"
import type { Brand } from "@/lib/catalog"

export function Controls({
  target,
  hints,
  done,
  onHint,
  onSurrender,
  reduce,
}: {
  target: Brand
  hints: number
  done: boolean
  onHint: () => void
  onSurrender: () => void
  reduce: boolean
}) {
  const chips: string[] = []
  if (hints >= 1) {
    chips.push("Tier " + target.tier, target.founder_origin.continent)
  }
  if (hints >= 2) {
    chips.push("est. " + Math.floor(target.year_founded / 10) * 10 + "s")
  }

  return (
    <>
      {chips.map((c) => (
        <motion.span
          key={c}
          className="hchip"
          initial={reduce ? false : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: reduce ? 0 : 0.4 }}
        >
          {c}
        </motion.span>
      ))}
      {!done && hints < 2 ? (
        <button className="act" onClick={onHint}>
          {"Reveal hint \u00B7 " + (2 - hints) + " left"}
        </button>
      ) : null}
      {!done ? (
        <button className="act danger" onClick={onSurrender}>
          Surrender
        </button>
      ) : null}
    </>
  )
}
