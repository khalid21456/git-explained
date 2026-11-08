import { C } from '../theme'
import type { Built, Lesson, Opts } from '../types'
import { makeCanvas } from '../canvas/makeCanvas'
import { arrow, badge, box, check, fade, ph, rgba, terminal, text } from '../canvas/draw'
import { drawGraph, EMPTY, memo, sceneAt } from '../canvas/graph'
import type { GNode, GRef, GScene } from '../canvas/graph'
import { N, T, dim, hi, ok, optKey, step } from './kit'
import type { Term } from './kit'

interface Geo {
  M: number
  F: number
  x: (i: number) => number
}

function nodes(g: Geo) {
  const a1 = N('a1', g.x(0), g.M, 'a1f3c9e', [], { side: 'down' })
  const b2 = N('b2', g.x(1), g.M, 'b7e21d4', ['a1'], { side: 'down' })
  const e5 = N('e5', g.x(2), g.M, 'e5c2a90', ['b2'], { side: 'down' })
  const c3 = N('c3', g.x(2), g.F, 'c3d8f12', ['b2'], { color: C.soft })
  const d4 = N('d4', g.x(3), g.F, 'd4a7b63', ['c3'], { color: C.soft })
  const c3r = N('c3r', g.x(3), g.M, 'f1e6c3a', ['e5'], { side: 'down', from: 'c3', color: C.soft })
  const d4r = N('d4r', g.x(4), g.M, '9b0d4e2', ['c3r'], { side: 'down', from: 'd4', color: C.soft })
  const mg = N('mg', g.x(4), g.M, 'c7a19e3', ['e5', 'd4'], { side: 'down' })
  return { a1, b2, e5, c3, d4, c3r, d4r, mg }
}

const refs = (main: string, feature: string): GRef[] => [
  { name: 'main', at: main },
  { name: 'feature', at: feature },
]

function rebaseScenes(g: Geo): GScene[] {
  const n = nodes(g)
  const base = [n.a1, n.b2, n.e5]
  const ghost = (x: GNode) => ({ ...x, ghost: true })
  const ring = (x: GNode) => ({ ...x, ring: C.amber })
  return [
    { nodes: [...base, n.c3, n.d4], refs: refs('e5', 'd4'), head: 'feature' },
    { nodes: [...base, ring(n.c3), ring(n.d4)], refs: refs('e5', 'd4'), detached: 'e5', noGlow: true },
    { nodes: [...base, n.c3, ring(n.d4), n.c3r], refs: refs('e5', 'd4'), detached: 'c3r' },
    { nodes: [...base, n.c3, n.d4, n.c3r, n.d4r], refs: refs('e5', 'd4'), detached: 'd4r' },
    { nodes: [...base, ghost(n.c3), ghost(n.d4), n.c3r, n.d4r], refs: refs('e5', 'd4r'), head: 'feature' },
    { nodes: [...base, ghost(n.c3), ghost(n.d4), n.c3r, n.d4r], refs: refs('d4r', 'd4r'), head: 'main' },
    { nodes: [...base, n.c3r, n.d4r], refs: refs('d4r', 'd4r'), head: 'main', hot: ['a1>b2', 'b2>e5', 'e5>c3r', 'c3r>d4r'] },
    { nodes: [...base, n.c3r, n.d4r], refs: refs('d4r', 'd4r'), head: 'main' },
  ]
}

function mergeScenes(g: Geo): GScene[] {
  const n = nodes(g)
  const all = [n.a1, n.b2, n.e5, n.c3, n.d4]
  return [
    { nodes: all, refs: refs('e5', 'd4'), head: 'feature' },
    { nodes: all, refs: refs('e5', 'd4'), head: 'main', noGlow: true },
    { nodes: [n.a1, { ...n.b2, ring: C.soft }, n.e5, n.c3, n.d4], refs: refs('e5', 'd4'), head: 'main', noGlow: true },
    { nodes: [...all, n.mg], refs: refs('mg', 'd4'), head: 'main', hot: ['e5>mg', 'd4>mg'] },
    { nodes: [n.a1, n.b2, n.e5, { ...n.c3, ring: C.green }, { ...n.d4, ring: C.green }, n.mg], refs: refs('mg', 'd4'), head: 'main' },
    { nodes: [...all, n.mg], refs: refs('mg', 'd4'), head: 'main', hot: ['b2>c3', 'c3>d4', 'd4>mg', 'b2>e5', 'e5>mg'] },
    { nodes: [...all, n.mg], refs: refs('mg', 'd4'), head: 'main' },
  ]
}

