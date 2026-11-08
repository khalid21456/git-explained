import { C } from '../theme'
import type { Ctx, FileStatus } from './draw'
import { box, clamp, desk, fade, fileIcon, glowDot, lerp, rgba, shelf, text, tray, vault, zoneFrame } from './draw'

export type ZoneId = 'wd' | 'stage' | 'repo' | 'stash'

export interface AFile {
  id: string
  name: string
  status: FileStatus
  zone: ZoneId
  slot: number
  from?: string
}

export interface ACommit {
  hash: string
  msg: string
}

export interface AScene {
  files: AFile[]
  commits: ACommit[]
  active?: ZoneId[]
  stash?: string[]
  note?: string
}

export interface ZoneRect {
  id: ZoneId
  x: number
  y: number
  w: number
  h: number
}

const META: Record<ZoneId, { title: string; sub: string }> = {
  wd: { title: 'Working directory', sub: 'your desk' },
  stage: { title: 'Staging area', sub: 'the tray (index)' },
  repo: { title: 'Repository', sub: 'the vault (.git)' },
  stash: { title: 'Stash', sub: 'the shelf' },
}

export function zoneLayout(ids: ZoneId[], x: number, y: number, w: number, h: number, gap = 16): ZoneRect[] {
  const zw = (w - gap * (ids.length - 1)) / ids.length
  return ids.map((id, i) => ({ id, x: x + i * (zw + gap), y, w: zw, h }))
}

function zoneOf(layout: ZoneRect[], id: ZoneId) {
  return layout.find((z) => z.id === id) ?? layout[0]
}

export function filePos(layout: ZoneRect[], f: AFile) {
  const z = zoneOf(layout, f.zone)
  const perRow = z.w >= 240 ? 3 : 2
  const sp = z.w >= 240 ? 74 : 76
  const col = f.slot % perRow
  const row = Math.floor(f.slot / perRow)
  const rowW = (perRow - 1) * sp
  const cx = z.x + z.w / 2 - rowW / 2 + col * sp
  if (f.zone === 'wd') return { x: cx, y: z.y + z.h - 98 - row * 66, s: 1 }
  if (f.zone === 'stage') return { x: cx, y: z.y + z.h - 102 - row * 62, s: 1 }
  if (f.zone === 'stash') return { x: cx, y: z.y + z.h - 112 - row * 64, s: 0.92 }
  return { x: z.x + z.w / 2, y: z.y + 118, s: 0.4 }
}

export function drawZones(ctx: Ctx, layout: ZoneRect[], prev: AScene | null, cur: AScene, p: number, t: number) {
  for (const z of layout) {
    const wasActive = prev?.active?.includes(z.id) ? 1 : 0
    const isActive = cur.active?.includes(z.id) ? 1 : 0
    const a = lerp(wasActive, isActive, p)
    const m = META[z.id]
    zoneFrame(ctx, z.x, z.y, z.w, z.h, m.title, m.sub, { active: a, t })
    const cx = z.x + z.w / 2
    if (z.id === 'wd') desk(ctx, z.x + 14, z.y + z.h - 62, z.w - 28)
    if (z.id === 'stage') tray(ctx, cx, z.y + z.h - 70, Math.min(z.w - 36, 210))
    if (z.id === 'stash') shelf(ctx, z.x + 14, z.y + z.h - 76, z.w - 28)
    if (z.id === 'repo') {
      const spin = cur.commits.length !== (prev?.commits.length ?? cur.commits.length) ? p : 0
      vault(ctx, cx, z.y + 118, Math.min(48, z.w * 0.2), t, spin)
      drawCommitList(ctx, z, prev, cur, p, t)
    }
  }
}

