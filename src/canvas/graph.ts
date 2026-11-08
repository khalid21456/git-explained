import { C } from '../theme'
import type { Ctx, RefKind } from './draw'
import { clamp, commitNode, edgePath, headTag, lerp, refTag, rgba, text } from './draw'

export interface GNode {
  id: string
  x: number
  y: number
  hash?: string
  parents?: string[]
  color?: string
  ghost?: boolean
  glow?: boolean
  ring?: string
  msg?: string
  side?: 'up' | 'down'
  from?: string
  r?: number
  inner?: string
  hashPos?: 'below' | 'above' | 'none'
}

export interface GRef {
  name: string
  at: string
  kind?: RefKind
  color?: string
}

export interface GLane {
  y: number
  name: string
  color?: string
}

export interface GScene {
  nodes: GNode[]
  refs?: GRef[]
  head?: string
  detached?: string
  lanes?: GLane[]
  hot?: string[]
  noGlow?: boolean
  laneX?: number
  laneW?: number
}

export const EMPTY: GScene = { nodes: [], refs: [] }

interface Slot {
  x: number
  y: number
  dir: 'down' | 'up'
  kind: RefKind | 'head'
  name: string
  active: boolean
  color?: string
}

function slots(s: GScene): Map<string, Slot> {
  const out = new Map<string, Slot>()
  const byNode = new Map<string, GNode>()
  s.nodes.forEach((n) => byNode.set(n.id, n))
  const groups = new Map<string, GRef[]>()
  for (const r of s.refs ?? []) {
    if (!byNode.has(r.at)) continue
    const g = groups.get(r.at) ?? []
    g.push(r)
    groups.set(r.at, g)
  }
  const headBranch = s.head && (s.refs ?? []).some((r) => r.name === s.head && byNode.has(r.at)) ? s.head : undefined
  const ids = new Set<string>([...groups.keys()])
  if (s.detached && byNode.has(s.detached)) ids.add(s.detached)
  for (const id of ids) {
    const n = byNode.get(id)
    if (!n) continue
    const list = [...(groups.get(id) ?? [])]
    list.sort((a, b) => (a.name === headBranch ? 1 : 0) - (b.name === headBranch ? 1 : 0))
    const up = (n.side ?? 'up') === 'up'
    const r = n.r ?? 13
    const y0 = up ? n.y - r - 17 : n.y + r + 17
    const stepY = up ? -22 : 22
    list.forEach((ref, i) => {
      out.set('ref:' + ref.name, {
        x: n.x,
        y: y0 + stepY * i,
        dir: up ? 'down' : 'up',
        kind: ref.kind ?? 'branch',
        name: ref.name,
        active: ref.name === headBranch,
        color: ref.color,
      })
    })
    const hasHead = (headBranch && list.some((r2) => r2.name === headBranch)) || s.detached === id
    if (hasHead) {
      out.set('HEAD', { x: n.x, y: y0 + stepY * list.length, dir: up ? 'down' : 'up', kind: 'head', name: 'HEAD', active: true })
    }
  }
  return out
}

export interface GraphDrawOpts {
  t: number
  edgeColor?: string
  hotColor?: string
}

export function nodePositions(prev: GScene | null, cur: GScene, p: number) {
  const pm = new Map<string, GNode>()
  prev?.nodes.forEach((n) => pm.set(n.id, n))
  const res = new Map<string, { x: number; y: number; a: number; g: number; n: GNode }>()
  for (const n of cur.nodes) {
    const o = pm.get(n.id)
    if (o) {
      res.set(n.id, {
        x: lerp(o.x, n.x, p),
        y: lerp(o.y, n.y, p),
        a: 1,
        g: lerp(o.ghost ? 1 : 0, n.ghost ? 1 : 0, p),
        n,
      })
    } else {
      const src = n.from ? (pm.get(n.from) ?? cur.nodes.find((m) => m.id === n.from)) : undefined
      const sx = src ? src.x : n.x - 34
      const sy = src ? src.y : n.y
      res.set(n.id, {
        x: lerp(sx, n.x, p),
        y: lerp(sy, n.y, p) - (src ? Math.sin(Math.PI * p) * 36 : 0),
        a: src ? clamp(p * 3) : p,
        g: n.ghost ? 1 : 0,
        n,
      })
    }
  }
  if (prev) {
    for (const o of prev.nodes) {
      if (!res.has(o.id)) res.set(o.id, { x: o.x, y: o.y, a: 1 - p, g: o.ghost ? 1 : 0, n: o })
    }
  }
  return res
}