const SINGLE: Geo = { M: 230, F: 120, x: (i) => 110 + i * 110 }
const LEFT: Geo = { M: 236, F: 140, x: (i) => 60 + i * 76 }
const RIGHT: Geo = { M: 236, F: 140, x: (i) => 500 + i * 76 }

function sideScenes() {
  const r = rebaseScenes(LEFT)
  const m = mergeScenes(RIGHT)
  const L = [r[0], r[0], r[4], r[5], r[6], r[7]]
  const mergedR = { ...m[3] }
  const R = [m[0], mergedR, mergedR, mergedR, m[5], m[6]]
  return { L, R }
}

interface Model {
  built: Built
  scenes: GScene[]
  left: GScene[]
  right: GScene[]
  terms: Term[]
  lterms: Term[]
  rterms: Term[]
}

const GRAPH_REBASE = ['* 9b0d4e2 (HEAD -> main, feature) Style cart', '* f1e6c3a Add cart page', '* e5c2a90 Fix header', '* b7e21d4 Add navbar', '* a1f3c9e Initial commit']
const GRAPH_MERGE = ["*   c7a19e3 (HEAD -> main) Merge branch 'feature'", '|\\', '| * d4a7b63 (feature) Style cart', '| * c3d8f12 Add cart page', '* | e5c2a90 Fix header', '|/']
const MERGE_OUT = [ok("Merge made by the 'ort' strategy."), ' cart.css |  9 +++++++++', ' cart.js  | 31 +++++++++++++++++++++++++++++++', ' 2 files changed, 40 insertions(+)', ' create mode 100644 cart.css', ' create mode 100644 cart.js']

