"use client"

import { motion } from "framer-motion"
import { useMemo } from "react"
import type { Brand } from "@/lib/catalog"
import { motifSVG } from "@/lib/engine"

const EASE = [0.2, 0.7, 0.2, 1] as const

function revealVariants(reduce: boolean) {
  return {
    hidden: reduce ? { opacity: 1 } : { opacity: 0, filter: "blur(8px)", y: 8 },
    show: (i: number) => ({
      opacity: 1,
      filter: "blur(0px)",
      y: 0,
      transition: { duration: reduce ? 0 : 0.5, delay: reduce ? 0 : i * 0.08, ease: EASE },
    }),
  }
}

export function Prompt({
  mode,
  target,
  wrong,
  reduce,
}: {
  mode: string
  target: Brand
  wrong: number
  reduce: boolean
}) {
  const v = revealVariants(reduce)

  const leads: Record<string, string> = {
    classic: "Deduce today's house",
    emoji: "Which house do these describe?",
    manifesto: "Identify the house from its notes",
    visual: "Name the house from the detail",
    lineage: "Whose creative lineage is this?",
    collab: "Guess the house from its collaborators",
  }

  const svg = useMemo(() => (mode === "visual" ? motifSVG(target) : ""), [mode, target])

  let body: React.ReactNode = null

  if (mode === "emoji") {
    const shown = Math.min(target.emoji.length, 1 + wrong)
    body = (
      <div className="emoji-row" aria-label="Emoji clues">
        {target.emoji.map((e, i) =>
          i < shown ? (
            <motion.span key={i} custom={i} variants={v} initial="hidden" animate="show">
              {e}
            </motion.span>
          ) : null,
        )}
      </div>
    )
  } else if (mode === "manifesto") {
    const shown = Math.min(target.manifesto.length, 1 + wrong)
    body = (
      <div className="manifesto">
        {target.manifesto.slice(0, shown).map((q, i) => (
          <motion.p key={i} custom={i} variants={v} initial="hidden" animate="show">
            {"\u201C" + q + "\u201D"}
          </motion.p>
        ))}
      </div>
    )
  } else if (mode === "visual") {
    const blur = Math.max(0, 12 - wrong * 3)
    const scale = Math.max(1, 2.4 - wrong * 0.45)
    body = (
      <div className="visual-frame">
        <motion.div
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: svg }}
          style={{ width: "100%", height: "100%" }}
          animate={{ filter: `blur(${reduce ? 0 : blur}px)`, scale: reduce ? 1 : scale }}
          transition={{ duration: reduce ? 0 : 0.6, ease: EASE }}
        />
      </div>
    )
  } else if (mode === "lineage") {
    const hist = target.creative_director_history
    const shown = Math.min(hist.length, 1 + wrong)
    body = (
      <div className="timeline">
        {hist.map((n, i) => (
          <motion.div
            key={i}
            className="tl-item"
            custom={i}
            variants={{
              hidden: reduce ? { opacity: 1 } : { opacity: 0, x: -8 },
              show: (idx: number) => ({
                opacity: 1,
                x: 0,
                transition: { duration: reduce ? 0 : 0.5, delay: reduce ? 0 : idx * 0.08, ease: EASE },
              }),
            }}
            initial="hidden"
            animate="show"
          >
            <span className="yr">{i === 0 ? "Founder" : "CD " + i}</span>
            <span className="nm">{i < shown ? n : "\u2022\u2022\u2022\u2022\u2022"}</span>
          </motion.div>
        ))}
      </div>
    )
  } else if (mode === "collab") {
    const shown = Math.min(target.collabs.length, 1 + wrong)
    body = (
      <div className="collab-row">
        {target.collabs.map((c, i) => (
          <motion.span
            key={i}
            className="chip"
            custom={i}
            variants={{
              hidden: reduce ? { opacity: 1 } : { opacity: 0, scale: 0.94 },
              show: (idx: number) => ({
                opacity: 1,
                scale: 1,
                transition: { duration: reduce ? 0 : 0.45, delay: reduce ? 0 : idx * 0.08, ease: EASE },
              }),
            }}
            initial="hidden"
            animate="show"
          >
            {i < shown ? "\u00D7 " + c : "\u00D7 ?????"}
          </motion.span>
        ))}
      </div>
    )
  }

  return (
    <>
      <div className="lead">{leads[mode]}</div>
      {body}
    </>
  )
}
