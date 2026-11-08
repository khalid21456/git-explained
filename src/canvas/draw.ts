import { C } from '../theme'

export const W = 880
export const H = 500

export type Ctx = CanvasRenderingContext2D

export const FAM = {
  head: '"Space Grotesk", Inter, sans-serif',
  ui: 'Inter, system-ui, sans-serif',
  mono: '"JetBrains Mono", ui-monospace, monospace',
} as const

export type Fam = keyof typeof FAM

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
export const seg = (v: number, a: number, b: number) => clamp((v - a) / (b - a))
export const ph = (v: number, a: number, b: number) => easeInOut(seg(v, a, b))
export const pulse = (t: number, speed = 2.2) => 0.5 + 0.5 * Math.sin(t * speed)

export function rgba(hex: string, a: number) {
  const h = hex.replace('#', '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  const n = parseInt(full, 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
}

export function setFont(ctx: Ctx, size: number, weight = 500, fam: Fam = 'ui') {
  ctx.font = `${weight} ${size}px ${FAM[fam]}`
}

export interface TextOpts {
  size?: number
  weight?: number
  color?: string
  align?: CanvasTextAlign
  base?: CanvasTextBaseline
  fam?: Fam
  alpha?: number
  maxW?: number
}

export function fitText(ctx: Ctx, s: string, maxW: number) {
  if (ctx.measureText(s).width <= maxW) return s
  let t = s
  while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1)
  return t + '…'
}

export function text(ctx: Ctx, s: string, x: number, y: number, o: TextOpts = {}) {
  setFont(ctx, o.size ?? 13, o.weight ?? 500, o.fam ?? 'ui')
  ctx.fillStyle = o.color ?? C.text
  ctx.textAlign = o.align ?? 'left'
  ctx.textBaseline = o.base ?? 'middle'
  const prev = ctx.globalAlpha
  ctx.globalAlpha = prev * (o.alpha ?? 1)
  ctx.fillText(o.maxW ? fitText(ctx, s, o.maxW) : s, x, y)
  ctx.globalAlpha = prev
}

export function measure(ctx: Ctx, s: string, size: number, weight = 500, fam: Fam = 'ui') {
  setFont(ctx, size, weight, fam)
  return ctx.measureText(s).width
}

export function fade(ctx: Ctx, a: number, fn: () => void) {
  if (a <= 0.004) return
  ctx.save()
  ctx.globalAlpha *= Math.min(1, a)
  fn()
  ctx.restore()
}

export function rr(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)))
}

export interface BoxOpts {
  fill?: string
  stroke?: string
  lw?: number
  r?: number
  dash?: number[]
  glow?: string
  blur?: number
}

export function box(ctx: Ctx, x: number, y: number, w: number, h: number, o: BoxOpts = {}) {
  ctx.save()
  rr(ctx, x, y, w, h, o.r ?? 10)
  if (o.glow) {
    ctx.shadowColor = o.glow
    ctx.shadowBlur = o.blur ?? 18
  }
  if (o.fill) {
    ctx.fillStyle = o.fill
    ctx.fill()
  }
  ctx.shadowBlur = 0
  if (o.stroke) {
    ctx.strokeStyle = o.stroke
    ctx.lineWidth = o.lw ?? 1
    if (o.dash) ctx.setLineDash(o.dash)
    ctx.stroke()
  }
  ctx.restore()
}

export function glowDot(ctx: Ctx, x: number, y: number, r: number, color: string, a = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, rgba(color, 0.55 * a))
  g.addColorStop(0.45, rgba(color, 0.18 * a))
  g.addColorStop(1, rgba(color, 0))
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}

export function line(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, lw = 1.5, dash?: number[]) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = lw
  if (dash) ctx.setLineDash(dash)
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
  ctx.restore()
}