function drawCommitList(ctx: Ctx, z: ZoneRect, prev: AScene | null, cur: AScene, p: number, t: number) {
  const top = z.y + 192
  const lh = 22
  const max = Math.max(1, Math.floor((z.y + z.h - 14 - top) / lh))
  const list = [...cur.commits].reverse().slice(0, max)
  const prevLen = prev ? prev.commits.length : cur.commits.length
  const added = cur.commits.length - prevLen
  list.forEach((c, i) => {
    const isNew = added > 0 && i < added
    const a = isNew ? clamp(p * 1.6 - 0.3) : 1
    const shift = added > 0 && !isNew ? (1 - p) * -lh * added : 0
    const y = top + i * lh + shift + (isNew ? (1 - a) * -8 : 0)
    fade(ctx, a, () => {
      if (i === 0) {
        box(ctx, z.x + 12, y - 9, z.w - 24, 19, { fill: rgba(C.red, 0.12), stroke: rgba(C.red, 0.4), r: 6 })
        glowDot(ctx, z.x + 24, y, 12, C.red, 0.5 + 0.3 * Math.sin(t * 2.4))
      }
      ctx.beginPath()
      ctx.arc(z.x + 24, y, 4, 0, Math.PI * 2)
      ctx.fillStyle = i === 0 ? C.red : C.dim
      ctx.fill()
      text(ctx, c.hash, z.x + 34, y + 0.5, { size: 10.5, fam: 'mono', weight: 600, color: i === 0 ? C.text : C.soft })
      text(ctx, c.msg, z.x + 92, y + 0.5, { size: 10.5, color: C.muted, maxW: z.w - 108 })
    })
  })
}

export function drawFiles(ctx: Ctx, layout: ZoneRect[], prev: AScene | null, cur: AScene, p: number, t: number) {
  const pm = new Map<string, AFile>()
  prev?.files.forEach((f) => pm.set(f.id, f))
  const items: { f: AFile; x: number; y: number; s: number; a: number; status: FileStatus }[] = []
  for (const f of cur.files) {
    const o = pm.get(f.id)
    const b = filePos(layout, f)
    if (o) {
      const a0 = filePos(layout, o)
      const moved = Math.abs(a0.x - b.x) + Math.abs(a0.y - b.y) > 1
      const arc = moved ? Math.sin(Math.PI * p) * (o.zone !== f.zone ? 70 : 16) : 0
      const absorbing = f.zone === 'repo'
      items.push({
        f,
        x: lerp(a0.x, b.x, p),
        y: lerp(a0.y, b.y, p) - arc,
        s: lerp(a0.s, b.s, p),
        a: absorbing ? 1 - clamp((p - 0.7) / 0.3) : 1,
        status: p > 0.5 ? f.status : o.status,
      })
    } else {
      const src = f.from ? pm.get(f.from) : undefined
      if (src) {
        const a0 = filePos(layout, src)
        items.push({
          f,
          x: lerp(a0.x, b.x, p),
          y: lerp(a0.y, b.y, p) - Math.sin(Math.PI * p) * 70,
          s: lerp(a0.s, b.s, p),
          a: f.zone === 'repo' ? 1 - clamp((p - 0.7) / 0.3) : clamp(p * 3),
          status: f.status,
        })
      } else if (f.zone !== 'repo') {
        items.push({ f, x: b.x, y: b.y - (1 - p) * 14, s: b.s, a: p, status: f.status })
      }
    }
  }
  if (prev) {
    for (const o of prev.files) {
      if (cur.files.some((f) => f.id === o.id) || o.zone === 'repo') continue
      const a0 = filePos(layout, o)
      items.push({ f: o, x: a0.x, y: a0.y + p * 10, s: a0.s, a: 1 - p, status: o.status })
    }
  }
  items.sort((u, v) => (u.f.zone === 'repo' ? 1 : 0) - (v.f.zone === 'repo' ? 1 : 0))
  for (const it of items) {
    fade(ctx, it.a, () => fileIcon(ctx, it.x, it.y, it.f.name, it.status, { scale: it.s, t, label: it.s > 0.7 }))
  }
}

export function drawStash(ctx: Ctx, z: ZoneRect, prev: AScene | null, cur: AScene, p: number) {
  const list = cur.stash ?? []
  const before = prev?.stash ?? list
  const y0 = z.y + 62
  const all = list.length >= before.length ? list : before
  all.forEach((s, i) => {
    const inCur = i < list.length
    const inPrev = i < before.length
    const a = inCur && inPrev ? 1 : inCur ? p : 1 - p
    fade(ctx, a, () => {
      box(ctx, z.x + 14, y0 + i * 26, z.w - 28, 21, { fill: rgba(C.red, 0.1), stroke: rgba(C.red, 0.45), r: 6 })
      text(ctx, s, z.x + 24, y0 + i * 26 + 11, { size: 10.5, fam: 'mono', color: C.text, maxW: z.w - 48 })
    })
  })
}
