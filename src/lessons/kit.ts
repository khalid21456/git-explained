import { C } from '../theme'
import type { Opts, Step } from '../types'
import type { TermLine } from '../canvas/draw'
import type { GNode } from '../canvas/graph'

export const DUR = 7.5

export function step(title: string, detail: string, focus: string[], state: object, extra: Partial<Step> = {}): Step {
  return { title, detail, dur: DUR, color: C.red, focus, state, ...extra }
}

export function at(code: string, needle: string, nth = 1): string {
  const lines = code.split('\n')
  let seen = 0
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes(needle)) {
      seen++
      if (seen === nth) return '@' + (i + 1)
    }
  }
  return needle
}

export function N(id: string, x: number, y: number, hash: string, parents: string[] = [], extra: Partial<GNode> = {}): GNode {
  return { id, x, y, hash, parents, ...extra }
}

export interface Term {
  cmd: string
  out: TermLine[]
  title?: string
}

export const T = (cmd: string, ...out: (string | TermLine)[]): Term => ({
  cmd,
  out: out.map((o) => (typeof o === 'string' ? { s: o } : o)),
})

export const ok = (s: string): TermLine => ({ s, c: C.green })
export const warn = (s: string): TermLine => ({ s, c: C.amber })
export const bad = (s: string): TermLine => ({ s, c: C.coral })
export const hi = (s: string): TermLine => ({ s, c: C.text })
export const soft = (s: string): TermLine => ({ s, c: C.soft })
export const dim = (s: string): TermLine => ({ s, c: C.dim })
export const red = (s: string): TermLine => ({ s, c: C.redHover })

export function optKey(o: Opts) {
  return JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]]))
}

export const OK = C.green
export const WARN = C.amber