function model(o: Opts): Model {
  const view = o.view === 'merge' || o.view === 'side' ? o.view : 'rebase'
  const empty = { built: { steps: [], file: 'terminal.sh', code: '' }, scenes: [], left: [], right: [], terms: [], lterms: [], rterms: [] }
  if (view === 'rebase') {
    const code = `git switch feature
git rebase main
git switch main
git merge feature
git log --oneline --graph`
    const steps = [
      step('Two lines of work', 'main got a fix after you branched. feature has two commits main has never seen.', ['@1'], {
        HEAD: 'feature',
        branches: { main: 'e5c2a90', feature: 'd4a7b63' },
        mergeBase: 'b7e21d4',
      }),
      step('Start the rebase', 'Git notes your commits since the merge base, then checks out main’s tip with a detached HEAD.', ['@2'], {
        HEAD: 'e5c2a90 (detached)',
        rebasing: { onto: 'e5c2a90', todo: ['pick c3d8f12 Add cart page', 'pick d4a7b63 Style cart'] },
      }, { color: C.amber }),
      step('Replay the first commit', 'The same change is applied on top of e5c2a90. New parent, so a new hash: f1e6c3a.', ['@2'], {
        HEAD: 'f1e6c3a (detached)',
        rebasing: { done: ['c3d8f12 -> f1e6c3a'], todo: ['pick d4a7b63 Style cart'] },
      }),
      step('Replay the second commit', 'd4a7b63 is replayed on top of the copy, becoming 9b0d4e2.', ['@2'], {
        HEAD: '9b0d4e2 (detached)',
        rebasing: { done: ['c3d8f12 -> f1e6c3a', 'd4a7b63 -> 9b0d4e2'], todo: [] },
      }),
      step('Move the branch', 'feature now points at the copies. The originals are orphaned, reachable only through the reflog.', ['@2'], {
        HEAD: 'feature',
        branches: { main: 'e5c2a90', feature: '9b0d4e2' },
        ORIG_HEAD: 'd4a7b63',
        orphaned: ['c3d8f12', 'd4a7b63'],
      }, { color: C.green }),
      step('Fast-forward main', 'feature sits directly on top of main, so merging is just sliding main forward.', ['@3-4'], {
        HEAD: 'main',
        branches: { main: '9b0d4e2', feature: '9b0d4e2' },
      }, { color: C.green }),
      step('A straight line', 'History reads as if the cart work started after the header fix. No merge commit.', ['@5'], {
        HEAD: 'main',
        log: GRAPH_REBASE.map((l) => l.slice(2)),
      }),
      step('The golden rule', 'Never rebase commits other people already have. Rebase only your own, unpushed work.', ['@2'], {
        safe: 'rebase local commits onto the latest main',
        unsafe: 'rebase commits already pushed and shared',
      }, { color: C.amber }),
    ]
    const terms: Term[] = [
      T('git switch feature', "Already on 'feature'"),
      T('git rebase main', dim('(checking out e5c2a90, replaying 2 commits)')),
      T('git rebase main', 'Rebasing (1/2)'),
      T('git rebase main', 'Rebasing (1/2)', 'Rebasing (2/2)'),
      T('git rebase main', 'Rebasing (1/2)', 'Rebasing (2/2)', ok('Successfully rebased and updated refs/heads/feature.')),
      T('git merge feature', 'Updating e5c2a90..9b0d4e2', ok('Fast-forward')),
      T('git log --oneline --graph', hi(GRAPH_REBASE[0]), ...GRAPH_REBASE.slice(1)),
      T('git pull --rebase', dim('(the safe everyday rebase: your unpushed commits onto origin)')),
    ]
    return { ...empty, built: { steps, file: 'terminal.sh', code }, scenes: rebaseScenes(SINGLE), terms }
  }
  if (view === 'merge') {
    const code = `git switch main
git merge-base main feature
git merge --no-edit feature
git log --oneline --graph`
    const steps = [
      step('Two lines of work', 'main got a fix after you branched. feature has two commits main has never seen.', [], {
        HEAD: 'feature',
        branches: { main: 'e5c2a90', feature: 'd4a7b63' },
      }),
      step('Stand on main', 'Merging brings feature into the branch you are on.', ['@1'], { HEAD: 'main', branches: { main: 'e5c2a90', feature: 'd4a7b63' } }),
      step('Find the merge base', 'b7e21d4 is where the two lines split. Git compares both tips against it.', ['@2'], { HEAD: 'main', mergeBase: 'b7e21d4' }),
      step('Tie the lines together', 'A merge commit with two parents joins both histories. main moves onto it.', ['@3'], {
        HEAD: 'main',
        branches: { main: 'c7a19e3', feature: 'd4a7b63' },
        c7a19e3: { parents: ['e5c2a90', 'd4a7b63'] },
      }, { color: C.green }),
      step('Nothing was rewritten', 'c3d8f12 and d4a7b63 keep their hashes. Anyone who already has them is unaffected.', ['@3'], {
        HEAD: 'main',
        unchanged: ['c3d8f12', 'd4a7b63'],
      }, { color: C.green }),
      step('The shape of history', 'The log shows the fork and the join exactly as they happened.', ['@4'], { HEAD: 'main', log: GRAPH_MERGE }),
      step('Trade-offs', 'Merge keeps true history but adds merge commits. Rebase gives a clean line but rewrites hashes.', [], {
        merge: 'true history, safe on shared branches',
        rebase: 'linear history, only for unpushed work',
      }),
    ]
    const terms: Term[] = [
      T('git log --oneline --graph --all', '* e5c2a90 (main) Fix header', '| * d4a7b63 (HEAD -> feature) Style cart', '| * c3d8f12 Add cart page', '|/', '* b7e21d4 Add navbar'),
      T('git switch main', "Switched to branch 'main'"),
      T('git merge-base main feature', hi('b7e21d4c6a1f09e83d5b2a7c4e1f6d9b0a3c8e52')),
      T('git merge --no-edit feature', ...MERGE_OUT),
      T('git log --oneline -3 feature', hi('d4a7b63 (feature) Style cart'), hi('c3d8f12 Add cart page'), 'b7e21d4 Add navbar'),
      T('git log --oneline --graph', hi(GRAPH_MERGE[0]), ...GRAPH_MERGE.slice(1)),
      T('git log --oneline --merges', "c7a19e3 Merge branch 'feature'"),
    ]
    return { ...empty, built: { steps, file: 'terminal.sh', code }, scenes: mergeScenes(SINGLE), terms }
  }
  const rcode = `git switch feature
git rebase main
git switch main
git merge --ff-only feature`
  const mcode = `git switch main
git merge --no-edit feature`
  const steps = [
    step('Same starting point', 'Both sides begin with the same diverged history.', [], { branches: { main: 'e5c2a90', feature: 'd4a7b63' } }, { file: 'rebase.sh' }),
    step('Merge ties the lines together', 'Right: one new commit with two parents. Existing commits are untouched.', ['@1-2'], {
      merge: { main: 'c7a19e3', newCommits: 1, rewritten: 0 },
    }, { file: 'merge.sh' }),
    step('Rebase replays the commits', 'Left: the two feature commits are copied onto main with new hashes.', ['@1-2'], {
      rebase: { feature: '9b0d4e2', newCommits: 2, rewritten: 2 },
    }, { file: 'rebase.sh' }),
    step('Rebase ends with a fast-forward', 'Left: main slides forward. No merge commit is needed.', ['@3-4'], {
      rebase: { main: '9b0d4e2', feature: '9b0d4e2' },
    }, { file: 'rebase.sh', color: C.green }),
    step('Compare the shapes', 'Rebase: a straight line with new hashes. Merge: a diamond that keeps the originals.', [], {
      rebase: { shape: 'linear', hashesChanged: true },
      merge: { shape: 'fork and join', hashesChanged: false },
    }, { file: 'rebase.sh' }),
    step('The golden rule', 'Rebase only commits nobody else has. Once shared, merge instead.', [], {
      rebase: 'local, unpushed work',
      merge: 'anything already shared',
    }, { file: 'rebase.sh', color: C.amber }),
  ]
  const { L, R } = sideScenes()
  const lterms: Term[] = [
    T('git switch feature', "Already on 'feature'"),
    T('git switch feature', "Already on 'feature'"),
    T('git rebase main', ok('Successfully rebased and updated refs/heads/feature.')),
    T('git merge --ff-only feature', 'Updating e5c2a90..9b0d4e2', ok('Fast-forward')),
    T('git log --oneline -3', hi('9b0d4e2 Style cart'), hi('f1e6c3a Add cart page'), 'e5c2a90 Fix header'),
    T('git log --oneline -3', hi('9b0d4e2 Style cart'), hi('f1e6c3a Add cart page'), 'e5c2a90 Fix header'),
  ]
  const rterms: Term[] = [
    T('git switch main', "Switched to branch 'main'"),
    T('git merge --no-edit feature', ok("Merge made by the 'ort' strategy."), ' 2 files changed, 40 insertions(+)'),
    T('git merge --no-edit feature', ok("Merge made by the 'ort' strategy."), ' 2 files changed, 40 insertions(+)'),
    T('git merge --no-edit feature', ok("Merge made by the 'ort' strategy."), ' 2 files changed, 40 insertions(+)'),
    T('git log --oneline -3', hi("c7a19e3 Merge branch 'feature'"), hi('d4a7b63 Style cart'), 'e5c2a90 Fix header'),
    T('git log --oneline -3', hi("c7a19e3 Merge branch 'feature'"), hi('d4a7b63 Style cart'), 'e5c2a90 Fix header'),
  ]
  return {
    ...empty,
    built: { steps, file: 'rebase.sh', code: rcode, extraFiles: [{ name: 'merge.sh', code: mcode, lang: 'sh' }] },
    left: L,
    right: R,
    lterms,
    rterms,
  }
}

