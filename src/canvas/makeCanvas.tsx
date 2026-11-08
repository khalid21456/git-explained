import { useCallback } from 'react'
import type { ComponentType } from 'react'
import type { CanvasProps, Frame } from '../types'
import { useCanvas } from './useCanvas'
import { H, W } from './draw'

export type SceneDraw = (ctx: CanvasRenderingContext2D, f: Frame) => void

export function makeCanvas(draw: SceneDraw): ComponentType<CanvasProps> {
  function LessonCanvas({ clock, opts }: CanvasProps) {
    const paint = useCallback(
      (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => {
        const c = clock.current
        const s = Math.min(w / W, h / H)
        const ox = (w - W * s) / 2
        const oy = (h - H * s) / 2
        ctx.save()
        ctx.translate(ox, oy)
        ctx.scale(s, s)
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        draw(ctx, { step: c.step, local: Math.min(1, Math.max(0, c.local)), opts, t })
        ctx.restore()
      },
      [clock, opts],
    )
    const ref = useCanvas(paint)
    return <canvas ref={ref} className="stage-canvas" />
  }
  return LessonCanvas
}
