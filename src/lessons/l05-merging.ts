import { C } from '../theme'
import type { Built, Lesson, Opts } from '../types'
import { makeCanvas } from '../canvas/makeCanvas'
import { badge, box, fade, ph, rgba, terminal, text } from '../canvas/draw'
import { drawGraph, EMPTY, memo, sceneAt } from '../canvas/graph'
import type { GRef, GScene } from '../canvas/graph'
import { N, T, hi, ok, optKey, step } from './kit'
import type { Term } from './kit'

const M = 230
const F = 110
const c1 = N('c1', 100, M, 'a1f3c9e', [], { side: 'down' })
const c2 = N('c2', 200, M, 'b7e21d4', ['c1'], { side: 'down' })
const c3 = N('c3', 300, F, 'd41c8e2', ['c2'], { color: C.soft })
const c4 = N('c4', 400, F, 'f09a3b7', ['c3'], { color: C.soft })
const c5 = N('c5', 400, M, '9e6d2a1', ['c2'], { side: 'down' })
const mc = N('m', 510, M, 'c8d3f60', ['c5', 'c4'], { side: 'down' })

const refs = (main: string, feature?: string): GRef[] => [{ name: 'main', at: main }, ...(feature ? [{ name: 'feature', at: feature }] : [])]

interface Model {
  built: Built
  scenes: GScene[]
  terms: Term[]
  verdict: string[]
}

