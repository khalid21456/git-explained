import { C } from '../theme'
import type { Built, Lesson } from '../types'
import { makeCanvas } from '../canvas/makeCanvas'
import { box, clamp, fade, ph, rgba, terminal, text } from '../canvas/draw'
import { drawGraph, EMPTY, sceneAt } from '../canvas/graph'
import type { GScene } from '../canvas/graph'
import { N, T, hi, step } from './kit'
import type { Term } from './kit'

const CODE = `git log --oneline
git reset --hard HEAD~2
git log --oneline
git reflog
git show -s --oneline HEAD@{1}
git reset --hard HEAD@{1}
git log --oneline`

const Y = 170
const c1 = N('c1', 90, Y, 'a1f3c9e', [], { msg: 'Initial commit' })
const c2 = N('c2', 210, Y, '4d2e8b1', ['c1'], { msg: 'Add API client' })
const c3 = N('c3', 330, Y, '7f1c0a9', ['c2'], { msg: 'Add caching' })
const c4 = N('c4', 450, Y, 'e2b94d6', ['c3'], { msg: 'Add metrics' })
const g3 = { ...c3, ghost: true }
const g4 = { ...c4, ghost: true }

const healthy: GScene = { nodes: [c1, c2, c3, c4], refs: [{ name: 'main', at: 'c4' }], head: 'main' }
const lost: GScene = { nodes: [c1, c2, g3, g4], refs: [{ name: 'main', at: 'c2' }], head: 'main', noGlow: true }
const found: GScene = { nodes: [c1, c2, g3, { ...g4, ring: C.redHover }], refs: [{ name: 'main', at: 'c2' }], head: 'main', noGlow: true }
const SC: GScene[] = [healthy, lost, lost, lost, found, healthy, healthy]

type Entry = [string, string]
const BASE: Entry[] = [
  ['e2b94d6', 'commit: Add metrics'],
  ['7f1c0a9', 'commit: Add caching'],
  ['4d2e8b1', 'commit: Add API client'],
  ['a1f3c9e', 'commit (initial): Initial commit'],
]
const R1: Entry = ['4d2e8b1', 'reset: moving to HEAD~2']
const R2: Entry = ['e2b94d6', 'reset: moving to HEAD@{1}']
const LOG: Entry[][] = [BASE, [R1, ...BASE], [R1, ...BASE], [R1, ...BASE], [R1, ...BASE], [R2, R1, ...BASE], [R2, R1, ...BASE]]

const TERMS: Term[] = [
  T('git log --oneline', hi('e2b94d6 (HEAD -> main) Add metrics'), '7f1c0a9 Add caching', '4d2e8b1 Add API client', 'a1f3c9e Initial commit'),
  T('git reset --hard HEAD~2', hi('HEAD is now at 4d2e8b1 Add API client')),
  T('git log --oneline', hi('4d2e8b1 (HEAD -> main) Add API client'), 'a1f3c9e Initial commit'),
  T('git reflog', hi('4d2e8b1 (HEAD -> main) HEAD@{0}: reset: moving to HEAD~2'), 'e2b94d6 HEAD@{1}: commit: Add metrics', '7f1c0a9 HEAD@{2}: commit: Add caching', '4d2e8b1 (HEAD -> main) HEAD@{3}: commit: Add API client', 'a1f3c9e HEAD@{4}: commit (initial): Initial commit'),
  T('git show -s --oneline HEAD@{1}', hi('e2b94d6 Add metrics')),
  T('git reset --hard HEAD@{1}', hi('HEAD is now at e2b94d6 Add metrics')),
  T('git log --oneline', hi('e2b94d6 (HEAD -> main) Add metrics'), '7f1c0a9 Add caching', '4d2e8b1 Add API client', 'a1f3c9e Initial commit'),
]

function build(): Built {
  const log4 = ['e2b94d6 Add metrics', '7f1c0a9 Add caching', '4d2e8b1 Add API client', 'a1f3c9e Initial commit']
  const reflog = (n: number) => LOG[n].map(([h, m], i) => `HEAD@{${i}} ${h} ${m}`)
  const steps = [
    step('Healthy history', 'Four commits on main. Every move of HEAD is quietly written to the reflog.', ['@1'], {
      HEAD: 'main',
      branches: { main: 'e2b94d6' },
      log: log4,
    }),
    step('Oops: a hard reset', 'reset --hard HEAD~2 moves main back two commits and rewrites your files.', ['@2'], {
      HEAD: 'main',
      branches: { main: '4d2e8b1' },
      unreachable: ['e2b94d6', '7f1c0a9'],
    }, { color: C.amber }),
    step('They look gone', 'git log follows parents from HEAD, so it no longer reaches the two commits. They still exist.', ['@3'], {
      HEAD: 'main',
      log: ['4d2e8b1 Add API client', 'a1f3c9e Initial commit'],
      objectsStillStored: ['e2b94d6', '7f1c0a9'],
    }),
    step('The reflog remembers', 'Your local journal of where HEAD has been, newest first, including the commit before the reset.', ['@4'], {
      HEAD: 'main',
      reflog: reflog(3),
    }),
    step('Find your commit', 'HEAD@{1} means "where HEAD was one move ago": e2b94d6, Add metrics.', ['@5'], {
      'HEAD@{1}': 'e2b94d6',
      message: 'Add metrics',
    }),
    step('Recover it', 'Reset back to it. Prefer git branch rescue HEAD@{1} if you want to look before you leap.', ['@6'], {
      HEAD: 'main',
      branches: { main: 'e2b94d6' },
      unreachable: [],
    }, { color: C.green }),
    step('Safe, but not forever', 'Reflog entries expire (90 days; 30 for unreachable commits) and git gc then prunes the objects.', ['@7'], {
      HEAD: 'main',
      log: log4,
      expiry: { 'gc.reflogExpire': '90 days', 'gc.reflogExpireUnreachable': '30 days' },
    }),
  ]
  return { steps, file: 'terminal.sh', code: CODE }
}