export function arrow(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, lw = 1.6, head = 7, dash?: number[]) {
  const a = Math.atan2(y2 - y1, x2 - x1)
  line(ctx, x1, y1, x2 - Math.cos(a) * head * 0.6, y2 - Math.sin(a) * head * 0.6, color, lw, dash)
  ctx.save()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(x2, y2)
  ctx.lineTo(x2 - Math.cos(a - 0.45) * head, y2 - Math.sin(a - 0.45) * head)
  ctx.lineTo(x2 - Math.cos(a + 0.45) * head, y2 - Math.sin(a + 0.45) * head)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

export function curvePoint(x1: number, y1: number, x2: number, y2: number, u: number) {
  if (Math.abs(y1 - y2) < 0.5) return { x: lerp(x1, x2, u), y: lerp(y1, y2, u) }
  const dx = x2 - x1
  const cx1 = x1 + dx * 0.55
  const cx2 = x2 - dx * 0.55
  const m = 1 - u
  return {
    x: m * m * m * x1 + 3 * m * m * u * cx1 + 3 * m * u * u * cx2 + u * u * u * x2,
    y: m * m * m * y1 + 3 * m * m * u * y1 + 3 * m * u * u * y2 + u * u * u * y2,
  }
}

export function edgePath(ctx: Ctx, x1: number, y1: number, x2: number, y2: number) {
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  if (Math.abs(y1 - y2) < 0.5) ctx.lineTo(x2, y2)
  else {
    const dx = x2 - x1
    ctx.bezierCurveTo(x1 + dx * 0.55, y1, x2 - dx * 0.55, y2, x2, y2)
  }
}

export interface CommitOpts {
  hash?: string
  r?: number
  color?: string
  glow?: number
  ghost?: number
  ring?: string
  hashPos?: 'below' | 'above' | 'none'
  msg?: string
  t?: number
  inner?: string
}

export function commitNode(ctx: Ctx, x: number, y: number, o: CommitOpts = {}) {
  const r = o.r ?? 13
  const col = o.color ?? C.red
  const g = o.ghost ?? 0
  const t = o.t ?? 0
  ctx.save()
  if (o.glow && o.glow > 0.01) glowDot(ctx, x, y, r * 3.4, col, o.glow * (0.75 + 0.25 * pulse(t, 2.4)))
  if (o.ring) {
    ctx.strokeStyle = o.ring
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(x, y, r + 6 + pulse(t, 3) * 1.5, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = g > 0.5 ? C.bg : C.surface2
  ctx.fill()
  ctx.lineWidth = 2.4
  if (g > 0.5) {
    ctx.setLineDash([3, 3.2])
    ctx.strokeStyle = rgba(C.muted, 0.9)
  } else ctx.strokeStyle = col
  ctx.stroke()
  ctx.setLineDash([])
  if (o.inner) {
    text(ctx, o.inner, x, y + 0.5, { size: 10, weight: 700, fam: 'mono', align: 'center', color: g > 0.5 ? C.muted : C.text })
  } else {
    ctx.beginPath()
    ctx.arc(x, y, r * 0.36, 0, Math.PI * 2)
    ctx.fillStyle = g > 0.5 ? C.dim : col
    ctx.fill()
  }
  const pos = o.hashPos ?? 'below'
  if (o.hash && pos !== 'none') {
    const hy = pos === 'below' ? y + r + 12 : y - r - 12
    text(ctx, o.hash, x, hy, { size: 11, fam: 'mono', weight: 500, align: 'center', color: g > 0.5 ? C.dim : C.soft })
    if (o.msg) {
      const my = pos === 'below' ? hy + 15 : hy - 15
      text(ctx, o.msg, x, my, { size: 10.5, align: 'center', color: C.muted, maxW: 96 })
    }
  }
  ctx.restore()
}

export type RefKind = 'branch' | 'remote' | 'tag'

export function refSize(ctx: Ctx, name: string, kind: RefKind) {
  const w = measure(ctx, name, 11, 600, 'mono') + (kind === 'tag' ? 24 : 16)
  return { w, h: 19 }
}

export function refTag(
  ctx: Ctx,
  x: number,
  cy: number,
  name: string,
  kind: RefKind,
  o: { active?: boolean; pointer?: 'down' | 'up' | 'none'; color?: string } = {},
) {
  const { w, h } = refSize(ctx, name, kind)
  const left = x - w / 2
  const top = cy - h / 2
  const col = o.color ?? C.red
  ctx.save()
  if (kind === 'branch') {
    rr(ctx, left, top, w, h, 5)
    ctx.fillStyle = o.active ? rgba(col, 0.32) : rgba(col, 0.14)
    ctx.fill()
    ctx.strokeStyle = o.active ? C.redHover : rgba(col, 0.75)
    ctx.lineWidth = 1.2
    ctx.stroke()
  } else if (kind === 'remote') {
    rr(ctx, left, top, w, h, 5)
    ctx.fillStyle = C.surface3
    ctx.fill()
    ctx.setLineDash([3, 2.5])
    ctx.strokeStyle = C.muted
    ctx.lineWidth = 1.1
    ctx.stroke()
    ctx.setLineDash([])
  } else {
    ctx.beginPath()
    ctx.moveTo(left + 8, top)
    ctx.lineTo(left + w, top)
    ctx.lineTo(left + w, top + h)
    ctx.lineTo(left + 8, top + h)
    ctx.lineTo(left, cy)
    ctx.closePath()
    ctx.fillStyle = C.surface4
    ctx.fill()
    ctx.strokeStyle = C.soft
    ctx.lineWidth = 1.1
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(left + 8, cy, 2, 0, Math.PI * 2)
    ctx.fillStyle = C.soft
    ctx.fill()
  }
  const p = o.pointer ?? 'down'
  if (p !== 'none') {
    const py = p === 'down' ? top + h : top
    const d = p === 'down' ? 1 : -1
    ctx.beginPath()
    ctx.moveTo(x - 4, py)
    ctx.lineTo(x + 4, py)
    ctx.lineTo(x, py + 4.5 * d)
    ctx.closePath()
    ctx.fillStyle = kind === 'branch' ? (o.active ? C.redHover : rgba(col, 0.75)) : kind === 'remote' ? C.muted : C.soft
    ctx.fill()
  }
  const tx = kind === 'tag' ? x + 4 : x
  text(ctx, name, tx, cy + 0.5, {
    size: 11,
    weight: 600,
    fam: 'mono',
    align: 'center',
    color: kind === 'remote' ? C.soft : C.text,
  })
  ctx.restore()
  return w
}

export function headTag(ctx: Ctx, x: number, cy: number, dir: 'down' | 'up' = 'down', t = 0) {
  const w = 46
  const h = 19
  ctx.save()
  ctx.shadowColor = C.red
  ctx.shadowBlur = 10 + 6 * pulse(t, 3)
  rr(ctx, x - w / 2, cy - h / 2, w, h, 9.5)
  ctx.fillStyle = C.red
  ctx.fill()
  ctx.shadowBlur = 0
  const d = dir === 'down' ? 1 : -1
  const sy = cy + (h / 2) * d
  ctx.strokeStyle = C.redHover
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(x, sy)
  ctx.lineTo(x, sy + 3 * d)
  ctx.stroke()
  ctx.restore()
  text(ctx, 'HEAD', x, cy + 0.5, { size: 10.5, weight: 800, fam: 'mono', align: 'center', color: '#fff' })
}

export type FileStatus = 'untracked' | 'modified' | 'staged' | 'clean' | 'conflict' | 'deleted' | 'new'

export const STATUS_COLOR: Record<FileStatus, string> = {
  untracked: C.muted,
  modified: C.redHover,
  staged: C.green,
  clean: C.dim,
  conflict: C.amber,
  deleted: C.coral,
  new: C.green,
}

export function fileIcon(
  ctx: Ctx,
  x: number,
  y: number,
  name: string,
  status: FileStatus,
  o: { scale?: number; label?: boolean; t?: number; nameColor?: string } = {},
) {
  const s = o.scale ?? 1
  const w = 30 * s
  const h = 38 * s
  const left = x - w / 2
  const top = y - h / 2
  const fold = 9 * s
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(left + 4 * s, top)
  ctx.lineTo(left + w - fold, top)
  ctx.lineTo(left + w, top + fold)
  ctx.lineTo(left + w, top + h - 4 * s)
  ctx.quadraticCurveTo(left + w, top + h, left + w - 4 * s, top + h)
  ctx.lineTo(left + 4 * s, top + h)
  ctx.quadraticCurveTo(left, top + h, left, top + h - 4 * s)
  ctx.lineTo(left, top + 4 * s)
  ctx.quadraticCurveTo(left, top, left + 4 * s, top)
  ctx.closePath()
  ctx.fillStyle = status === 'clean' ? C.surface3 : C.surface4
  ctx.fill()
  ctx.strokeStyle = status === 'conflict' ? C.amber : status === 'clean' ? C.line : rgba(C.soft, 0.7)
  ctx.lineWidth = 1.3
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(left + w - fold, top)
  ctx.lineTo(left + w - fold, top + fold)
  ctx.lineTo(left + w, top + fold)
  ctx.strokeStyle = rgba(C.soft, 0.5)
  ctx.stroke()
  ctx.strokeStyle = status === 'clean' ? C.line : rgba(C.soft, 0.35)
  ctx.lineWidth = 1.6 * s
  for (let i = 0; i < 4; i++) {
    const ly = top + 14 * s + i * 6 * s
    const lw = i === 3 ? 10 * s : 18 * s
    ctx.beginPath()
    ctx.moveTo(left + 6 * s, ly)
    ctx.lineTo(left + 6 * s + lw, ly)
    ctx.stroke()
  }
  if (status !== 'clean') {
    const col = STATUS_COLOR[status]
    if (status === 'conflict' || status === 'staged') glowDot(ctx, left + 2 * s, top + 2 * s, 12 * s, col, 0.6 + 0.4 * pulse(o.t ?? 0, 4))
    ctx.beginPath()
    ctx.arc(left + 2 * s, top + 2 * s, 5 * s, 0, Math.PI * 2)
    ctx.fillStyle = col
    ctx.fill()
    ctx.strokeStyle = C.bg
    ctx.lineWidth = 2
    ctx.stroke()
  }
  ctx.restore()
  if (o.label !== false) {
    text(ctx, name, x, top + h + 11 * s, {
      size: 10.5 * Math.max(0.85, s),
      fam: 'mono',
      align: 'center',
      color: o.nameColor ?? (status === 'clean' ? C.muted : C.soft),
    })
  }
}

export function zoneFrame(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  sub: string,
  o: { active?: number; t?: number } = {},
) {
  const a = o.active ?? 0
  box(ctx, x, y, w, h, {
    fill: rgba(C.surface1, 0.92),
    stroke: a > 0.01 ? rgba(C.red, 0.35 + 0.45 * a) : C.line,
    lw: 1.2,
    r: 14,
    glow: a > 0.01 ? rgba(C.red, 0.35 * a) : undefined,
    blur: 24,
  })
  text(ctx, title, x + 16, y + 22, { size: 15, weight: 700, fam: 'head', color: C.text })
  text(ctx, sub, x + 16, y + 41, { size: 10.5, fam: 'mono', color: C.muted })
}

export function desk(ctx: Ctx, x: number, y: number, w: number) {
  ctx.save()
  const top = y
  ctx.fillStyle = C.surface4
  rr(ctx, x, top, w, 10, 4)
  ctx.fill()
  ctx.fillStyle = C.surface3
  ctx.fillRect(x + 6, top + 10, w - 12, 8)
  ctx.strokeStyle = C.line
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.moveTo(x + 20, top + 18)
  ctx.lineTo(x + 20, top + 52)
  ctx.moveTo(x + w - 20, top + 18)
  ctx.lineTo(x + w - 20, top + 52)
  ctx.stroke()
  ctx.fillStyle = C.surface3
  rr(ctx, x + w - 78, top + 18, 50, 26, 3)
  ctx.fill()
  ctx.strokeStyle = C.dim
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(x + w - 62, top + 31)
  ctx.lineTo(x + w - 44, top + 31)
  ctx.stroke()
  ctx.restore()
}

export function tray(ctx: Ctx, cx: number, y: number, w: number) {
  ctx.save()
  const h = 30
  ctx.beginPath()
  ctx.moveTo(cx - w / 2, y)
  ctx.lineTo(cx + w / 2, y)
  ctx.lineTo(cx + w / 2 - 14, y + h)
  ctx.lineTo(cx - w / 2 + 14, y + h)
  ctx.closePath()
  const g = ctx.createLinearGradient(0, y, 0, y + h)
  g.addColorStop(0, C.surface4)
  g.addColorStop(1, C.surface3)
  ctx.fillStyle = g
  ctx.fill()
  ctx.strokeStyle = rgba(C.soft, 0.35)
  ctx.lineWidth = 1.3
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(cx - w / 2 + 6, y + 5)
  ctx.lineTo(cx + w / 2 - 6, y + 5)
  ctx.strokeStyle = rgba(C.soft, 0.18)
  ctx.stroke()
  text(ctx, 'INDEX', cx, y + 19, { size: 9.5, weight: 700, fam: 'mono', align: 'center', color: C.dim })
  ctx.restore()
}

export function vault(ctx: Ctx, cx: number, cy: number, r: number, t: number, spin = 0) {
  ctx.save()
  ctx.fillStyle = C.surface3
  rr(ctx, cx - r - 14, cy - r - 14, (r + 14) * 2, (r + 14) * 2, 12)
  ctx.fill()
  ctx.strokeStyle = C.line
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.fillStyle = C.surface4
  ctx.fillRect(cx - r - 20, cy - r * 0.6, 8, 14)
  ctx.fillRect(cx - r - 20, cy + r * 0.6 - 14, 8, 14)
  ctx.beginPath()
  ctx.arc(cx, cy, r, 0, Math.PI * 2)
  ctx.fillStyle = C.surface2
  ctx.fill()
  ctx.strokeStyle = rgba(C.red, 0.7)
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.7, 0, Math.PI * 2)
  ctx.strokeStyle = C.line
  ctx.lineWidth = 2
  ctx.stroke()
  const a0 = spin * Math.PI * 2 + t * 0.15
  ctx.strokeStyle = rgba(C.soft, 0.6)
  ctx.lineWidth = 3
  for (let i = 0; i < 3; i++) {
    const a = a0 + (i * Math.PI * 2) / 3
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(a) * r * 0.18, cy + Math.sin(a) * r * 0.18)
    ctx.lineTo(cx + Math.cos(a) * r * 0.58, cy + Math.sin(a) * r * 0.58)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(cx, cy, r * 0.18, 0, Math.PI * 2)
  ctx.fillStyle = C.red
  ctx.fill()
  ctx.restore()
}

export function shelf(ctx: Ctx, x: number, y: number, w: number) {
  ctx.save()
  ctx.fillStyle = C.surface4
  rr(ctx, x, y, w, 8, 3)
  ctx.fill()
  ctx.strokeStyle = C.line
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(x + 18, y + 8)
  ctx.lineTo(x + 18, y + 26)
  ctx.lineTo(x + 34, y + 8)
  ctx.moveTo(x + w - 18, y + 8)
  ctx.lineTo(x + w - 18, y + 26)
  ctx.lineTo(x + w - 34, y + 8)
  ctx.stroke()
  ctx.restore()
}

export function cloud(ctx: Ctx, cx: number, cy: number, w: number, h: number, o: { glow?: number; stroke?: string } = {}) {
  ctx.save()
  const s = w / 200
  const v = h / 110
  ctx.beginPath()
  ctx.moveTo(cx - 80 * s, cy + 40 * v)
  ctx.bezierCurveTo(cx - 112 * s, cy + 40 * v, cx - 112 * s, cy - 6 * v, cx - 78 * s, cy - 4 * v)
  ctx.bezierCurveTo(cx - 78 * s, cy - 46 * v, cx - 26 * s, cy - 58 * v, cx - 6 * s, cy - 30 * v)
  ctx.bezierCurveTo(cx + 14 * s, cy - 66 * v, cx + 74 * s, cy - 54 * v, cx + 74 * s, cy - 12 * v)
  ctx.bezierCurveTo(cx + 112 * s, cy - 12 * v, cx + 112 * s, cy + 40 * v, cx + 80 * s, cy + 40 * v)
  ctx.closePath()
  if (o.glow) {
    ctx.shadowColor = rgba(C.red, 0.5 * o.glow)
    ctx.shadowBlur = 30
  }
  ctx.fillStyle = rgba(C.surface2, 0.95)
  ctx.fill()
  ctx.shadowBlur = 0
  ctx.strokeStyle = o.stroke ?? rgba(C.soft, 0.4)
  ctx.lineWidth = 1.6
  ctx.stroke()
  ctx.restore()
}

export function laptop(ctx: Ctx, cx: number, cy: number, w: number, h: number) {
  ctx.save()
  box(ctx, cx - w / 2, cy - h / 2, w, h, { fill: rgba(C.surface2, 0.95), stroke: rgba(C.soft, 0.35), lw: 1.4, r: 10 })
  ctx.fillStyle = C.surface4
  ctx.beginPath()
  ctx.moveTo(cx - w / 2 - 18, cy + h / 2)
  ctx.lineTo(cx + w / 2 + 18, cy + h / 2)
  ctx.lineTo(cx + w / 2 + 8, cy + h / 2 + 10)
  ctx.lineTo(cx - w / 2 - 8, cy + h / 2 + 10)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

export function person(ctx: Ctx, x: number, y: number, name: string, o: { color?: string; t?: number; active?: number } = {}) {
  const col = o.color ?? C.soft
  ctx.save()
  if (o.active) glowDot(ctx, x, y, 34, C.red, o.active * (0.6 + 0.4 * pulse(o.t ?? 0)))
  ctx.beginPath()
  ctx.arc(x, y + 18, 18, Math.PI * 1.08, Math.PI * 1.92)
  ctx.closePath()
  ctx.fillStyle = rgba(col, 0.22)
  ctx.fill()
  ctx.strokeStyle = col
  ctx.lineWidth = 1.6
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(x, y - 7, 8, 0, Math.PI * 2)
  ctx.fillStyle = C.surface3
  ctx.fill()
  ctx.stroke()
  ctx.restore()
  text(ctx, name, x, y + 20, { size: 11, weight: 600, align: 'center', color: C.soft })
}

export function packet(ctx: Ctx, x: number, y: number, label: string, t: number, color: string = C.red) {
  ctx.save()
  glowDot(ctx, x, y, 26, color, 0.8 + 0.2 * pulse(t, 6))
  const w = Math.max(30, measure(ctx, label, 10, 700, 'mono') + 14)
  box(ctx, x - w / 2, y - 10, w, 20, { fill: C.surface4, stroke: color, lw: 1.4, r: 6 })
  text(ctx, label, x, y + 0.5, { size: 10, weight: 700, fam: 'mono', align: 'center', color: C.text })
  ctx.restore()
}

export function check(ctx: Ctx, x: number, y: number, s: number, color: string = C.green) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(2, s * 0.22)
  ctx.beginPath()
  ctx.moveTo(x - s * 0.45, y)
  ctx.lineTo(x - s * 0.12, y + s * 0.32)
  ctx.lineTo(x + s * 0.48, y - s * 0.36)
  ctx.stroke()
  ctx.restore()
}

export function cross(ctx: Ctx, x: number, y: number, s: number, color: string = C.coral) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = Math.max(2, s * 0.22)
  ctx.beginPath()
  ctx.moveTo(x - s * 0.38, y - s * 0.38)
  ctx.lineTo(x + s * 0.38, y + s * 0.38)
  ctx.moveTo(x + s * 0.38, y - s * 0.38)
  ctx.lineTo(x - s * 0.38, y + s * 0.38)
  ctx.stroke()
  ctx.restore()
}

export function badge(ctx: Ctx, x: number, y: number, label: string, color: string, o: { align?: 'left' | 'center' | 'right'; solid?: boolean } = {}) {
  const w = measure(ctx, label, 10.5, 700, 'mono') + 14
  const h = 19
  const left = o.align === 'left' ? x : o.align === 'right' ? x - w : x - w / 2
  box(ctx, left, y - h / 2, w, h, { fill: o.solid ? color : rgba(color, 0.14), stroke: rgba(color, 0.7), r: 9.5 })
  text(ctx, label, left + w / 2, y + 0.5, { size: 10.5, weight: 700, fam: 'mono', align: 'center', color: o.solid ? C.bg : color })
  return w
}

export interface TermLine {
  s: string
  c?: string
}

export function terminal(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  cmd: string,
  out: TermLine[],
  local: number,
  o: { title?: string; t?: number; start?: number } = {},
) {
  box(ctx, x, y, w, h, { fill: rgba(C.code, 0.96), stroke: C.line, r: 10 })
  ctx.save()
  for (let i = 0; i < 3; i++) {
    ctx.beginPath()
    ctx.arc(x + 14 + i * 12, y + 13, 3.6, 0, Math.PI * 2)
    ctx.fillStyle = i === 0 ? rgba(C.red, 0.8) : C.surface4
    ctx.fill()
  }
  ctx.restore()
  text(ctx, o.title ?? 'terminal', x + w / 2, y + 13, { size: 10, fam: 'mono', align: 'center', color: C.dim })
  const st = o.start ?? 0.04
  const typed = seg(local, st, st + 0.18)
  const lh = 17
  let ly = y + 36
  if (cmd) {
    const n = Math.floor(cmd.length * typed)
    text(ctx, '$', x + 14, ly, { size: 11.5, fam: 'mono', weight: 700, color: C.red })
    text(ctx, cmd.slice(0, n), x + 28, ly, { size: 11.5, fam: 'mono', color: C.text, maxW: w - 40 })
    if (typed < 1 && Math.floor((o.t ?? 0) * 3) % 2 === 0) {
      const cw = measure(ctx, cmd.slice(0, n), 11.5, 500, 'mono')
      ctx.fillStyle = C.soft
      ctx.fillRect(x + 29 + cw, ly - 7, 7, 14)
    }
    ly += lh + 2
  }
  const show = seg(local, st + 0.2, st + 0.32)
  out.forEach((l, i) => {
    const a = clamp(show * out.length - i)
    if (a <= 0 || ly + i * lh > y + h - 6) return
    text(ctx, l.s, x + 14, ly + i * lh, { size: 11, fam: 'mono', color: l.c ?? C.muted, alpha: a, maxW: w - 28 })
  })
}

export interface DiffLine {
  t: '+' | '-' | ' '
  s: string
}

export function diffBlock(ctx: Ctx, x: number, y: number, w: number, lines: DiffLine[], o: { title?: string; reveal?: number } = {}) {
  const lh = 19
  const head = o.title ? 24 : 0
  const h = head + lines.length * lh + 10
  box(ctx, x, y, w, h, { fill: rgba(C.code, 0.96), stroke: C.line, r: 9 })
  if (o.title) text(ctx, o.title, x + 12, y + 13, { size: 10.5, fam: 'mono', color: C.muted, maxW: w - 24 })
  const rev = o.reveal ?? 1
  lines.forEach((l, i) => {
    const a = clamp(rev * lines.length - i)
    if (a <= 0) return
    const ly = y + head + 5 + i * lh
    const col = l.t === '+' ? C.green : l.t === '-' ? C.coral : C.muted
    fade(ctx, a, () => {
      if (l.t !== ' ') {
        ctx.fillStyle = rgba(col, 0.1)
        ctx.fillRect(x + 1, ly, w - 2, lh)
      }
      text(ctx, l.t === ' ' ? '' : l.t === '-' ? '−' : '+', x + 12, ly + lh / 2, { size: 12, fam: 'mono', weight: 700, color: col })
      text(ctx, l.s, x + 28, ly + lh / 2, { size: 11, fam: 'mono', color: l.t === ' ' ? C.soft : col, maxW: w - 38 })
    })
  })
  return h
}

export function caption(ctx: Ctx, x: number, y: number, s: string, o: TextOpts = {}) {
  text(ctx, s, x, y, { size: 12, color: C.muted, ...o })
}

export function along(x1: number, y1: number, x2: number, y2: number, u: number, arc = 0) {
  return { x: lerp(x1, x2, u), y: lerp(y1, y2, u) - Math.sin(Math.PI * u) * arc }
}