export function drawGraph(ctx: Ctx, prev: GScene | null, cur: GScene, p: number, o: GraphDrawOpts) {
  const pos = nodePositions(prev, cur, p)
  const hot = new Set(cur.hot ?? [])
  const prevHot = new Set(prev?.hot ?? [])
  const lanes = cur.lanes ?? []
  const laneX = cur.laneX ?? 18
  const laneW = cur.laneW ?? 860
  lanes.forEach((l) => {
    ctx.save()
    ctx.strokeStyle = rgba(C.soft, 0.06)
    ctx.lineWidth = 1
    ctx.setLineDash([2, 6])
    ctx.beginPath()
    ctx.moveTo(laneX + 70, l.y)
    ctx.lineTo(laneX + laneW, l.y)
    ctx.stroke()
    ctx.restore()
    text(ctx, l.name, laneX, l.y, { size: 11, weight: 600, fam: 'mono', color: l.color ?? C.muted })
  })
  ctx.save()
  for (const [, v] of pos) {
    for (const pid of v.n.parents ?? []) {
      const pp = pos.get(pid)
      if (!pp) continue
      const a = Math.min(v.a, pp.a)
      if (a <= 0.01) continue
      const key = pid + '>' + v.n.id
      const h = (hot.has(key) ? p : 0) + (prevHot.has(key) ? 1 - p : 0)
      const ghost = Math.max(v.g, pp.g)
      ctx.globalAlpha = a * (ghost > 0.5 ? 0.55 : 1)
      edgePath(ctx, pp.x, pp.y, v.x, v.y)
      ctx.lineWidth = h > 0.5 ? 3 : 2.2
      if (ghost > 0.5) ctx.setLineDash([4, 4])
      else ctx.setLineDash([])
      ctx.strokeStyle = h > 0.01 ? rgba(o.hotColor ?? C.redHover, 0.35 + 0.65 * h) : (o.edgeColor ?? rgba(C.soft, 0.32))
      ctx.stroke()
    }
  }
  ctx.restore()
  let newest: string | undefined
  if (!cur.noGlow) {
    for (let i = cur.nodes.length - 1; i >= 0; i--) {
      if (!cur.nodes[i].ghost) {
        newest = cur.nodes[i].id
        break
      }
    }
  }
  let prevNewest: string | undefined
  if (prev && !prev.noGlow) {
    for (let i = prev.nodes.length - 1; i >= 0; i--) {
      if (!prev.nodes[i].ghost) {
        prevNewest = prev.nodes[i].id
        break
      }
    }
  }
  for (const [id, v] of pos) {
    if (v.a <= 0.01) continue
    const glow = (id === newest ? p : 0) + (id === prevNewest ? 1 - p : 0)
    ctx.save()
    ctx.globalAlpha = v.a * lerp(1, 0.55, v.g)
    const up = (v.n.side ?? 'up') === 'up'
    commitNode(ctx, v.x, v.y, {
      hash: v.n.hash,
      r: v.n.r,
      color: v.n.color,
      glow: glow * (v.g > 0.5 ? 0 : 1),
      ghost: v.g,
      ring: v.n.ring,
      msg: v.n.msg,
      inner: v.n.inner,
      t: o.t,
      hashPos: v.n.hashPos ?? (up ? 'below' : 'above'),
    })
    ctx.restore()
  }
  const ps = prev ? slots(prev) : new Map<string, Slot>()
  const cs = slots(cur)
  const keys = new Set<string>([...ps.keys(), ...cs.keys()])
  const order = [...keys].sort((a, b) => (a === 'HEAD' ? 1 : 0) - (b === 'HEAD' ? 1 : 0))
  for (const k of order) {
    const a0 = ps.get(k)
    const b0 = cs.get(k)
    const s = b0 ?? a0
    if (!s) continue
    let x = s.x
    let y = s.y
    let alpha = 1
    if (a0 && b0) {
      x = lerp(a0.x, b0.x, p)
      y = lerp(a0.y, b0.y, p)
      const moved = Math.abs(a0.x - b0.x) + Math.abs(a0.y - b0.y) > 1
      if (moved && k === 'HEAD') y -= Math.sin(Math.PI * p) * 34
      else if (moved) y -= Math.sin(Math.PI * p) * 10
    } else if (b0) {
      alpha = p
      y = b0.y + (1 - p) * (b0.dir === 'down' ? -10 : 10)
    } else if (a0) {
      alpha = 1 - p
    }
    if (alpha <= 0.01) continue
    ctx.save()
    ctx.globalAlpha *= alpha
    if (k === 'HEAD') headTag(ctx, x, y, s.dir, o.t)
    else refTag(ctx, x, y, s.name, s.kind as RefKind, { active: b0 ? b0.active : s.active, pointer: s.dir, color: s.color })
    ctx.restore()
  }
}

export function sceneAt<T>(list: T[], step: number): { prev: T | null; cur: T } {
  const i = Math.max(0, Math.min(list.length - 1, step))
  return { prev: i > 0 ? list[i - 1] : null, cur: list[i] }
}

export function memo<K, V>(fn: (k: K) => V, key: (k: K) => string) {
  let lastKey: string | null = null
  let last: V | null = null
  return (k: K): V => {
    const kk = key(k)
    if (kk !== lastKey || last === null) {
      last = fn(k)
      lastKey = kk
    }
    return last
  }
}
