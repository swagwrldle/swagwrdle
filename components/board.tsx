"use client"

import { motion } from "framer-motion"
import type { Brand } from "@/lib/catalog"
import { compare, HEADS } from "@/lib/engine"

const EASE = [0.2, 0.7, 0.2, 1] as const

export function Board({
  mode,
  target,
  guesses,
  catalog,
  reduce,
}: {
  mode: string
  target: Brand
  guesses: string[]
  catalog: Brand[]
  reduce: boolean
}) {
  const byId = (id: string) => catalog.find((b) => b.id === id)!

  if (mode === "classic") {
    if (guesses.length === 0) return null
    return (
      <div className="gridscroll">
        <div className="ghead">
          {HEADS.map((h) => (
            <div key={h}>{h}</div>
          ))}
        </div>
        {guesses.map((gid, rowIdx) => {
          const g = byId(gid)
          const res = compare(g, target)
          const isNewest = rowIdx === guesses.length - 1
          return (
            <div className="grow" key={gid + rowIdx}>
              {res.cells.map((c, i) => {
                const long = String(c.value).length > 9
                return (
                  <motion.div
                    key={i}
                    className={`cell ${c.state}`}
                    initial={isNewest && !reduce ? { rotateX: 92, opacity: 0 } : false}
                    animate={{ rotateX: 0, opacity: 1 }}
                    transition={{ duration: reduce ? 0 : 0.48, delay: isNewest && !reduce ? i * 0.075 : 0, ease: EASE }}
                  >
                    <span className={`v ${long ? "small" : ""}`}>{c.value}</span>
                    {c.arrow === "up" ? (
                      <span className="arrow">{"\u2191"}</span>
                    ) : c.arrow === "down" ? (
                      <span className="arrow">{"\u2193"}</span>
                    ) : null}
                  </motion.div>
                )
              })}
            </div>
          )
        })}
      </div>
    )
  }

  if (guesses.length === 0) return null
  return (
    <div className="glog">
      {guesses.map((gid, i) => {
        const g = byId(gid)
        const hit = g.id === target.id
        return (
          <motion.div
            key={gid + i}
            className={`gitem ${hit ? "hit" : "miss"}`}
            initial={reduce ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduce ? 0 : 0.4, ease: EASE }}
          >
            <span className="mk">{hit ? "\u25A0" : "\u00B7"}</span>
            <span>{g.brand_name}</span>
          </motion.div>
        )
      })}
    </div>
  )
}
