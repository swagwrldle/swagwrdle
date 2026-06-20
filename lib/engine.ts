import { CATALOG, type Brand } from "./catalog"

export type CellState = "green" | "yellow" | "red"

export interface Cell {
  state: CellState
  value: string | number
  arrow?: "up" | "down" | null
}

export interface CompareResult {
  win: boolean
  cells: Cell[]
}

export interface SearchHit {
  brand: Brand
  matched: string
  rank: number
}

export interface ModeDef {
  id: string
  label: string
  pool: () => Brand[]
}

export const HEADS = ["Brand", "Origin", "Founded", "Director", "Aesthetic", "Tier"]

export const norm = (s: string) =>
  (s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")

const realCD = (s: string) => {
  const n = (s || "").trim().toLowerCase()
  if (!n) return false
  if (n[0] === "—" || n[0] === "-") return false
  return !(n.startsWith("design team") || n.startsWith("design collective") || n.startsWith("guest"))
}

const nameEq = (a: string, b: string) => norm(a) === norm(b)

const shares = (a: string[], b: string[]) => {
  const s = new Set((a || []).map(norm))
  return (b || []).some((x) => s.has(norm(x)))
}

const arrow = (t: number, g: number): "up" | "down" | null => (t > g ? "up" : t < g ? "down" : null)

export function compare(guess: Brand, target: Brand): CompareResult {
  const win = guess.id === target.id
  const g = guess.founder_origin
  const t = target.founder_origin
  let origin: CellState = "red"
  if (nameEq(g.country, t.country)) origin = "green"
  else if (nameEq(g.sub_region, t.sub_region) || nameEq(g.continent, t.continent)) origin = "yellow"

  const yd = Math.abs(target.year_founded - guess.year_founded)

  let cd: CellState = "red"
  if (
    realCD(guess.current_creative_director) &&
    realCD(target.current_creative_director) &&
    nameEq(guess.current_creative_director, target.current_creative_director)
  )
    cd = "green"
  else if (shares(guess.creative_director_history, target.creative_director_history)) cd = "yellow"

  let aes: CellState = "red"
  if (nameEq(guess.primary_aesthetic, target.primary_aesthetic)) aes = "green"
  else if (
    shares(
      [guess.primary_aesthetic, ...guess.secondary_aesthetics],
      [target.primary_aesthetic, ...target.secondary_aesthetics],
    )
  )
    aes = "yellow"

  const td = Math.abs(target.tier - guess.tier)

  return {
    win,
    cells: [
      { state: win ? "green" : "red", value: guess.brand_name },
      { state: origin, value: guess.founder_origin.country },
      {
        state: yd === 0 ? "green" : yd <= 5 ? "yellow" : "red",
        value: guess.year_founded,
        arrow: arrow(target.year_founded, guess.year_founded),
      },
      { state: cd, value: guess.current_creative_director },
      { state: aes, value: guess.primary_aesthetic },
      { state: td === 0 ? "green" : td === 1 ? "yellow" : "red", value: guess.tier, arrow: arrow(target.tier, guess.tier) },
    ],
  }
}

export function filterBrands(query: string, limit = 8): SearchHit[] {
  const q = norm(query)
  if (!q) return []
  const hits = new Map<string, SearchHit>()
  for (const b of CATALOG) {
    let best: { matched: string; rank: number } | null = null
    for (const cand of [b.brand_name, ...b.search_aliases]) {
      const c = norm(cand)
      let r = 0
      if (c === q) r = 100
      else if (c.startsWith(q)) r = 70
      else if (c.includes(q)) r = 40
      else continue
      if (nameEq(cand, b.brand_name)) r += 5
      if (!best || r > best.rank) best = { matched: cand, rank: r }
    }
    if (best) {
      const e = hits.get(b.id)
      if (!e || best.rank > e.rank) hits.set(b.id, { brand: b, ...best })
    }
  }
  return [...hits.values()].sort((a, b) => b.rank - a.rank).slice(0, limit)
}

export function hash(str: string) {
  let h = 2166136261
  for (const ch of str) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h)
}