function model(o: Opts): Model {
  const ff = o.mode !== 'noff'
  const code = ff
    ? `git log --oneline
git switch -c feature
git commit -am "Add theme variables"
git commit -am "Add dark mode toggle"
git switch main
git log --oneline main..feature
git merge feature
git branch -d feature
git log --oneline --graph`
    : `git log --oneline
git switch -c feature
git commit -am "Add theme variables"
git commit -am "Add dark mode toggle"
git switch main
git commit -am "Fix typo in footer"
git merge-base main feature
git merge --no-ff feature -m "Merge branch 'feature'"
git branch -d feature
git log --oneline --graph`

  const four = [c1, c2, c3, c4]
  let scenes: GScene[]
  if (ff) {
    const down3 = { ...c3, y: M, side: 'down' as const }
    const down4 = { ...c4, y: M, side: 'down' as const }
    scenes = [
      { nodes: [c1, c2], refs: refs('c2'), head: 'main' },
      { nodes: four, refs: refs('c2', 'c4'), head: 'feature' },
      { nodes: four, refs: refs('c2', 'c4'), head: 'main', noGlow: true },
      { nodes: [c1, { ...c2, ring: C.redHover }, c3, c4], refs: refs('c2', 'c4'), head: 'main', hot: ['c2>c3', 'c3>c4'], noGlow: true },
      { nodes: [c1, c2, down3, down4], refs: [{ name: 'feature', at: 'c4' }, { name: 'main', at: 'c4' }], head: 'main' },
      { nodes: [c1, c2, down3, down4], refs: refs('c4'), head: 'main' },
      { nodes: [c1, c2, down3, down4], refs: refs('c4'), head: 'main', hot: ['c1>c2', 'c2>c3', 'c3>c4'] },
    ]
  } else {
    const five = [c1, c2, c3, c4, c5]
    scenes = [
      { nodes: [c1, c2], refs: refs('c2'), head: 'main' },
      { nodes: four, refs: refs('c2', 'c4'), head: 'feature' },
      { nodes: five, refs: refs('c5', 'c4'), head: 'main' },
      {
        nodes: [c1, { ...c2, ring: C.soft }, c3, { ...c4, ring: C.redHover }, { ...c5, ring: C.redHover }],
        refs: refs('c5', 'c4'),
        head: 'main',
        noGlow: true,
      },
      { nodes: [...five, mc], refs: refs('m', 'c4'), head: 'main', hot: ['c5>m', 'c4>m'] },
      { nodes: [...five, mc], refs: refs('m'), head: 'main' },
      { nodes: [...five, mc], refs: refs('m'), head: 'main', hot: ['c5>m', 'c4>m', 'c2>c3', 'c3>c4', 'c2>c5'] },
    ]
  }

  const LOG0 = ['b7e21d4 Add navbar', 'a1f3c9e Initial commit']
  const steps = ff
    ? [
        step('Starting point', 'main points at b7e21d4 and you are on it.', ['@1'], { HEAD: 'main', branches: { main: 'b7e21d4' }, log: LOG0 }),
        step('Work on a feature branch', 'Two commits land on feature. main does not move.', ['@2-4'], {
          HEAD: 'feature',
          branches: { main: 'b7e21d4', feature: 'f09a3b7' },
        }),
        step('Back on main', 'To merge feature into main, first stand on main.', ['@5'], {
          HEAD: 'main',
          branches: { main: 'b7e21d4', feature: 'f09a3b7' },
        }),
        step('main is behind, not diverged', 'Every commit on main is already part of feature, so main can simply catch up.', ['@6'], {
          HEAD: 'main',
          branches: { main: 'b7e21d4', feature: 'f09a3b7' },
          mergeBase: 'b7e21d4',
          onlyOnFeature: ['f09a3b7', 'd41c8e2'],
          canFastForward: true,
        }),
        step('Fast-forward', 'No new commit is needed: Git just slides the main label forward to f09a3b7.', ['@7'], {
          HEAD: 'main',
          branches: { main: 'f09a3b7', feature: 'f09a3b7' },
          newCommits: 0,
        }, { color: C.green }),
        step('Delete the merged branch', 'The work is safe on main, so the feature label can go. git branch -d refuses if it is not merged.', ['@8'], {
          HEAD: 'main',
          branches: { main: 'f09a3b7' },
        }),
        step('A straight line', 'Fast-forward merges keep history linear, as if the work happened on main all along.', ['@9'], {
          HEAD: 'main',
          branches: { main: 'f09a3b7' },
          log: ['f09a3b7 Add dark mode toggle', 'd41c8e2 Add theme variables', ...LOG0],
        }),
      ]
    : [
        step('Starting point', 'main points at b7e21d4 and you are on it.', ['@1'], { HEAD: 'main', branches: { main: 'b7e21d4' }, log: LOG0 }),
        step('Work on a feature branch', 'Two commits land on feature. main does not move.', ['@2-4'], {
          HEAD: 'feature',
          branches: { main: 'b7e21d4', feature: 'f09a3b7' },
        }),
        step('Meanwhile, main moves too', 'Back on main, a typo fix is committed. The branches have now diverged.', ['@5-6'], {
          HEAD: 'main',
          branches: { main: '9e6d2a1', feature: 'f09a3b7' },
        }),
        step('Three commits matter', 'Git compares the merge base (b7e21d4) with both tips: ours (9e6d2a1) and theirs (f09a3b7).', ['@7'], {
          HEAD: 'main',
          mergeBase: 'b7e21d4',
          ours: '9e6d2a1',
          theirs: 'f09a3b7',
          canFastForward: false,
        }, { color: C.amber }),
        step('Create the merge commit', '--no-ff always records a merge commit. It has two parents and combines both lines of work.', ['@8'], {
          HEAD: 'main',
          branches: { main: 'c8d3f60', feature: 'f09a3b7' },
          c8d3f60: { parents: ['9e6d2a1', 'f09a3b7'], message: "Merge branch 'feature'" },
        }, { color: C.green }),
        step('Delete the merged branch', 'feature is reachable from the merge commit, so the label can be deleted safely.', ['@9'], {
          HEAD: 'main',
          branches: { main: 'c8d3f60' },
        }),
        step('Two parents, one history', 'The graph keeps the shape of what really happened: a fork and a join.', ['@10'], {
          HEAD: 'main',
          branches: { main: 'c8d3f60' },
          log: ["c8d3f60 Merge branch 'feature'", 'f09a3b7 Add dark mode toggle', 'd41c8e2 Add theme variables', '9e6d2a1 Fix typo in footer', ...LOG0],
        }),
      ]

  const stat = [' app.js     |  9 +++++++++', ' index.html |  1 +', ' style.css  | 18 ++++++++++++++++++', ' 3 files changed, 27 insertions(+), 1 deletion(-)']
  const t0 = T('git log --oneline', hi('b7e21d4 (HEAD -> main) Add navbar'), 'a1f3c9e Initial commit')
  const t1 = T('git commit -am "Add dark mode toggle"', hi('[feature f09a3b7] Add dark mode toggle'), ' 2 files changed, 10 insertions(+), 1 deletion(-)')
  const terms: Term[] = ff
    ? [
        t0,
        t1,
        T('git switch main', "Switched to branch 'main'"),
        T('git log --oneline main..feature', hi('f09a3b7 Add dark mode toggle'), hi('d41c8e2 Add theme variables')),
        T('git merge feature', 'Updating b7e21d4..f09a3b7', ok('Fast-forward'), ...stat),
        T('git branch -d feature', 'Deleted branch feature (was f09a3b7).'),
        T('git log --oneline --graph', hi('* f09a3b7 (HEAD -> main) Add dark mode toggle'), '* d41c8e2 Add theme variables', '* b7e21d4 Add navbar', '* a1f3c9e Initial commit'),
      ]
    : [
        t0,
        t1,
        T('git commit -am "Fix typo in footer"', hi('[main 9e6d2a1] Fix typo in footer'), ' 1 file changed, 1 insertion(+), 1 deletion(-)'),
        T('git merge-base main feature', hi('b7e21d4c6a1f09e83d5b2a7c4e1f6d9b0a3c8e52')),
        T("git merge --no-ff feature -m \"Merge branch 'feature'\"", ok("Merge made by the 'ort' strategy."), ...stat),
        T('git branch -d feature', 'Deleted branch feature (was f09a3b7).'),
        T('git log --oneline --graph', hi("*   c8d3f60 (HEAD -> main) Merge branch 'feature'"), '|\\', '| * f09a3b7 Add dark mode toggle', '| * d41c8e2 Add theme variables', '* | 9e6d2a1 Fix typo in footer', '|/'),
      ]

  const verdict = ff
    ? ['main is an ancestor of feature.', 'Nothing to combine: move the label.', 'Fast-forward, 0 new commits.']
    : ['Both branches have new commits.', 'Git combines base, ours and theirs.', 'Merge commit with 2 parents.']

  return { built: { steps, file: 'terminal.sh', code }, scenes, terms, verdict }
}