const get = memo(model, optKey)

function golden(ctx: CanvasRenderingContext2D, a: number) {
  fade(ctx, a, () => {
    ctx.fillStyle = rgba(C.bg, 0.72)
    ctx.fillRect(0, 0, 880, 326)
    box(ctx, 110, 50, 660, 220, { fill: C.surface2, stroke: rgba(C.amber, 0.55), r: 14, glow: rgba(C.amber, 0.2), blur: 24 })
    text(ctx, 'THE GOLDEN RULE', 440, 84, { size: 11, weight: 800, color: C.amber, align: 'center' })
    text(ctx, 'Never rebase commits that other people already have.', 440, 118, { size: 18, weight: 700, fam: 'head', align: 'center' })
    text(ctx, 'Rebasing creates new commits. Teammates holding the old ones get duplicates and painful merges.', 440, 152, { size: 12.5, color: C.soft, align: 'center' })
    check(ctx, 186, 200, 14)
    text(ctx, 'Rebase your own unpushed work onto the latest main', 204, 200, { size: 12.5, color: C.text })
    text(ctx, '×', 186, 232, { size: 18, weight: 700, color: C.coral, align: 'center' })
    text(ctx, 'Rebase a branch others pulled, then force-push it', 204, 232, { size: 12.5, color: C.text })
  })
}