export function todayKey() {
  const d = new Date()
  return (
    d.getFullYear() +
    "-" +
    String(d.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(d.getDate()).padStart(2, "0")
  )
}

export const MODES: ModeDef[] = [
  { id: "classic", label: "Classic", pool: () => CATALOG },
  { id: "emoji", label: "Emoji", pool: () => CATALOG.filter((b) => b.emoji && b.emoji.length >= 3) },
  { id: "manifesto", label: "Manifesto", pool: () => CATALOG.filter((b) => b.manifesto && b.manifesto.length >= 1) },
  { id: "visual", label: "Detail", pool: () => CATALOG.filter((b) => b.motif) },
  { id: "lineage", label: "Lineage", pool: () => CATALOG.filter((b) => b.creative_director_history && b.creative_director_history.length >= 1) },
  { id: "collab", label: "Collab", pool: () => CATALOG.filter((b) => b.collabs && b.collabs.length >= 2) },
]

export function targetFor(modeId: string, dayKey: string): Brand {
  const m = MODES.find((x) => x.id === modeId) || MODES[0]
  const pool = m.pool()
  return pool[hash(dayKey + ":" + modeId) % pool.length]
}

/* ---------- motif generator ---------- */
export function motifSVG(b: Brand): string {
  const p = b.motif.palette
  const s = b.motif.shape
  let h = hash(b.id + "x")
  const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507)), (h >>> 0) / 4294967295)
  let inner = ""
  if (s === "slash" || s === "stitch" || s === "line") {
    for (let i = 0; i < 10; i++) {
      const y = 20 * i
      inner += `<line x1="-20" y1="${y}" x2="200" y2="${y - 60}" stroke="${p[i % 2]}" stroke-width="${s === "stitch" ? 2 : 6}" ${s === "stitch" ? 'stroke-dasharray="3 6"' : ""}/>`
    }
  } else if (s === "stripe") {
    for (let i = 0; i < 8; i++) inner += `<rect x="${i * 25}" y="0" width="12" height="200" fill="${p[i % p.length]}"/>`
  } else if (s === "triangle") {
    inner = `<polygon points="100,30 170,160 30,160" fill="none" stroke="${p[0]}" stroke-width="8"/><polygon points="100,75 135,150 65,150" fill="${p[1]}"/>`
  } else if (s === "grid") {
    for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) inner += `<rect x="${x * 40}" y="${y * 40}" width="40" height="40" fill="${(x + y) % 2 ? p[0] : p[1]}" opacity=".85"/>`
  } else if (s === "blob") {
    inner = `<path d="M60,40 q80,-30 110,40 q40,80 -30,110 q-90,30 -110,-40 q-20,-80 30,-110 z" fill="${p[0]}"/><circle cx="120" cy="95" r="14" fill="${p[1]}"/>`
  } else if (s === "drape") {
    for (let i = 0; i < 6; i++) inner += `<path d="M${i * 36},0 q18,100 0,200" fill="none" stroke="${p[i % p.length]}" stroke-width="10" opacity=".8"/>`
  } else if (s === "pleat") {
    for (let i = 0; i < 14; i++) inner += `<rect x="${i * 15}" y="0" width="7" height="200" fill="${p[i % 3]}"/>`
  } else if (s === "volume") {
    inner = `<ellipse cx="100" cy="120" rx="85" ry="60" fill="${p[0]}"/><ellipse cx="100" cy="90" rx="55" ry="40" fill="${p[2]}"/>`
  } else if (s === "camo") {
    for (let i = 0; i < 8; i++) {
      const cx = rnd() * 200
      const cy = rnd() * 200
      const rr = 18 + rnd() * 42
      inner += `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="${p[i % 2]}" opacity=".7"/>`
    }
  } else if (s === "dot") {
    for (let x = 0; x < 6; x++) for (let y = 0; y < 6; y++) inner += `<circle cx="${x * 36 + 18}" cy="${y * 36 + 18}" r="9" fill="${(x + y) % 2 ? p[0] : p[1]}"/>`
  } else if (s === "patch") {
    for (let i = 0; i < 9; i++) {
      const x = (i % 3) * 67
      const y = Math.floor(i / 3) * 67
      inner += `<rect x="${x}" y="${y}" width="67" height="67" fill="${p[i % p.length]}" opacity=".85" stroke="${p[2]}" stroke-width="2"/>`
    }
  } else if (s === "weave") {
    for (let i = 0; i < 12; i++) {
      inner += `<rect x="${i * 18}" y="0" width="8" height="200" fill="${p[0]}" opacity=".55"/><rect x="0" y="${i * 18}" width="200" height="8" fill="${p[1]}" opacity=".55"/>`
    }
  } else {
    inner = `<rect x="0" y="0" width="100" height="200" fill="${p[0]}"/><rect x="100" y="0" width="100" height="200" fill="${p[1]}"/><rect x="92" y="0" width="16" height="200" fill="${p[2]}"/>`
  }
  return `<svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><rect width="200" height="200" fill="${p[2] || "#ccc"}"/>${inner}</svg>`
}