const get = memo(model, optKey)

function draw(ctx: CanvasRenderingContext2D, f: { step: number; local: number; opts: Opts; t: number }) {
  const m = get(f.opts)
  const s = f.step
  const ff = f.opts.mode !== 'noff'
  const p = ph(f.local, 0.06, 0.45)
  const { prev, cur } = sceneAt(m.scenes, s)
  drawGraph(ctx, s === 0 ? EMPTY : prev, cur, p, { t: f.t })

  if (!ff && s === 3) {
    fade(ctx, ph(f.local, 0.2, 0.4), () => {
      badge(ctx, 200, 268, 'base', C.soft)
      badge(ctx, 432, 230, 'ours', C.redHover, { align: 'left' })
      badge(ctx, 432, 110, 'theirs', C.redHover, { align: 'left' })
    })
  }
  if (ff && s === 3) {
    fade(ctx, ph(f.local, 0.2, 0.4), () => {
      text(ctx, 'main can just slide along this path', 430, 172, { size: 11.5, color: C.redHover, align: 'center', fam: 'mono' })
    })
  }

  const x = 600
  const y = 20
  const w = 260
  const h = 298
  box(ctx, x, y, w, h, { fill: rgba(C.surface1, 0.94), stroke: C.line, r: 14 })
  text(ctx, ff ? 'Fast-forward merge' : 'Three-way merge', x + 16, y + 24, { size: 15, weight: 700, fam: 'head' })
  text(ctx, ff ? 'git merge feature' : 'git merge --no-ff feature', x + 16, y + 44, { size: 10.5, fam: 'mono', color: C.muted })
  const refsNow = cur.refs ?? []
  const hashOf = (name: string) => {
    const r = refsNow.find((q) => q.name === name)
    return r ? (cur.nodes.find((n) => n.id === r.at)?.hash ?? '') : s >= 5 ? 'deleted' : '—'
  }
  const rows: [string, string][] = [
    ['main', hashOf('main')],
    ['feature', hashOf('feature')],
    ['HEAD', cur.head ?? ''],
  ]
  rows.forEach(([k, v], i) => {
    const ry = y + 78 + i * 26
    text(ctx, k, x + 16, ry, { size: 11.5, fam: 'mono', color: C.muted })
    text(ctx, v, x + w - 16, ry, { size: 11.5, fam: 'mono', weight: 600, color: v === 'deleted' ? C.dim : C.text, align: 'right' })
  })
  if (s >= 3) {
    const a = s === 3 ? ph(f.local, 0.3, 0.5) : 1
    fade(ctx, a, () => {
      box(ctx, x + 14, y + 168, w - 28, 112, { fill: ff ? rgba(C.green, 0.07) : rgba(C.amber, 0.07), stroke: ff ? rgba(C.green, 0.4) : rgba(C.amber, 0.45), r: 10 })
      m.verdict.forEach((v, i) => {
        text(ctx, v, x + 28, y + 196 + i * 26, { size: 12, weight: i === 2 ? 700 : 500, color: i === 2 ? (ff ? C.green : C.amber) : C.soft })
      })
    })
  }

  const term = m.terms[Math.min(s, m.terms.length - 1)]
  terminal(ctx, 20, 332, 840, 154, term.cmd, term.out, f.local, { t: f.t })
}

export const merging: Lesson = {
  id: 'merging',
  num: '05',
  nav: 'Merging',
  group: 'Foundations',
  title: 'Merging',
  lead: 'Merging brings another branch’s work into yours: either by sliding a label forward or by recording a commit with two parents.',
  blurb: 'Fast-forward versus a real three-way merge commit with --no-ff, side by side with the exact commands.',
  ideas: [
    { title: 'Fast-forward', text: 'If your branch has nothing new, Git just moves its label to the other tip. No commit is created.' },
    { title: 'Three-way merge', text: 'When both sides moved, Git compares the merge base with both tips and writes a merge commit.' },
    { title: 'Merge base', text: 'The newest common ancestor of the two branches. git merge-base prints it.' },
    { title: '--no-ff', text: 'Forces a merge commit even when a fast-forward is possible, keeping the feature visible as a group.' },
    { title: 'Merge into where you stand', text: 'git merge X brings X into the current branch. Switch to the receiving branch first.' },
  ],
  options: [
    {
      key: 'mode',
      label: 'Merge type',
      type: 'radio',
      choices: [
        { value: 'ff', label: 'Fast-forward' },
        { value: 'noff', label: 'Three-way' },
      ],
    },
  ],
  defaults: { mode: 'ff' },
  build: (o) => get(o).built,
  Canvas: makeCanvas(draw),
}
