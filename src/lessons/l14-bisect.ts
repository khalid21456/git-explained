import { C } from '../theme'
import type { Built, Lesson } from '../types'
import { makeCanvas } from '../canvas/makeCanvas'
import { badge, box, fade, lerp, ph, rgba, terminal, text } from '../canvas/draw'
import { drawGraph, EMPTY, sceneAt } from '../canvas/graph'
import type { GNode, GScene } from '../canvas/graph'
import { N, T, bad, hi, ok, step, warn } from './kit'
import type { Term } from './kit'

const CODE = `npm test
git bisect start
git bisect bad
git bisect good v2.1.0
npm test
git bisect good
npm test
git bisect bad
npm test
git bisect bad
git bisect reset`

const Y = 166
const HS = ['3a8f2d1', 'b04e7c9', 'd15a3f8', '8f6c2e0', '5c0e7b2', '6e4b9f1', '7a1d3c8', '2d9f5a6', 'e3c8b7d']
const X = (i: number) => 70 + i * 92
const nd = (i: number, extra: Partial<GNode> = {}): GNode => N('c' + i, X(i), Y, HS[i], i ? ['c' + (i - 1)] : [], extra)

type Mark = 'good' | 'bad' | 'test' | 'pass' | 'fail' | ''
interface Frame {
  marks: Mark[]
  head: number | null
  range: [number, number] | null
  suspects: number
}
const E = (): Mark[] => Array(9).fill('')
const fr = (fill: [number, number, Mark][], head: number | null, range: [number, number] | null, suspects: number): Frame => {
  const m = E()
  fill.forEach(([a, b, k]) => {
    for (let i = a; i <= b; i++) m[i] = k
  })
  return { marks: m, head, range, suspects }
}
const FR: Frame[] = [
  fr([[0, 0, 'pass'], [8, 8, 'fail']], null, null, 9),
  fr([[0, 0, 'good'], [8, 8, 'bad'], [4, 4, 'test']], 4, [1, 8], 8),
  fr([[0, 0, 'good'], [8, 8, 'bad'], [4, 4, 'pass']], 4, [1, 8], 8),
  fr([[0, 4, 'good'], [8, 8, 'bad'], [6, 6, 'test']], 6, [5, 8], 4),
  fr([[0, 4, 'good'], [8, 8, 'bad'], [6, 6, 'fail']], 6, [5, 8], 4),
  fr([[0, 4, 'good'], [6, 8, 'bad'], [5, 5, 'test']], 5, [5, 6], 2),
  fr([[0, 4, 'good'], [5, 8, 'bad']], 5, [5, 5], 1),
  fr([], null, null, 1),
]

const SC: GScene[] = FR.map((f, s) => {
  const nodes = [...Array(9).keys()].map((i) => {
    const m = f.marks[i]
    const found = (s === 6 || s === 7) && i === 5
    return nd(i, {
      ring: found ? C.redHover : m === 'test' ? C.amber : undefined,
      color: m === 'good' ? C.green : m === 'bad' ? C.coral : C.red,
    })
  })
  return {
    nodes,
    refs: [
      { name: 'v2.1.0', at: 'c0', kind: 'tag' as const },
      { name: 'main', at: 'c8' },
    ],
    head: f.head === null ? 'main' : undefined,
    detached: f.head === null ? undefined : 'c' + f.head,
    noGlow: true,
  }
})

const FULL = (h: string) => h + 'd2c8a7e3b5f0a9c1d4e6b8a2f3c5d7e9b'.slice(0, 33)
const TERMS: Term[] = [
  T('npm test', bad('✕ checkout total › expected 19.99, received 1999'), bad('Tests: 1 failed, 41 passed, 42 total')),
  T('git bisect good v2.1.0', 'Bisecting: 3 revisions left to test after this (roughly 2 steps)', hi(`[${FULL('5c0e7b2')}] Refactor price formatting`)),
  T('npm test', ok('Tests: 42 passed, 42 total')),
  T('git bisect good', 'Bisecting: 1 revision left to test after this (roughly 1 step)', hi(`[${FULL('7a1d3c8')}] Use cents for totals`)),
  T('npm test', bad('✕ checkout total › expected 19.99, received 1999'), bad('Tests: 1 failed, 41 passed, 42 total')),
  T('git bisect bad', 'Bisecting: 0 revisions left to test after this (roughly 0 steps)', hi(`[${FULL('6e4b9f1')}] Store prices as integers`)),
  T('git bisect bad', warn(`${FULL('6e4b9f1')} is the first bad commit`), `commit ${FULL('6e4b9f1')}`, 'Author: you <you@example.com>', '', hi('    Store prices as integers')),
  T('git bisect reset', 'Previous HEAD position was 6e4b9f1 Store prices as integers', "Switched to branch 'main'"),
]