function idCard(ctx: CanvasRenderingContext2D, s: number, lc: number, merge: boolean) {
  const x = 600
  const y = 20
  const w = 260
  box(ctx, x, y, w, 298, { fill: rgba(C.surface1, 0.94), stroke: C.line, r: 14 })
  text(ctx, 'Commit IDs', x + 16, y + 24, { size: 15, weight: 700, fam: 'head' })
  text(ctx, merge ? 'before and after the merge' : 'before and after the rebase', x + 16, y + 44, { size: 10.5, fam: 'mono', color: C.muted })
  const rows: [string, string, string, number][] = [
    ['c3d8f12', 'f1e6c3a', 'Add cart page', 2],
    ['d4a7b63', '9b0d4e2', 'Style cart', 3],
  ]
  rows.forEach(([a, b, msg, at], i) => {
    const ry = y + 86 + i * 70
    box(ctx, x + 14, ry - 20, w - 28, 56, { fill: C.surface2, stroke: C.line, r: 9 })
    text(ctx, msg, x + 26, ry - 4, { size: 11.5, weight: 600, color: C.soft })
    text(ctx, a, x + 26, ry + 18, { size: 12, fam: 'mono', weight: 600, color: C.text })
    if (merge) {
      if (s >= 4) check(ctx, x + 120, ry + 18, 11)
      text(ctx, s >= 4 ? 'unchanged' : '', x + 134, ry + 18, { size: 11, color: C.green })
    } else {
      const a2 = s > at ? 1 : s === at ? ph(lc, 0.2, 0.45) : 0
      fade(ctx, a2, () => {
        arrow(ctx, x + 92, ry + 18, x + 130, ry + 18, C.redHover, 1.6, 7)
        text(ctx, b, x + 138, ry + 18, { size: 12, fam: 'mono', weight: 700, color: C.redHover })
      })
    }
  })
  const note = merge ? (s >= 3 ? '+1 merge commit: c7a19e3' : 'no new commits yet') : s >= 4 ? '2 new commits, 2 orphaned' : s >= 1 ? 'replaying…' : 'not rebased yet'
  text(ctx, note, x + w / 2, y + 268, { size: 11.5, color: merge ? C.soft : C.amber, align: 'center' })
}

