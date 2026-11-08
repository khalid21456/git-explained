import { useEffect, useRef } from 'react'

export type DrawFn = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void

export function useCanvas(draw: DrawFn) {
  const ref = useRef<HTMLCanvasElement>(null)
  const drawRef = useRef(draw)

  useEffect(() => {
    drawRef.current = draw
  }, [draw])

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let raf = 0
    let visible = true
    let w = 0
    let h = 0
    let dpr = 1

    const resize = () => {
      const r = canvas.getBoundingClientRect()
      dpr = Math.min(window.devicePixelRatio || 1, 2.5)
      w = r.width
      h = r.height
      canvas.width = Math.max(1, Math.round(w * dpr))
      canvas.height = Math.max(1, Math.round(h * dpr))
    }

    const frame = (now: number) => {
      raf = 0
      if (!visible || document.hidden) return
      if (w > 0 && h > 0) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.clearRect(0, 0, w, h)
        drawRef.current(ctx, w, h, now / 1000)
      }
      raf = requestAnimationFrame(frame)
    }

    const start = () => {
      if (!raf && visible && !document.hidden) raf = requestAnimationFrame(frame)
    }

    const ro = new ResizeObserver(() => {
      resize()
      start()
    })
    ro.observe(canvas)

    const io = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting)
      start()
    })
    io.observe(canvas)

    const onVis = () => start()
    document.addEventListener('visibilitychange', onVis)

    resize()
    start()

    return () => {
      ro.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [])

  return ref
}