function build(): Built {
  const steps = [
    step('Something broke', 'Tests fail on main, but they passed at v2.1.0. Eight commits could be to blame.', ['@1'], {
      HEAD: 'main',
      'main@e3c8b7d': 'tests fail',
      'v2.1.0@3a8f2d1': 'tests pass',
    }, { color: C.coral }),
    step('Start bisecting', 'Tell Git one bad and one good commit. It checks out the commit halfway between them.', ['@2-4'], {
      HEAD: '5c0e7b2 (detached)',
      bisect: { bad: 'e3c8b7d', good: ['3a8f2d1'], suspects: 8 },
    }, { color: C.amber }),
    step('Test the middle', 'Run the tests on 5c0e7b2. They pass, so the bug came later.', ['@5'], {
      HEAD: '5c0e7b2 (detached)',
      testing: '5c0e7b2',
      result: 'pass',
    }, { color: C.green }),
    step('Mark it good', 'Everything up to 5c0e7b2 is cleared. Half the suspects are gone; Git jumps to 7a1d3c8.', ['@6'], {
      HEAD: '7a1d3c8 (detached)',
      bisect: { bad: 'e3c8b7d', good: ['5c0e7b2'], suspects: 4 },
    }),
    step('Test again', '7a1d3c8 fails. The bug is here or earlier.', ['@7'], {
      HEAD: '7a1d3c8 (detached)',
      testing: '7a1d3c8',
      result: 'fail',
    }, { color: C.coral }),
    step('Mark it bad', 'Only 6e4b9f1 and 7a1d3c8 remain. Git checks out 6e4b9f1.', ['@8'], {
      HEAD: '6e4b9f1 (detached)',
      bisect: { bad: '7a1d3c8', good: ['5c0e7b2'], suspects: 2 },
    }),
    step('Found it', '6e4b9f1 fails too, so it is the first bad commit. Three tests instead of eight.', ['@9-10'], {
      HEAD: '6e4b9f1 (detached)',
      firstBad: { hash: '6e4b9f1', message: 'Store prices as integers' },
      testsRun: 3,
    }, { color: C.green }),
    step('Back to normal', 'bisect reset returns HEAD to where you started. Now go read 6e4b9f1’s diff.', ['@11'], {
      HEAD: 'main',
      bisect: null,
      culprit: '6e4b9f1',
    }),
  ]
  return { steps, file: 'terminal.sh', code: CODE }
}

const MARK: Record<Exclude<Mark, ''>, [string, string]> = {
  good: ['good', C.green],
  bad: ['bad', C.coral],
  test: ['testing', C.amber],
  pass: ['pass', C.green],
  fail: ['fail', C.coral],
}

function draw(ctx: CanvasRenderingContext2D, f: { step: number; local: number; t: number }) {
  const { step: s, local: lc, t } = f
  const p = ph(lc, 0.06, 0.45)
  const cur = FR[s]
  const prv = FR[Math.max(0, s - 1)]
  if (cur.range || prv.range) {
    const a = cur.range ?? prv.range!
    const b = prv.range ?? cur.range!
    const k = s === 0 ? 1 : p
    const x0 = lerp(X(b[0]), X(a[0]), k) - 34
    const x1 = lerp(X(b[1]), X(a[1]), k) + 34
    const alpha = cur.range ? (prv.range || s === 0 ? 1 : p) : 1 - p
    fade(ctx, alpha, () => {
      box(ctx, x0, 148, x1 - x0, 92, { fill: rgba(C.red, 0.07), stroke: rgba(C.red, 0.35), r: 14, dash: [4, 4] })
    })
  }
  const { prev, cur: sc } = sceneAt(SC, s)
  drawGraph(ctx, s === 0 ? EMPTY : prev, sc, p, { t })
  cur.marks.forEach((m, i) => {
    if (!m) return
    const changed = prv.marks[i] !== m || s === 0
    fade(ctx, changed ? ph(lc, 0.3, 0.5) : 1, () => {
      const [label, col] = MARK[m]
      badge(ctx, X(i), 222, label, col, { solid: m === 'pass' || m === 'fail' })
    })
  })
  if (s >= 6) {
    fade(ctx, s === 6 ? ph(lc, 0.4, 0.6) : 1, () => {
      text(ctx, 'first bad commit', X(5), 248, { size: 11, weight: 700, color: C.redHover, align: 'center' })
    })
  }

  box(ctx, 20, 262, 840, 60, { fill: rgba(C.surface1, 0.94), stroke: C.line, r: 12 })
  text(ctx, 'Suspects left', 38, 292, { size: 13, weight: 700, fam: 'head' })
  const seq = [8, 4, 2, 1]
  const now = s === 0 ? -1 : seq.indexOf(cur.suspects)
  seq.forEach((n, i) => {
    const x = 220 + i * 110
    const on = i === now
    const done = i < now
    box(ctx, x - 26, 278, 52, 28, { fill: on ? rgba(C.red, 0.2) : done ? C.surface2 : 'transparent', stroke: on ? C.redHover : C.line, r: 8 })
    text(ctx, String(n), x, 292.5, { size: 15, weight: 700, fam: 'mono', color: on ? C.text : done ? C.muted : C.dim, align: 'center' })
    if (i < 3) text(ctx, '→', x + 55, 292, { size: 14, color: C.dim, align: 'center' })
  })
  text(ctx, 'Each test halves the list: log₂(8) = 3 tests.', 842, 292, { size: 11.5, color: C.muted, align: 'right' })

  const term = TERMS[Math.min(s, TERMS.length - 1)]
  terminal(ctx, 20, 332, 840, 154, term.cmd, term.out, lc, { t })
}

export const bisect: Lesson = {
  id: 'bisect',
  num: '14',
  nav: 'Bisect',
  group: 'Power tools',
  title: 'Bisect',
  lead: 'git bisect runs a binary search through history to find the exact commit that introduced a bug.',
  blurb: 'Binary search for the bad commit: mark good and bad, and Git halves the suspects every time.',
  ideas: [
    { title: 'Binary search', text: 'Each answer halves the range. 1,000 commits need only about 10 tests.' },
    { title: 'You are the oracle', text: 'Git checks out a commit; you test it and say good or bad.' },
    { title: 'Detached HEAD', text: 'During bisect HEAD sits on individual commits, not on a branch.' },
    { title: 'Automate it', text: 'git bisect run npm test lets Git run the test and decide by exit code.' },
    { title: 'Always reset', text: 'git bisect reset returns you to the branch you started from.' },
  ],
  build,
  Canvas: makeCanvas(draw),
}