function draw(ctx: CanvasRenderingContext2D, f: { step: number; local: number; opts: Opts; t: number }) {
  const m = get(f.opts)
  const s = f.step
  const t = f.t
  const lc = f.local
  const p = ph(lc, 0.06, 0.45)
  const view = f.opts.view === 'merge' || f.opts.view === 'side' ? f.opts.view : 'rebase'
  if (view !== 'side') {
    const { prev, cur } = sceneAt(m.scenes, s)
    drawGraph(ctx, s === 0 ? EMPTY : prev, cur, p, { t })
    idCard(ctx, s, lc, view === 'merge')
    if (view === 'merge' && s === 2) fade(ctx, ph(lc, 0.2, 0.4), () => badge(ctx, 220, 268, 'merge base', C.soft))
    if (view === 'rebase' && s === 1) fade(ctx, ph(lc, 0.2, 0.4), () => text(ctx, 'to replay', 385, 62, { size: 11, weight: 600, color: C.amber, align: 'center', fam: 'mono' }))
    if ((view === 'rebase' && s === 7) || (view === 'merge' && s === 6)) {
      if (view === 'rebase') golden(ctx, ph(lc, 0.1, 0.35))
      else {
        fade(ctx, ph(lc, 0.1, 0.35), () => {
          ctx.fillStyle = rgba(C.bg, 0.72)
          ctx.fillRect(0, 0, 880, 326)
          box(ctx, 90, 50, 700, 230, { fill: C.surface2, stroke: rgba(C.red, 0.4), r: 14 })
          text(ctx, 'merge', 250, 90, { size: 18, weight: 700, fam: 'head', align: 'center' })
          text(ctx, 'rebase', 630, 90, { size: 18, weight: 700, fam: 'head', align: 'center', color: C.redHover })
          const l = ['Keeps every original commit', 'Safe on shared branches', 'Adds merge commits', 'History can look busy']
          const r = ['Rewrites commits, new hashes', 'Only for unpushed work', 'No merge commits', 'Clean, linear history']
          l.forEach((s2, i) => text(ctx, s2, 250, 130 + i * 32, { size: 13, color: i < 2 ? C.green : C.soft, align: 'center' }))
          r.forEach((s2, i) => text(ctx, s2, 630, 130 + i * 32, { size: 13, color: i < 2 ? C.amber : C.soft, align: 'center' }))
          ctx.fillStyle = C.line
          ctx.fillRect(439, 76, 1, 180)
        })
      }
    }
    const term = m.terms[Math.min(s, m.terms.length - 1)]
    terminal(ctx, 20, 332, 840, 154, term.cmd, term.out, lc, { t })
    return
  }
  box(ctx, 10, 12, 424, 308, { fill: rgba(C.surface1, 0.9), stroke: s === 2 || s === 3 ? rgba(C.red, 0.5) : C.line, r: 14 })
  box(ctx, 446, 12, 424, 308, { fill: rgba(C.surface1, 0.9), stroke: s === 1 ? rgba(C.red, 0.5) : C.line, r: 14 })
  text(ctx, 'git rebase main', 26, 36, { size: 14, weight: 700, fam: 'mono', color: C.redHover })
  text(ctx, 'git merge feature', 462, 36, { size: 14, weight: 700, fam: 'mono', color: C.text })
  const L = sceneAt(m.left, s)
  const R = sceneAt(m.right, s)
  drawGraph(ctx, s === 0 ? EMPTY : L.prev, L.cur, s === 1 ? 1 : p, { t })
  drawGraph(ctx, s === 0 ? EMPTY : R.prev, R.cur, s === 2 || s === 3 ? 1 : p, { t })
  if (s >= 4) {
    fade(ctx, s === 4 ? ph(lc, 0.3, 0.5) : 1, () => {
      badge(ctx, 222, 300, 'linear · 2 hashes rewritten', C.amber)
      badge(ctx, 658, 300, 'fork + join · nothing rewritten', C.green)
    })
  }
  if (s === 5) golden(ctx, ph(lc, 0.15, 0.4))
  const lt = m.lterms[Math.min(s, m.lterms.length - 1)]
  const rt = m.rterms[Math.min(s, m.rterms.length - 1)]
  terminal(ctx, 10, 332, 424, 154, lt.cmd, lt.out, s === 2 || s === 3 || s === 0 ? lc : 1, { t, title: 'rebase.sh' })
  terminal(ctx, 446, 332, 424, 154, rt.cmd, rt.out, s === 1 || s === 0 ? lc : 1, { t, title: 'merge.sh' })
}

export const rebase: Lesson = {
  id: 'rebase',
  num: '10',
  nav: 'Rebase',
  group: 'Collaboration',
  title: 'Rebase',
  lead: 'Rebase replays your commits on top of another branch, producing new commits and a straight line of history.',
  blurb: 'Replaying commits onto a new base, compared side by side with merging, plus the golden rule.',
  ideas: [
    { title: 'Replay, not move', text: 'Each commit is re-applied on the new base. New parent means new hash.' },
    { title: 'Detached during the replay', text: 'HEAD walks the new commits; the branch only moves when every commit applied.' },
    { title: 'Linear history', text: 'After a rebase, main can fast-forward. No merge commits clutter the log.' },
    { title: 'Golden rule', text: 'Never rebase commits that others have pulled. Rewrite only your own local work.' },
    { title: 'Everyday use', text: 'git pull --rebase replays your unpushed commits onto the fresh remote branch.' },
  ],
  options: [
    {
      key: 'view',
      label: 'Strategy',
      type: 'radio',
      choices: [
        { value: 'rebase', label: 'Rebase' },
        { value: 'merge', label: 'Merge' },
        { value: 'side', label: 'Side by side' },
      ],
    },
  ],
  defaults: { view: 'rebase' },
  build: (o) => get(o).built,
  Canvas: makeCanvas(draw),
}