function draw(ctx: CanvasRenderingContext2D, f: { step: number; local: number; t: number }) {
  const { step: s, local: lc, t } = f
  const p = ph(lc, 0.06, 0.45)
  const { prev, cur } = sceneAt(SC, s)
  drawGraph(ctx, s === 0 ? EMPTY : prev, cur, p, { t })
  if (s >= 1 && s <= 4) {
    fade(ctx, s === 1 ? ph(lc, 0.3, 0.5) : 1, () => {
      text(ctx, s >= 3 ? 'still in the object store' : 'not in git log any more', 390, 122, { size: 11, weight: 600, color: C.muted, align: 'center' })
    })
  }

  const notes: Record<number, [string, string, string]> = {
    2: ['Unreachable is not deleted', 'Commits are only removed by garbage collection,', 'and only after their reflog entries expire.'],
    4: ['HEAD@{n} is a real name', 'Use it anywhere a commit is expected:', 'git show, git branch, git reset, git diff.'],
    6: ['How long do you have?', '90 days for reachable entries, 30 days for', 'unreachable ones. The reflog is local only.'],
  }
  const nt = notes[s]
  if (nt) {
    fade(ctx, ph(lc, 0.3, 0.5), () => {
      box(ctx, 24, 238, 504, 80, { fill: rgba(C.surface2, 0.95), stroke: s === 6 ? rgba(C.amber, 0.4) : C.line, r: 12 })
      text(ctx, nt[0], 42, 260, { size: 13, weight: 700, fam: 'head', color: s === 6 ? C.amber : C.text })
      text(ctx, nt[1], 42, 283, { size: 12, color: C.soft })
      text(ctx, nt[2], 42, 302, { size: 12, color: C.soft })
    })
  }

  const x = 556
  const y = 16
  const w = 304
  box(ctx, x, y, w, 302, { fill: rgba(C.surface1, 0.95), stroke: s === 3 || s === 4 ? rgba(C.red, 0.5) : C.line, r: 14 })
  text(ctx, 'Reflog', x + 16, y + 24, { size: 15, weight: 700, fam: 'head' })
  text(ctx, '.git/logs/HEAD', x + 16, y + 43, { size: 10.5, fam: 'mono', color: C.muted })
  const list = LOG[s]
  const before = LOG[Math.max(0, s - 1)]
  const added = list.length - before.length
  list.forEach(([h, m], i) => {
    const isNew = s > 0 && i < added
    const a = isNew ? clamp(p * 1.5) : 1
    const shift = added > 0 && !isNew ? (1 - p) * -40 * added : 0
    const ry = y + 62 + i * 40 + shift
    if (ry > y + 290) return
    const hot = (s === 4 && i === 1) || (s === 3 && i === 1)
    fade(ctx, a, () => {
      box(ctx, x + 10, ry, w - 20, 36, { fill: hot ? rgba(C.red, 0.16) : i === 0 ? C.surface3 : C.surface2, stroke: hot ? C.redHover : C.line, r: 8 })
      text(ctx, `HEAD@{${i}}`, x + 20, ry + 12, { size: 11, weight: 700, fam: 'mono', color: hot ? C.redHover : C.text })
      text(ctx, h, x + w - 20, ry + 12, { size: 11, fam: 'mono', color: C.soft, align: 'right' })
      text(ctx, m, x + 20, ry + 27, { size: 10.5, fam: 'mono', color: C.muted, maxW: w - 40 })
    })
  })

  const term = TERMS[Math.min(s, TERMS.length - 1)]
  terminal(ctx, 20, 332, 840, 154, term.cmd, term.out, lc, { t })
}

export const reflog: Lesson = {
  id: 'reflog',
  num: '15',
  nav: 'Reflog',
  group: 'Power tools',
  title: 'Reflog',
  lead: 'The reflog is Git’s local diary of where HEAD has been. It turns "I lost my commits" into a two-command fix.',
  blurb: 'Recover "lost" commits after a hard reset by reading Git’s diary of every HEAD move.',
  ideas: [
    { title: 'Local diary', text: 'Every commit, reset, checkout and rebase that moves HEAD gets an entry.' },
    { title: 'HEAD@{n}', text: 'Names the commit HEAD pointed at n moves ago. Works with any command.' },
    { title: 'Nothing is lost quickly', text: 'Unreachable commits stay until reflog entries expire and gc prunes them.' },
    { title: 'Branch reflogs too', text: 'git reflog show main lists the history of a single branch.' },
    { title: 'Not shared', text: 'The reflog lives only in your clone. A fresh clone starts with an empty one.' },
  ],
  build,
  Canvas: makeCanvas(draw),
}
