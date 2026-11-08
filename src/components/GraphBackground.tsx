import { useEffect, useRef } from 'react'
import { Application, Graphics } from 'pixi.js'

interface Node {
  x: number
  lane: number
  red: boolean
  r: number
}

interface Edge {
  a: Node
  b: Node
  red: boolean
}

interface Pulse {
  e: Edge
  u: number
  speed: number
}

const RED = 0xe00000
const RED_HI = 0xff2a2a
const GREY = 0x4a4568
const GREY_HI = 0x8a86a6

export default function GraphBackground() {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = host.current
    if (!el) return
    let disposed = false
    let ready = false
    const app = new Application()
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    app
      .init({
        resizeTo: el,
        backgroundAlpha: 0,
        antialias: true,
        autoDensity: true,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
      })
      .then(() => {
        if (disposed) {
          app.destroy(true, { children: true })
          return
        }
        ready = true
        el.appendChild(app.canvas)

        const edgesG = new Graphics()
        const nodesG = new Graphics()
        const pulseG = new Graphics()
        pulseG.blendMode = 'add'
        app.stage.addChild(edgesG, nodesG, pulseG)

        const LANES = 9
        const SPACING = 96
        const laneActive: boolean[] = Array.from({ length: LANES }, (_, i) => i === 4 || Math.random() < 0.45)
        const laneRed: boolean[] = Array.from({ length: LANES }, (_, i) => i === 4 || Math.random() < 0.22)
        const laneLast: (Node | null)[] = Array.from({ length: LANES }, () => null)
        let nodes: Node[] = []
        let edges: Edge[] = []
        let pulses: Pulse[] = []
        let cursor = 0
        let offset = 0
        let time = 0
        let spawn = 0

        const laneY = (lane: number) => {
          const h = app.screen.height
          return h * 0.06 + (lane / (LANES - 1)) * h * 0.88 + Math.sin(time * 0.25 + lane * 1.7) * 10
        }

        const addColumn = () => {
          const x = cursor
          cursor += SPACING * (0.8 + Math.random() * 0.4)
          const made: (Node | null)[] = Array.from({ length: LANES }, () => null)
          for (let l = 0; l < LANES; l++) {
            if (!laneActive[l]) continue
            if (l !== 4 && Math.random() < 0.2) continue
            const n: Node = { x: x + (Math.random() - 0.5) * 18, lane: l, red: laneRed[l], r: l === 4 ? 4.2 : 3.2 + Math.random() }
            nodes.push(n)
            made[l] = n
            const last = laneLast[l]
            if (last) edges.push({ a: last, b: n, red: laneRed[l] })
            laneLast[l] = n
          }
          for (let l = 0; l < LANES; l++) {
            if (laneActive[l] || Math.random() > 0.1) continue
            const src = [l - 1, l + 1, l - 2, l + 2].find((s) => s >= 0 && s < LANES && laneActive[s] && laneLast[s])
            if (src === undefined) continue
            laneActive[l] = true
            laneRed[l] = Math.random() < 0.25
            laneLast[l] = laneLast[src]
          }
          for (let l = 0; l < LANES; l++) {
            if (l === 4 || !laneActive[l] || Math.random() > 0.07) continue
            const dst = [l - 1, l + 1, l - 2, l + 2].find((s) => s >= 0 && s < LANES && laneActive[s] && made[s])
            const last = laneLast[l]
            if (dst === undefined || !last) continue
            const target = made[dst]
            if (target && target !== last && target.x > last.x) edges.push({ a: last, b: target, red: laneRed[l] && laneRed[dst] })
            laneActive[l] = false
            laneLast[l] = null
          }
        }

        while (cursor < app.screen.width + SPACING * 2) addColumn()

        const curve = (g: Graphics, ax: number, ay: number, bx: number, by: number) => {
          g.moveTo(ax, ay)
          if (Math.abs(ay - by) < 1) g.lineTo(bx, by)
          else {
            const dx = bx - ax
            g.bezierCurveTo(ax + dx * 0.55, ay, bx - dx * 0.55, by, bx, by)
          }
        }

        const pointOn = (e: Edge, u: number) => {
          const ax = e.a.x - offset
          const bx = e.b.x - offset
          const ay = laneY(e.a.lane)
          const by = laneY(e.b.lane)
          if (Math.abs(ay - by) < 1) return { x: ax + (bx - ax) * u, y: ay }
          const dx = bx - ax
          const c1 = ax + dx * 0.55
          const c2 = bx - dx * 0.55
          const m = 1 - u
          return {
            x: m * m * m * ax + 3 * m * m * u * c1 + 3 * m * u * u * c2 + u * u * u * bx,
            y: m * m * m * ay + 3 * m * m * u * ay + 3 * m * u * u * by + u * u * u * by,
          }
        }

        app.ticker.add((ticker) => {
          const dt = Math.min(0.05, ticker.deltaMS / 1000)
          time += dt
          offset += dt * (reduced ? 0 : 16)
          while (cursor - offset < app.screen.width + SPACING * 2) addColumn()
          nodes = nodes.filter((n) => n.x - offset > -SPACING * 2)
          edges = edges.filter((e) => e.b.x - offset > -SPACING * 2)

          spawn -= dt
          if (spawn <= 0 && edges.length && !reduced) {
            spawn = 0.18 + Math.random() * 0.3
            const e = edges[Math.floor(Math.random() * edges.length)]
            pulses.push({ e, u: 0, speed: 0.5 + Math.random() * 0.6 })
          }
          pulses = pulses.filter((p) => p.u < 1 && edges.includes(p.e))

          edgesG.clear()
          for (const e of edges) curve(edgesG, e.a.x - offset, laneY(e.a.lane), e.b.x - offset, laneY(e.b.lane))
          edgesG.stroke({ width: 1.3, color: GREY, alpha: 0.42 })
          for (const e of edges) {
            if (!e.red) continue
            curve(edgesG, e.a.x - offset, laneY(e.a.lane), e.b.x - offset, laneY(e.b.lane))
          }
          edgesG.stroke({ width: 1.6, color: RED, alpha: 0.38 })

          nodesG.clear()
          for (const n of nodes) {
            const x = n.x - offset
            const y = laneY(n.lane)
            nodesG.circle(x, y, n.r + 2.2).fill({ color: 0x080616, alpha: 1 })
            nodesG.circle(x, y, n.r).stroke({ width: 1.6, color: n.red ? RED : GREY_HI, alpha: n.red ? 0.8 : 0.45 })
          }

          pulseG.clear()
          for (const p of pulses) {
            p.u += dt * p.speed
            const pt = pointOn(p.e, Math.min(1, p.u))
            const a = Math.sin(Math.PI * Math.min(1, p.u))
            const col = p.e.red ? RED_HI : 0xc9c5e0
            pulseG.circle(pt.x, pt.y, 9).fill({ color: col, alpha: 0.1 * a })
            pulseG.circle(pt.x, pt.y, 4.5).fill({ color: col, alpha: 0.28 * a })
            pulseG.circle(pt.x, pt.y, 1.8).fill({ color: 0xffffff, alpha: 0.85 * a })
          }
        })
      })

    return () => {
      disposed = true
      if (ready) app.destroy(true, { children: true })
    }
  }, [])

  return <div ref={host} className="home-bg" aria-hidden="true" />
}
